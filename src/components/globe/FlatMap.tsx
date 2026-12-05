"use client";

// Flat choropleth world map (SVG) for the "Global situation" panel: whole regions
// shaded Low / Medium / High by how their signal counts rank against each other.
import { geoMercator, geoPath } from "d3-geo";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesTopo from "world-atlas/countries-110m.json";
import type { Arc, Marker } from "@/lib/selectors";
import { LAYER_BY_ID, REGION_LABELS } from "@/lib/taxonomy";
import type { RegionId } from "@/lib/types";

// Shades follow a single-hue blue scale; "none" is a neutral grey so empty ≠ low.
export const SHADES = [
  { id: "none", label: "No signals", fill: "#E3E8EE" },
  { id: "low", label: "Low", fill: "#CDEFFA" },
  { id: "medium", label: "Medium", fill: "#1A9DE0" },
  { id: "high", label: "High", fill: "#0B2E73" },
] as const;
type Shade = (typeof SHADES)[number];

// Map-atlas country → our region (same grouping the dataset uses, e.g. Mexico is
// Latin America). Countries not listed are Middle East & Africa.
const REGION_COUNTRIES: Partial<Record<RegionId, string[]>> = {
  "north-america": ["United States of America", "Canada", "Greenland", "Bahamas"],
  "latin-america": ["Mexico", "Belize", "Guatemala", "Honduras", "El Salvador", "Nicaragua", "Costa Rica", "Panama", "Cuba", "Jamaica", "Haiti", "Dominican Rep.", "Puerto Rico", "Trinidad and Tobago", "Colombia", "Venezuela", "Guyana", "Suriname", "Ecuador", "Peru", "Bolivia", "Brazil", "Paraguay", "Chile", "Argentina", "Uruguay", "Falkland Is."],
  europe: ["Iceland", "Ireland", "United Kingdom", "Portugal", "Spain", "France", "Belgium", "Netherlands", "Luxembourg", "Germany", "Switzerland", "Austria", "Italy", "Denmark", "Norway", "Sweden", "Finland", "Estonia", "Latvia", "Lithuania", "Poland", "Czechia", "Slovakia", "Hungary", "Slovenia", "Croatia", "Bosnia and Herz.", "Serbia", "Montenegro", "Kosovo", "Albania", "Macedonia", "Greece", "Bulgaria", "Romania", "Moldova", "Ukraine", "Belarus", "Russia", "Cyprus", "N. Cyprus"],
  "south-asia": ["India", "Pakistan", "Bangladesh", "Nepal", "Bhutan", "Sri Lanka", "Afghanistan", "Kazakhstan", "Uzbekistan", "Turkmenistan", "Kyrgyzstan", "Tajikistan"],
  "east-asia": ["China", "Mongolia", "North Korea", "South Korea", "Japan", "Taiwan"],
  "southeast-asia": ["Myanmar", "Thailand", "Laos", "Cambodia", "Vietnam", "Malaysia", "Indonesia", "Philippines", "Brunei", "Timor-Leste"],
  oceania: ["Australia", "New Zealand", "Papua New Guinea", "Fiji", "Solomon Is.", "Vanuatu", "New Caledonia"],
};
const REGION_OF: Record<string, RegionId> = Object.fromEntries(
  Object.entries(REGION_COUNTRIES).flatMap(([r, names]) => names.map((n) => [n, r as RegionId])),
);

const topo = countriesTopo as unknown as Topology<{ countries: GeometryCollection }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as unknown as GeoJSON.FeatureCollection).features
  .map((f) => {
    const name = (f.properties as { name: string }).name;
    return { f, name, region: REGION_OF[name] ?? ("middle-east-africa" as RegionId) };
  })
  .filter((c) => c.name !== "Antarctica" && c.name !== "Fr. S. Antarctic Lands");
// Guard against typos in the table above (a misspelt name would silently fall into MEA).
if (process.env.NODE_ENV !== "production") {
  const atlas = new Set(COUNTRIES.map((c) => c.name));
  const unknown = Object.keys(REGION_OF).filter((n) => !atlas.has(n));
  if (unknown.length) console.warn("FlatMap: region table names not in atlas:", unknown);
}

/** Ranks regions that have signals into thirds: bottom = Low, middle = Medium, top = High. */
export function regionShades(counts: Partial<Record<RegionId, number>>): Record<RegionId, Shade> {
  const ranked = Object.values(counts).filter((n): n is number => !!n).sort((a, b) => a - b);
  const out = {} as Record<RegionId, Shade>;
  for (const r of Object.keys(REGION_LABELS) as RegionId[]) {
    const n = counts[r] ?? 0;
    const pos = ranked.indexOf(n) / ranked.length; // first index, so ties share a shade
    out[r] = !n ? SHADES[0] : pos < 1 / 3 ? SHADES[1] : pos < 2 / 3 ? SHADES[2] : SHADES[3];
  }
  return out;
}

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
  regionCounts: Partial<Record<RegionId, number>>;
  arcs: Arc[];
  showArcs: boolean;
  selectedId: string | null;
  reducedMotion: boolean;
  onSelect: (m: Marker) => void;
}

