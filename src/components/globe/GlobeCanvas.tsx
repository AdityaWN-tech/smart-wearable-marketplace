"use client";

// Browser-only WebGL globe. Loaded via next/dynamic({ ssr: false }) from GlobeCard.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import Globe, { type GlobeMethods } from "react-globe.gl";
import { MeshPhongMaterial, Color } from "three";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import countriesTopo from "world-atlas/countries-110m.json";
import type { Arc, Marker } from "@/lib/selectors";
import { LAYER_BY_ID, REGION_VIEW } from "@/lib/taxonomy";

const GLOBE_R = 100;
const MIN_ALT = 0.32;
const MAX_ALT = 3.6;
const MAX_PAN = 45; // world units — keeps the sphere inside the card

const topo = countriesTopo as unknown as Topology<{ countries: GeometryCollection }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as unknown as GeoJSON.FeatureCollection).features.filter(
  (f) => (f.properties as { name?: string })?.name !== "Antarctica",
);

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
  markers: Marker[];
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
  const cell = altitude < 0.7 ? 0 : Math.min(12, altitude * 3.2);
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

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export const GlobeCanvas = forwardRef<GlobeHandle, Props>(function GlobeCanvas(
  { width, height, offsetX, markers, arcs, showArcs, selectedId, autoRotate, reducedMotion, onSelect, onReady, onContextLost, onInteract },
  ref,
) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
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

  const material = useMemo(() => {
    const m = new MeshPhongMaterial({ color: new Color("#cfe5fa"), shininess: 18, specular: new Color("#ffffff"), emissive: new Color("#a9d3f5"), emissiveIntensity: 0.42 });
    return m;
  }, []);
  useEffect(() => () => material.dispose(), [material]);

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
    g.pointOfView(REGION_VIEW.global, 0);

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
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    };
  }, [onContextLost, setControlsAuto]);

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
    g.pointOfView({ lat, lng, altitude: Math.min(MAX_ALT, Math.max(MIN_ALT, alt ?? g.pointOfView().altitude)) }, reducedMotion ? 0 : 900);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      interacting.current = false;
    }, 1200);
  }, [reducedMotion]);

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
        const v = REGION_VIEW.global;
        flyTo(v.lat, v.lng, v.altitude);
      },
      rotateBy: (dLng, dLat) => {
        const g = globeRef.current;
        if (!g) return;
        const pov = g.pointOfView();
        g.pointOfView({ lat: Math.max(-80, Math.min(80, pov.lat + dLat)), lng: pov.lng + dLng, altitude: pov.altitude }, reducedMotion ? 0 : 300);
      },
      flyTo,
    }),
    [flyTo, reducedMotion],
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
      el.className = `swm-marker${selected ? " is-selected" : ""}${single ? "" : " is-cluster"}`;
      el.style.setProperty("--mc", single ? layer.color : "#145A9C");
      el.innerHTML = single
        ? `<span class="swm-dot">${escapeHtml(layer.glyph)}</span><span class="swm-tip"><strong>${escapeHtml(m.name)}</strong><br/>${escapeHtml(m.subtitle)}</span>`
        : `<span class="swm-dot">${c.items.length}</span><span class="swm-tip"><strong>${c.items.length} locations</strong><br/>${escapeHtml(
            [...new Set(c.items.map((i) => LAYER_BY_ID[i.layer].label))].slice(0, 3).join(", "),
          )}<br/><em>Click to zoom in</em></span>`;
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
      height={height}
      globeOffset={[offsetX, 0]}
      backgroundColor="rgba(0,0,0,0)"
      globeMaterial={material}
      showAtmosphere
      atmosphereColor="#8cc8f7"
      atmosphereAltitude={0.2}
      showGraticules
      polygonsData={COUNTRIES}
      polygonCapColor={() => "rgba(255,255,255,0.96)"}
      polygonSideColor={() => "rgba(180,214,242,0.55)"}
      polygonStrokeColor={() => "#a6cbe9"}
      polygonAltitude={0.007}
      polygonsTransitionDuration={0}
      polygonLabel={(d: object) => `<div class="swm-country">${escapeHtml(((d as GeoJSON.Feature).properties as { name: string }).name)}</div>`}
      htmlElementsData={clusters}
      htmlElement={htmlElement}
      htmlAltitude={0.012}
      htmlTransitionDuration={0}
      htmlElementVisibilityModifier={(el, visible) => {
        el.style.display = visible ? "" : "none";
      }}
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
      arcAltitudeAutoScale={0.35}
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
