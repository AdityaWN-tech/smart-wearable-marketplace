"use client";

// Flat choropleth world map (SVG) for the "Global situation" panel: countries
// shaded Low / Medium / High by the number of signals in the current filters.
import { geoMercator, geoPath } from "d3-geo";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesTopo from "world-atlas/countries-110m.json";
import type { Arc, Marker } from "@/lib/selectors";
import { LAYER_BY_ID } from "@/lib/taxonomy";

// Shades follow a single-hue blue scale; "none" is a neutral grey so empty ≠ low.
export const SHADES = [
  { id: "none", label: "No signals", fill: "#E3E8EE", min: 0 },
  { id: "low", label: "Low (1)", fill: "#CDEFFA", min: 1 },
  { id: "medium", label: "Medium (2–3)", fill: "#1A9DE0", min: 2 },
  { id: "high", label: "High (4+)", fill: "#0B2E73", min: 4 },
] as const;
const shadeFor = (n: number) => [...SHADES].reverse().find((sh) => n >= sh.min)!.fill;
// Atlas names that differ from the names used in our data.
const ATLAS_ALIAS: Record<string, string> = { "United States of America": "United States" };

const topo = countriesTopo as unknown as Topology<{ countries: GeometryCollection }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as unknown as GeoJSON.FeatureCollection).features
  .map((f) => {
    const raw = (f.properties as { name: string }).name;
    return { f, name: ATLAS_ALIAS[raw] ?? raw };
  })
  .filter((c) => c.name !== "Antarctica");

export interface MapHandle {
  zoomBy: (factor: number) => void; // factor < 1 zooms in
  reset: () => void;
  rotateBy: (dLng: number, dLat: number) => void; // pans by degrees
  flyTo: (lat: number, lng: number, altitude?: number) => void;
}

const MIN_K = 1;
const MAX_K = 8;

interface Props {
  width: number;
  height: number;
  padLeft: number; // room taken by the control column on wide screens
  markers: Marker[];
  countryCounts: Record<string, number>;
  arcs: Arc[];
  showArcs: boolean;
  selectedId: string | null;
  reducedMotion: boolean;
  onSelect: (m: Marker) => void;
}

type View = { k: number; x: number; y: number };