type View = { k: number; x: number; y: number };

export const FlatMap = forwardRef<MapHandle, Props>(function FlatMap({ width, height, padLeft, markers, regionCounts, arcs, showArcs, selectedId, reducedMotion, onSelect }, ref) {
  const projection = useMemo(
    () => geoMercator().fitExtent([[padLeft + 8, 8], [width - 64, height - 8]], { type: "FeatureCollection", features: COUNTRIES.map((c) => c.f) }),
    [width, height, padLeft],
  );
  const path = useMemo(() => geoPath(projection), [projection]);

  const shapes = useMemo(() => COUNTRIES.map(({ f, name, region }) => ({ d: path(f) ?? "", name, region })), [path]);
  const shades = useMemo(() => regionShades(regionCounts), [regionCounts]);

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

  // Every selected marker is drawn (no clustering). Markers that would overlap on
  // screen are fanned out in rings around their shared spot, with a leader line.
  const pins = useMemo(() => {
    const groups: { x: number; y: number; items: Marker[] }[] = [];
    for (const m of markers) {
      const p = projection([m.lng, m.lat]);
      if (!p) continue;
      const hit = groups.find((g) => Math.hypot(g.x - p[0], g.y - p[1]) * view.k < 16);
      if (hit) hit.items.push(m);
      else groups.push({ x: p[0], y: p[1], items: [m] });
    }
    return groups.flatMap((g) => {
      if (g.items.length === 1) return [{ m: g.items[0], x: g.x, y: g.y, ax: g.x, ay: g.y }];
      const out: { m: Marker; x: number; y: number; ax: number; ay: number }[] = [];
      let ring = 0;
      let i = 0;
      while (i < g.items.length) {
        const cap = 6 * (ring + 1); // ring n holds 6(n+1) pins
        const n = Math.min(cap, g.items.length - i);
        const radius = (16 + ring * 15) / view.k; // screen px → map units
        for (let j = 0; j < n; j++, i++) {
          const angle = (2 * Math.PI * j) / n - Math.PI / 2 + ring * 0.4;
          out.push({ m: g.items[i], x: g.x + radius * Math.cos(angle), y: g.y + radius * Math.sin(angle), ax: g.x, ay: g.y });
        }
        ring++;
      }
      return out;
    });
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
          const n = regionCounts[s.region] ?? 0;
          const shade = shades[s.region];
          return (
            <path key={s.name} d={s.d} fill={shade.fill} stroke="#ffffff" strokeWidth={0.6 / k} strokeLinejoin="round">
              <title>{`${s.name} — ${REGION_LABELS[s.region]}: ${n} signal${n === 1 ? "" : "s"} (${shade.label})`}</title>
            </path>
          );
        })}
        {arcPaths.map((a) => (
          <path key={a.id} d={a.d} fill="none" stroke="#F59E0B" strokeOpacity={0.85} strokeWidth={1.4 / k} strokeDasharray={`${5 / k} ${3 / k}`}>
            <title>{a.label}</title>
          </path>
        ))}
        {pins.map(({ m, x, y, ax, ay }) =>
          x !== ax || y !== ay ? (
            <g key={`lead-${m.id}`} pointerEvents="none">
              <line x1={ax} y1={ay} x2={x} y2={y} stroke="#334155" strokeOpacity={0.6} strokeWidth={1 / k} />
              <circle cx={ax} cy={ay} r={2.5 / k} fill="#334155" />
            </g>
          ) : null,
        )}
        {pins.map(({ m, x, y }) => {
          const layer = LAYER_BY_ID[m.layer];
          const r = 7 / k;
          return (
            <g
              key={m.id}
              role="button"
              tabIndex={-1} // keyboard users use the accessible marker list instead
              aria-label={`${m.name} — ${layer.label}`}
              className="cursor-pointer"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onSelect(m)}
            >
              <title>{`${m.name}\n${m.subtitle}`}</title>
              {m.id === selectedId && <circle cx={x} cy={y} r={r * 1.7} fill="none" stroke="#168DE2" strokeWidth={2 / k} />}
              <circle cx={x} cy={y} r={r} fill={layer.color} stroke="#fff" strokeWidth={1.5 / k} />
              <text x={x} y={y} fontSize={8 / k} fill="#fff" fontWeight={700} textAnchor="middle" dominantBaseline="central" pointerEvents="none">
                {layer.glyph}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
});
