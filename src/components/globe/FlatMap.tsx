"use client";

// Flat political-style world map (SVG) for the "Global situation" panel.
import { geoMercator, geoPath } from "d3-geo";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { feature, neighbors } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesTopo from "world-atlas/countries-110m.json";
import type { Arc, Marker } from "@/lib/selectors";
import { LAYER_BY_ID } from "@/lib/taxonomy";

const PALETTE = ["#0B9AAD", "#F7C394", "#F39C1E", "#DC4430", "#5BC8CB", "#F9BC37", "#E36A55", "#FBD58A"];
const NAME_ALIAS: Record<string, string> = { "United States of America": "United States", "Dem. Rep. Congo": "DR Congo", "Central African Rep.": "C. African Rep." };
export interface MapHandle {
  zoomBy: (factor: number) => void; // factor < 1 zooms in
  reset: () => void;
  rotateBy: (dLng: number, dLat: number) => void; // pans by degrees
  flyTo: (lat: number, lng: number, altitude?: number) => void;
}

const MIN_K = 1;
const MAX_K = 8;

const topo = countriesTopo as unknown as Topology<{ countries: GeometryCollection }>;
const GEOMS = topo.objects.countries.geometries;
const FEATURES = (feature(topo, topo.objects.countries) as unknown as GeoJSON.FeatureCollection).features;
// Greedy map colouring: neighbouring countries never share a colour.
const COLORS: string[] = (() => {
  const adj = neighbors(GEOMS);
  const out: string[] = [];
  GEOMS.forEach((_, i) => {
    const taken = new Set(adj[i].map((j) => out[j]));
    out[i] = PALETTE.find((c) => !taken.has(c)) ?? PALETTE[i % PALETTE.length];
  });
  return out;
})();
const COUNTRIES = FEATURES.map((f, i) => ({ f, color: COLORS[i], name: (f.properties as { name: string }).name })).filter((c) => c.name !== "Antarctica");

interface Props {
  width: number;
  height: number;
  padLeft: number; // room taken by the control column on wide screens
  markers: Marker[];
  arcs: Arc[];
  showArcs: boolean;
  selectedId: string | null;
  reducedMotion: boolean;
  onSelect: (m: Marker) => void;
}

type View = { k: number; x: number; y: number };

export const FlatMap = forwardRef<MapHandle, Props>(function FlatMap({ width, height, padLeft, markers, arcs, showArcs, selectedId, reducedMotion, onSelect }, ref) {
  const projection = useMemo(
    () => geoMercator().fitExtent([[padLeft + 8, 8], [width - 64, height - 8]], { type: "FeatureCollection", features: COUNTRIES.map((c) => c.f) }),
    [width, height, padLeft],
  );
  const path = useMemo(() => geoPath(projection), [projection]);

  // Geometry and label anchors are computed once per size, not per zoom.
  const shapes = useMemo(
    () =>
      COUNTRIES.map(({ f, color, name }) => {
        // Label the largest polygon so e.g. the US label is not pulled towards Alaska.
        const polys = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates.map((c) => ({ type: "Polygon" as const, coordinates: c })) : [f.geometry];
        const main = polys.reduce((a, b) => (path.area(b) > path.area(a) ? b : a));
        return { d: path(f) ?? "", color, name: NAME_ALIAS[name] ?? name, area: path.area(main), at: path.centroid(main) };
      }),
    [path],
  );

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
        {shapes.map((s) => (
          <path key={s.name} d={s.d} fill={s.color} stroke="#ffffff" strokeWidth={0.6 / k} strokeLinejoin="round">
            <title>{s.name}</title>
          </path>
        ))}
        <g pointerEvents="none" fill="#fff" textAnchor="middle" dominantBaseline="central" style={{ fontWeight: 500 }}>
          {shapes.map((s) => {
            const side = Math.sqrt(s.area) * k; // on-screen size of the country
            const font = Math.min(30, Math.max(8, side / 4.5));
            if (side < 24 || s.name.length * font * 0.5 > side * 1.9) return null;
            return (
              <text key={s.name} x={s.at[0]} y={s.at[1]} fontSize={font / k} style={{ paintOrder: "stroke" }} stroke="rgba(0,0,0,0.18)" strokeWidth={1.5 / k}>
                {s.name}
              </text>
            );
          })}
        </g>
        {arcPaths.map((a) => (
          <path key={a.id} d={a.d} fill="none" stroke="#145A9C" strokeOpacity={0.7} strokeWidth={1.4 / k} strokeDasharray={`${5 / k} ${3 / k}`}>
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
