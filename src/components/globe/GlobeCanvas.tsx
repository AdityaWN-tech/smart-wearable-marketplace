"use client";

// Browser-only WebGL globe. Loaded via next/dynamic({ ssr: false }) from GlobeCard.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import { AmbientLight, Color, DirectionalLight, MeshPhongMaterial, TextureLoader } from "three";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import countriesTopo from "world-atlas/countries-110m.json";
import type { Arc, Marker } from "@/lib/selectors";
import { LAYER_BY_ID, REGION_VIEW } from "@/lib/taxonomy";
import { fillFor } from "./choropleth";

const GLOBE_R = 100;
const MIN_ALT = 0.12;
const MAX_ALT = 3.6;
const MAX_PAN = 45; // world units — keeps the sphere inside the card
const FOV_HALF_TAN = Math.tan((50 / 2) * (Math.PI / 180)); // three-globe camera fov = 50°
const HORIZON_CANVAS = 2.1; // horizon: canvas is 2.1× the stage height; the panel clips the lower part
const HORIZON_LAT_SHIFT = 18; // look slightly "south" so the target sits mid-dome, not at the bottom edge

const topo = countriesTopo as unknown as Topology<{ countries: GeometryCollection }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as unknown as GeoJSON.FeatureCollection).features.filter(
  (f) => (f.properties as { name?: string })?.name !== "Antarctica",
);

// Map-atlas names differ from our display names in a few cases.
const ATLAS_ALIAS: Record<string, string> = { "United States of America": "United States" };
export const countryNameOf = (f: GeoJSON.Feature) => {
  const n = (f.properties as { name: string }).name;
  return ATLAS_ALIAS[n] ?? n;
};

export interface GlobeHandle {
  zoomBy: (factor: number) => void;
  reset: () => void;
  rotateBy: (dLng: number, dLat: number) => void;
  flyTo: (lat: number, lng: number, altitude?: number) => void;
}

interface Props {
  width: number;
  height: number;
  offsetX: number;
  horizon: boolean; // dome view: big globe rising from the bottom of the panel
  markers: Marker[];
  countryCounts: Record<string, number>;
  arcs: Arc[];
  showArcs: boolean;
  selectedId: string | null;
  autoRotate: boolean;
  reducedMotion: boolean;
  onSelect: (m: Marker) => void;
  onReady: () => void;
  onContextLost: () => void;
  onInteract: () => void;
}

type Cluster = { id: string; lat: number; lng: number; items: Marker[] };

function clusterMarkers(markers: Marker[], altitude: number): Cluster[] {
  // Greedy angular clustering; cell size shrinks as the camera zooms in.
  const cell = altitude < 0.2 ? 0 : Math.min(16, altitude * 5); // wide enough that badges in Europe/East Asia don't overlap
  const out: Cluster[] = [];
  for (const m of markers) {
    const hit = cell
      ? out.find((c) => Math.abs(c.lat - m.lat) < cell && Math.abs(((c.lng - m.lng + 540) % 360) - 180) < cell * 1.3)
      : out.find((c) => c.lat === m.lat && c.lng === m.lng && c.items.length < 1);
    if (hit) hit.items.push(m);
    else out.push({ id: `c-${m.id}`, lat: m.lat, lng: m.lng, items: [m] });
  }
  return out;
}

// Longitude that puts the most markers on the visible side (used for the default/reset view).
function bestLng(markers: Marker[], lat: number, alt: number, fallback: number) {
  if (!markers.length) return fallback;
  const rad = Math.PI / 180;
  const cap = 1 / (1 + alt) + 0.03;
  let best = fallback;
  let bestN = -1;
  for (let lng = -180; lng < 180; lng += 5) {
    let n = 0;
    for (const m of markers) {
      const c = Math.sin(lat * rad) * Math.sin(m.lat * rad) + Math.cos(lat * rad) * Math.cos(m.lat * rad) * Math.cos((m.lng - lng) * rad);
      if (c > cap) n++;
    }
    // Prefer the fallback region on ties so the view stays familiar.
    if (n > bestN || (n === bestN && Math.abs(lng - fallback) < Math.abs(best - fallback))) {
      bestN = n;
      best = lng;
    }
  }
  return best;
}