export const FlatMap = forwardRef<MapHandle, Props>(function FlatMap({ width, height, padLeft, markers, countryCounts, arcs, showArcs, selectedId, reducedMotion, onSelect }, ref) {
  const projection = useMemo(
    () => geoMercator().fitExtent([[padLeft + 8, 8], [width - 64, height - 8]], { type: "FeatureCollection", features: COUNTRIES.map((c) => c.f) }),
    [width, height, padLeft],
  );
  const path = useMemo(() => geoPath(projection), [projection]);

  const shapes = useMemo(() => COUNTRIES.map(({ f, name }) => ({ d: path(f) ?? "", name })), [path]);

  const [view, setView] = useState<View>({ k: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  const zoomAt = useCallback((factor: number, cx: number, cy: number) => {
    setView((v) => {
      const k = Math.min(MAX_K, Math.max(MIN_K, v.k * factor));
      return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
    });
  }, []);

  const centreOn = useCallback(
    (lat: number, lng: number, k: number) => {
      const [px, py] = projection([lng, lat]) ?? [0, 0];
      setView({ k, x: (padLeft + width) / 2 - px * k, y: height / 2 - py * k });
    },
    [projection, padLeft, width, height],
  );

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (f) => zoomAt(1 / f, (padLeft + width) / 2, height / 2),
      reset: () => setView({ k: 1, x: 0, y: 0 }),
      rotateBy: (dLng, dLat) => {
        const deg = (projection.scale() * Math.PI) / 180;
        setView((v) => ({ ...v, x: v.x - dLng * deg * v.k * 0.5, y: v.y + dLat * deg * v.k * 0.5 }));
      },
      flyTo: (lat, lng, altitude = 1.2) => centreOn(lat, lng, Math.min(MAX_K, Math.max(MIN_K, 2.6 / altitude))),
    }),
    [zoomAt, centreOn, projection, padLeft, width, height],
  );

  // Non-passive wheel listener so zooming the map doesn't also scroll the page.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.25 : 0.8, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // Screen-space clustering at the current zoom.
  const clusters = useMemo(() => {
    const out: { id: string; x: number; y: number; items: Marker[] }[] = [];
    for (const m of markers) {
      const p = projection([m.lng, m.lat]);
      if (!p) continue;
      const hit = out.find((c) => Math.hypot(c.x - p[0], c.y - p[1]) * view.k < 20);
      if (hit) hit.items.push(m);
      else out.push({ id: m.id, x: p[0], y: p[1], items: [m] });
    }
    return out;
  }, [markers, projection, view.k]);

  const arcPaths = useMemo(
    () =>
      showArcs
        ? arcs.flatMap((a) => {
            const s = projection([a.startLng, a.startLat]);
            const e = projection([a.endLng, a.endLat]);
            if (!s || !e) return [];
            const lift = Math.hypot(e[0] - s[0], e[1] - s[1]) * 0.25;
            return [{ id: a.id, label: a.label, d: `M${s[0]},${s[1]} Q${(s[0] + e[0]) / 2},${(s[1] + e[1]) / 2 - lift} ${e[0]},${e[1]}` }];
          })
        : [],
    [arcs, showArcs, projection],
  );

  const k = view.k;
  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      className="block select-none"
      onPointerDown={(e) => {
        drag.current = { px: e.clientX, py: e.clientY, x: view.x, y: view.y };
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d) setView((v) => ({ ...v, x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py }));
      }}
      onPointerUp={() => {
        drag.current = null;
        setDragging(false);
      }}
    >
      <g style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${k})`, transformOrigin: "0 0", transition: dragging || reducedMotion ? "none" : "transform 450ms ease" }}>
        {shapes.map((s) => {
          const n = countryCounts[s.name] ?? 0;
          return (
            <path key={s.name} d={s.d} fill={shadeFor(n)} stroke="#ffffff" strokeWidth={0.6 / k} strokeLinejoin="round">
              <title>{`${s.name}: ${n} signal${n === 1 ? "" : "s"}`}</title>
            </path>
          );
        })}
        {arcPaths.map((a) => (
          <path key={a.id} d={a.d} fill="none" stroke="#F59E0B" strokeOpacity={0.85} strokeWidth={1.4 / k} strokeDasharray={`${5 / k} ${3 / k}`}>
            <title>{a.label}</title>
          </path>
        ))}
        {clusters.map((c) => {
          const single = c.items.length === 1;
          const m = c.items[0];
          const layer = LAYER_BY_ID[m.layer];
          const selected = c.items.some((i) => i.id === selectedId);
          const r = (single ? 8 : 11) / k;
          return (
            <g
              key={c.id}
              role="button"
              tabIndex={-1} // keyboard users use the accessible marker list instead
              aria-label={single ? `${m.name} — ${layer.label}` : `${c.items.length} locations — zoom in`}
              className="cursor-pointer"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => (single ? onSelect(m) : zoomAt(2.2, view.x + c.x * k, view.y + c.y * k))}
            >
              <title>{single ? `${m.name}\n${m.subtitle}` : `${c.items.length} locations — click to zoom in`}</title>
              {selected && <circle cx={c.x} cy={c.y} r={r * 1.7} fill="none" stroke="#168DE2" strokeWidth={2 / k} />}
              <circle cx={c.x} cy={c.y} r={r} fill={single ? layer.color : "#145A9C"} stroke="#fff" strokeWidth={2 / k} />
              <text x={c.x} y={c.y} fontSize={(single ? 9 : 10) / k} fill="#fff" fontWeight={700} textAnchor="middle" dominantBaseline="central" pointerEvents="none">
                {single ? layer.glyph : c.items.length}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
});