const hashId = (id: string) => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
};

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export const GlobeCanvas = forwardRef<GlobeHandle, Props>(function GlobeCanvas(
  { width, height, offsetX, horizon, markers, countryCounts, arcs, showArcs, selectedId, autoRotate, reducedMotion, onSelect, onReady, onContextLost, onInteract },
  ref,
) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const sizeRef = useRef({ w: width, h: height, horizon });
  sizeRef.current = { w: width, h: height, horizon };
  // Full-globe mode: on tall/narrow stages pull the camera back so the sphere fits.
  // Horizon mode: choose the altitude that gives a sphere radius of ~0.85 × panel height.
  const fitAlt = useCallback((alt: number) => {
    const { w, h, horizon: hz } = sizeRef.current;
    if (!hz) return Math.min(MAX_ALT, alt * Math.max(1, (h / Math.max(w, 1)) * 1.4));
    const r = Math.min(w * 0.5, h * 0.85);
    const k = r / ((h * HORIZON_CANVAS) / 2 / FOV_HALF_TAN);
    return Math.min(MAX_ALT, Math.max(MIN_ALT, Math.sqrt(1 + 1 / (k * k)) - 1));
  }, []);
  const markersRef = useRef(markers);
  markersRef.current = markers;
  // Default "global" view: frame the longitude that shows the most markers.
  const globalView = useCallback(() => {
    const v = REGION_VIEW.global;
    const altitude = fitAlt(v.altitude);
    const lat = sizeRef.current.horizon ? Math.max(-60, v.lat - HORIZON_LAT_SHIFT) : v.lat;
    return { lat, lng: bestLng(markersRef.current, lat, altitude, v.lng), altitude };
  }, [fitAlt]);
  const frame = useCallback((lat: number) => (sizeRef.current.horizon ? Math.max(-60, lat - HORIZON_LAT_SHIFT) : lat), []);
  const [altitude, setAltitude] = useState(REGION_VIEW.global.altitude);
  const interacting = useRef(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoRotateRef = useRef(autoRotate);
  const onSelectRef = useRef(onSelect);
  const onInteractRef = useRef(onInteract);
  useEffect(() => {
    autoRotateRef.current = autoRotate;
    onSelectRef.current = onSelect;
    onInteractRef.current = onInteract;
  });

  // Realistic Earth: satellite colour map (globeImageUrl), relief (bumpImageUrl)
  // and a specular map so oceans catch the light while land stays matte.
  const material = useMemo(() => {
    const m = new MeshPhongMaterial({ specular: new Color("#4a6f8f"), shininess: 16 });
    new TextureLoader().load("/textures/earth-water.png", (t) => {
      m.specularMap = t;
      m.needsUpdate = true;
    });
    return m;
  }, []);
  useEffect(
    () => () => {
      material.specularMap?.dispose();
      material.dispose();
    },
    [material],
  );
  // Soft ambient fill + a "sun" fixed to the camera, so the visible face is
  // always lit from the upper-left and the limb falls off for a 3D look.
  const lights = useMemo(() => {
    const sun = new DirectionalLight(0xfff6ea, 2.6);
    sun.position.set(-200, 160, 160);
    return { ambient: new AmbientLight(0x9fb8e0, 0.55), sun };
  }, []);
  const [hoverCountry, setHoverCountry] = useState<string | null>(null);

  const setControlsAuto = useCallback((on: boolean) => {
    const g = globeRef.current;
    if (!g) return;
    g.controls().autoRotate = on && autoRotateRef.current && !interacting.current;
  }, []);

  // Configure OrbitControls once.
  useEffect(() => {
    const g = globeRef.current;
    if (!g) return;
    const c = g.controls();
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.rotateSpeed = 0.55;
    c.zoomSpeed = 0.9;
    c.enablePan = true;
    c.screenSpacePanning = true;
    c.panSpeed = 0.6;
    c.minDistance = GLOBE_R * (1 + MIN_ALT);
    c.maxDistance = GLOBE_R * (1 + MAX_ALT);
    c.autoRotateSpeed = 0.45;
    g.pointOfView(globalView(), 0);
    g.lights([lights.ambient]);
    const cam = g.camera();
    cam.add(lights.sun);
    g.scene().add(cam);

    const onStart = () => {
      interacting.current = true;
      c.autoRotate = false;
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
      onInteractRef.current();
    };
    const onEnd = () => {
      interacting.current = false;
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
      resumeTimer.current = setTimeout(() => setControlsAuto(true), 4000);
    };
    const onChange = () => {
      // Clamp pan so the globe never leaves the card.
      if (c.target.length() > MAX_PAN) {
        const excess = c.target.clone().setLength(MAX_PAN);
        const delta = excess.clone().sub(c.target);
        c.target.copy(excess);
        c.object.position.add(delta);
      }
    };
    c.addEventListener("start", onStart);
    c.addEventListener("end", onEnd);
    c.addEventListener("change", onChange);

    const canvas = g.renderer().domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      onContextLost();
    };
    canvas.addEventListener("webglcontextlost", lost);

    return () => {
      c.removeEventListener("start", onStart);
      c.removeEventListener("end", onEnd);
      c.removeEventListener("change", onChange);
      canvas.removeEventListener("webglcontextlost", lost);
      cam.remove(lights.sun);
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    };
  }, [onContextLost, setControlsAuto, lights, globalView]);

  useEffect(() => {
    setControlsAuto(autoRotate);
  }, [autoRotate, setControlsAuto]);

  // Pause rendering when the globe is off-screen or the tab is hidden.
  useEffect(() => {
    const g = globeRef.current;
    if (!g) return;
    const el = g.renderer().domElement;
    let visible = true;
    const apply = () => (visible && !document.hidden ? g.resumeAnimation() : g.pauseAnimation());
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      apply();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", apply);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", apply);
    };
  }, []);

  const flyTo = useCallback((lat: number, lng: number, alt?: number) => {
    const g = globeRef.current;
    if (!g) return;
    const c = g.controls();
    c.target.set(0, 0, 0);
    interacting.current = true;
    c.autoRotate = false;
    let target = alt ?? g.pointOfView().altitude;
    // Horizon view never zooms out past the dome framing (keeps the "rising Earth" look).
    if (sizeRef.current.horizon) target = Math.min(target, fitAlt(target));
    g.pointOfView({ lat: frame(lat), lng, altitude: Math.min(MAX_ALT, Math.max(MIN_ALT, target)) }, reducedMotion ? 0 : 900);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      interacting.current = false;
    }, 1200);
  }, [reducedMotion, fitAlt, frame]);

  // Re-frame when switching horizon/full-globe or when the stage height changes.
  const firstFrame = useRef(true);
  useEffect(() => {
    if (firstFrame.current) {
      firstFrame.current = false;
      return;
    }
    const g = globeRef.current;
    if (!g) return;
    g.controls().target.set(0, 0, 0);
    g.pointOfView(globalView(), reducedMotion ? 0 : 700);
  }, [horizon, height, globalView, reducedMotion]);

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => {
        const g = globeRef.current;
        if (!g) return;
        const pov = g.pointOfView();
        g.pointOfView({ ...pov, altitude: Math.min(MAX_ALT, Math.max(MIN_ALT, pov.altitude * factor)) }, reducedMotion ? 0 : 350);
      },
      reset: () => {
        const g = globeRef.current;
        if (!g) return;
        g.controls().target.set(0, 0, 0);
        g.pointOfView(globalView(), reducedMotion ? 0 : 900);
      },
      rotateBy: (dLng, dLat) => {
        const g = globeRef.current;
        if (!g) return;
        const pov = g.pointOfView();
        g.pointOfView({ lat: Math.max(-80, Math.min(80, pov.lat + dLat)), lng: pov.lng + dLng, altitude: pov.altitude }, reducedMotion ? 0 : 300);
      },
      flyTo,
    }),
    [flyTo, reducedMotion, globalView],
  );

  // Altitude buckets drive re-clustering (avoid re-rendering on every frame).
  const onZoom = useCallback((pov: { altitude: number }) => {
    const bucket = Math.round(pov.altitude * 5) / 5;
    setAltitude((a) => (a === bucket ? a : bucket));
  }, []);

  const clusters = useMemo(() => clusterMarkers(markers, altitude), [markers, altitude]);


  const htmlElement = useCallback(
    (d: object) => {
      const c = d as Cluster;
      const el = document.createElement("button");
      el.type = "button";
      el.tabIndex = -1; // keyboard users use the accessible marker list instead
      const single = c.items.length === 1;
      const m = c.items[0];
      const selected = c.items.some((i) => i.id === selectedId);
      const layer = LAYER_BY_ID[m.layer];
      el.setAttribute("aria-label", single ? `${m.name} — ${layer.label}` : `${c.items.length} locations — zoom in`);
      el.className = `swm-marker swm-pin${selected ? " is-selected" : ""}${single ? "" : " is-cluster"}`;
      el.style.setProperty("--mc", single ? layer.color : "#145A9C");
      el.dataset.lat = String(c.lat);
      el.dataset.lng = String(c.lng);
      // Callout pin: bubble on a thin stalk, anchored by a dot on the exact location.
      // Stalk length varies per marker so neighbouring callouts fan out instead of stacking.
      el.style.setProperty("--stalk", `${18 + (hashId(c.id) % 5) * 9}px`);
      const tip = single
        ? `<strong>${escapeHtml(m.name)}</strong><br/>${escapeHtml(m.subtitle)}`
        : `<strong>${c.items.length} locations</strong><br/>${escapeHtml([...new Set(c.items.map((i) => LAYER_BY_ID[i.layer].label))].slice(0, 3).join(", "))}<br/><em>Click to zoom in</em>`;
      el.innerHTML = `<span class="swm-pin-body"><span class="swm-tip">${tip}</span><span class="swm-dot">${single ? escapeHtml(layer.glyph) : c.items.length}</span><span class="swm-stalk"></span></span><span class="swm-anchor"></span>`;
      el.style.pointerEvents = "auto";
      el.addEventListener("pointerdown", (e) => e.stopPropagation());
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (single) onSelectRef.current(m);
        else {
          const g = globeRef.current;
          const alt = g ? g.pointOfView().altitude : 1;
          flyTo(c.lat, c.lng, Math.max(MIN_ALT, alt * 0.45));
        }
      });
      return el;
    },
    [selectedId, flyTo],
  );

  // Hide markers on the far side of the sphere. Computed here (angular distance from
  // the camera's sub-point vs. the visible cap, cos θ > 1 / (1 + altitude)) because
  // the library's own occlusion check does not hide anything in this setup.
  const hideFarSide = useCallback((el: HTMLElement) => {
    const pov = globeRef.current?.pointOfView();
    if (!pov) return;
    const rad = Math.PI / 180;
    const lat = Number(el.dataset.lat) * rad;
    const lng = Number(el.dataset.lng) * rad;
    const cosTheta = Math.sin(pov.lat * rad) * Math.sin(lat) + Math.cos(pov.lat * rad) * Math.cos(lat) * Math.cos(lng - pov.lng * rad);
    const show = cosTheta > 1 / (1 + pov.altitude) + 0.03;
    if ((el.style.display !== "none") !== show) el.style.display = show ? "" : "none";
  }, []);

  // The library only runs the modifier when a marker is created, so re-cull every
  // frame (cheap: a few dozen elements) to follow drags, zooms and fly-to tweens.
  useEffect(() => {
    let id = 0;
    const tick = () => {
      const root = globeRef.current?.renderer().domElement.parentElement?.parentElement;
      root?.querySelectorAll<HTMLElement>(".swm-marker").forEach(hideFarSide);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [hideFarSide]);

  const selectedMarker = markers.find((m) => m.id === selectedId);
  const rings = useMemo(() => {
    const r: { lat: number; lng: number; color: string; max: number }[] = markers
      .filter((m) => m.layer === "hotspots")
      .map((m) => ({ lat: m.lat, lng: m.lng, color: LAYER_BY_ID.hotspots.color, max: 4 }));
    if (selectedMarker) r.push({ lat: selectedMarker.lat, lng: selectedMarker.lng, color: "#168DE2", max: 3 });
    return r;
  }, [markers, selectedMarker]);

  return (
    <Globe
      ref={globeRef}
      width={width}
      // Horizon: a taller canvas puts the globe's centre below the panel (clipped by the card),
      // instead of globeOffset-y, which the HTML marker layer does not follow.
      height={horizon ? Math.round(height * HORIZON_CANVAS) : height}
      globeOffset={[offsetX, 0]}
      backgroundColor="rgba(0,0,0,0)"
      globeMaterial={material}
      globeImageUrl="/textures/earth-blue-marble.jpg"
      bumpImageUrl="/textures/earth-topology.png"
      showAtmosphere
      atmosphereColor="#7fb2ff"
      atmosphereAltitude={0.13}
      polygonsData={COUNTRIES}
      polygonCapColor={(d: object) => {
        const name = countryNameOf(d as GeoJSON.Feature);
        if (name === hoverCountry) return "rgba(255,255,255,0.35)";
        return fillFor(countryCounts[name] ?? 0);
      }}
      polygonSideColor={() => "rgba(10,40,80,0.25)"}
      polygonStrokeColor={(d: object) => (countryNameOf(d as GeoJSON.Feature) === hoverCountry ? "#ffffff" : "rgba(255,255,255,0.45)")}
      polygonAltitude={(d: object) => (countryNameOf(d as GeoJSON.Feature) === hoverCountry ? 0.014 : 0.006)}
      polygonsTransitionDuration={reducedMotion ? 0 : 250}
      onPolygonHover={(d: object | null) => setHoverCountry(d ? countryNameOf(d as GeoJSON.Feature) : null)}
      polygonLabel={(d: object) => {
        const name = countryNameOf(d as GeoJSON.Feature);
        const n = countryCounts[name] ?? 0;
        return `<div class="swm-country"><strong>${escapeHtml(name)}</strong><br/>${n} signal${n === 1 ? "" : "s"} in window · demo data</div>`;
      }}
      htmlElementsData={clusters}
      htmlElement={htmlElement}
      htmlAltitude={0.004}
      htmlTransitionDuration={0}
      htmlElementVisibilityModifier={hideFarSide}
      ringsData={rings}
      ringColor={(d: object) => (t: number) => {
        const c = (d as { color: string }).color;
        return `${c}${Math.round((1 - t) * 200).toString(16).padStart(2, "0")}`;
      }}
      ringMaxRadius={(d: object) => (d as { max: number }).max}
      ringPropagationSpeed={reducedMotion ? 0 : 1.6}
      ringRepeatPeriod={reducedMotion ? 0 : 1400}
      arcsData={showArcs ? arcs : []}
      arcColor={() => ["rgba(67,197,232,0.85)", "rgba(22,141,226,0.85)"]}
      arcStroke={0.45}
      arcAltitudeAutoScale={0.12} // low arcs stay near the surface instead of looping into space
      arcDashLength={0.5}
      arcDashGap={0.25}
      arcDashAnimateTime={reducedMotion ? 0 : 3200}
      arcLabel={(d: object) => `<div class="swm-country">${escapeHtml((d as Arc).label)}</div>`}
      arcsTransitionDuration={0}
      onZoom={onZoom}
      onGlobeReady={onReady}
    />
  );
});
