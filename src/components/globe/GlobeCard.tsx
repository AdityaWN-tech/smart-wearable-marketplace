"use client";

import { Expand, GitCommitHorizontal, List, Minimize2, Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { COUNTRIES_BY_REGION } from "@/lib/data";
import { type Marker, useFiltered } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { LAYERS, REGION_LABELS, REGION_VIEW, TIME_WINDOWS } from "@/lib/taxonomy";
import type { Filters, RegionId } from "@/lib/types";
import { DemoBadge, IconButton, cx } from "../ui";
import type { GlobeHandle } from "./GlobeCanvas";
import { MarketSummary } from "./MarketSummary";
import { CHORO_BUCKETS, countSignalsByCountry } from "./choropleth";

const GlobeCanvas = dynamic(() => import("./GlobeCanvas").then((m) => m.GlobeCanvas), {
  ssr: false,
  loading: () => <GlobeSkeleton label="Loading 3D globe…" />,
});

function GlobeSkeleton({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center" role="status">
      <div className="relative flex aspect-square w-[min(72%,520px)] items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#3b82c4,#0b2a52_70%)] shadow-[0_0_80px_rgba(111,184,255,0.45),inset_-30px_-40px_80px_rgba(0,0,0,0.5)]">
        <span className="animate-pulse text-[15px] font-medium text-white/90">{label}</span>
      </div>
    </div>
  );
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function useMediaQuery(q: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(q);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(q).matches,
    () => false,
  );
}

function useReducedMotion() {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

export function RegionSelect({ value, onChange, id }: { value: Filters["region"]; onChange: (r: Filters["region"]) => void; id?: string }) {
  return (
    <select id={id} aria-label="Region" value={value} onChange={(e) => onChange(e.target.value as Filters["region"])} className="h-10 rounded-xl border border-line bg-white px-3 text-[15px] focus:border-primary focus:outline-none">
      <option value="global">Global</option>
      {(Object.keys(REGION_LABELS) as RegionId[]).map((r) => (
        <option key={r} value={r}>
          {REGION_LABELS[r]}
        </option>
      ))}
    </select>
  );
}

export function TimeSelect({ value, onChange, id }: { value: Filters["timeWindow"]; onChange: (v: Filters["timeWindow"]) => void; id?: string }) {
  return (
    <select id={id} aria-label="Time window" value={value} onChange={(e) => onChange(e.target.value as Filters["timeWindow"])} className="h-10 rounded-xl border border-line bg-white px-3 text-[15px] focus:border-primary focus:outline-none">
      {TIME_WINDOWS.map((t) => (
        <option key={t.id} value={t.id}>
          {t.label}
        </option>
      ))}
    </select>
  );
}

export function TimePills({ value, onChange }: { value: Filters["timeWindow"]; onChange: (v: Filters["timeWindow"]) => void }) {
  return (
    <div role="radiogroup" aria-label="Time window" className="flex h-10 items-center rounded-xl border border-line bg-white p-0.5">
      {TIME_WINDOWS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={value === t.id}
          title={t.label}
          onClick={() => onChange(t.id)}
          className={cx(
            "h-full rounded-[10px] px-2.5 text-sm font-medium tabular-nums transition-colors",
            value === t.id ? "bg-primary text-white shadow-sm" : "text-muted hover:bg-softer hover:text-ink",
          )}
        >
          {t.short}
        </button>
      ))}
    </div>
  );
}

export function GlobeCard() {
  const { markers, arcs, layerCounts, companies, signals } = useFiltered();
  const countryCounts = useMemo(() => countSignalsByCountry(signals), [signals]);
  const filters = useStore((s) => s.filters);
  const setFilters = useStore((s) => s.setFilters);
  const layers = useStore((s) => s.layers);
  const toggleLayer = useStore((s) => s.toggleLayer);
  const showArcs = useStore((s) => s.showArcs);
  const setShowArcs = useStore((s) => s.setShowArcs);
  const select = useStore((s) => s.select);
  const selected = useStore((s) => s.selected);
  const focus = useStore((s) => s.focus);
  const autoRotatePref = useStore((s) => s.autoRotate);
  const setAutoRotate = useStore((s) => s.setAutoRotate);
  const reducedMotion = useReducedMotion();
  const autoRotate = autoRotatePref ?? !reducedMotion;

  const [expanded, setExpanded] = useState(false);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  const [instance, setInstance] = useState(0);
  const [showList, setShowList] = useState(false);
  const [layersPref, setLayersOpen] = useState<boolean | null>(null);
  const narrow = useMediaQuery("(max-width: 767px)");
  const layersOpen = layersPref ?? !narrow;
  const webgl = useSyncExternalStore(() => () => {}, hasWebGL, () => true);
  const wrapRef = useRef<HTMLDivElement>(null);
  const globe = useRef<GlobeHandle>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [expanded]);

  // External focus requests (e.g. "Show on globe" from a drawer).
  useEffect(() => {
    if (focus && ready) globe.current?.flyTo(focus.lat, focus.lng, focus.altitude);
  }, [focus, ready]);

  // Fly to the selected region when the region filter changes.
  const prevRegion = useRef(filters.region);
  useEffect(() => {
    if (prevRegion.current === filters.region || !ready) return;
    prevRegion.current = filters.region;
    const v = REGION_VIEW[filters.region];
    globe.current?.flyTo(v.lat, v.lng, v.altitude);
  }, [filters.region, ready]);

  const selectedMarkerId = useMemo(() => {
    if (!selected) return null;
    if (selected.type === "location") return selected.id;
    if (selected.type === "signal") return `m-${selected.id}`;
    return null;
  }, [selected]);

  const onSelect = useCallback(
    (m: Marker) => {
      globe.current?.flyTo(m.lat, m.lng, 0.85);
      if (m.signalId) select({ type: "signal", id: m.signalId });
      else if (m.locationId) select({ type: "location", id: m.locationId });
    },
    [select],
  );
  const onReady = useCallback(() => setReady(true), []);
  const onContextLost = useCallback(() => setLost(true), []);
  const onInteract = useCallback(() => {}, []);

  const onKey = (e: React.KeyboardEvent) => {
    const g = globe.current;
    if (!g) return;
    const map: Record<string, () => void> = {
      ArrowLeft: () => g.rotateBy(-20, 0),
      ArrowRight: () => g.rotateBy(20, 0),
      ArrowUp: () => g.rotateBy(0, 12),
      ArrowDown: () => g.rotateBy(0, -12),
      "+": () => g.zoomBy(0.7),
      "=": () => g.zoomBy(0.7),
      "-": () => g.zoomBy(1.4),
      "0": () => g.reset(),
    };
    if (map[e.key]) {
      e.preventDefault();
      map[e.key]();
    }
  };

  const countries = filters.region === "global" ? [] : COUNTRIES_BY_REGION[filters.region] ?? [];

  return (
    <section
      aria-labelledby="globe-title"
      className={cx(
        "card relative flex flex-col overflow-hidden",
        expanded ? "fixed inset-2 z-[55] sm:inset-4" : "h-[720px] sm:h-[720px] xl:h-[780px]",
      )}
    >
      {/* Header */}
      <div className="relative z-10 flex flex-wrap items-start gap-3 px-4 pt-4 sm:px-5">
        <div className="min-w-0 flex-1">
          <h2 id="globe-title" className="text-xl font-bold text-ink sm:text-2xl">
            Global Smart Wearable Ecosystem
          </h2>
          <p className="text-[15px] text-muted">Brands, manufacturers, suppliers, buyers, R&D and demand signals</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TimePills value={filters.timeWindow} onChange={(timeWindow) => setFilters({ timeWindow })} />
          <RegionSelect value={filters.region} onChange={(region) => setFilters({ region, country: "all" })} />
          {countries.length > 0 && (
            <select aria-label="Country" value={filters.country} onChange={(e) => setFilters({ country: e.target.value })} className="h-10 rounded-xl border border-line bg-white px-3 text-[15px]">
              <option value="all">All countries</option>
              {countries.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
          <IconButton label={expanded ? "Exit expanded globe" : "Expand globe"} onClick={() => setExpanded((v) => !v)} className="h-10 w-10">
            {expanded ? <Minimize2 size={18} /> : <Expand size={18} />}
          </IconButton>
        </div>
      </div>

      {/* Globe area */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={wrapRef}
          tabIndex={0}
          role="application"
          aria-label="Interactive 3D globe. Arrow keys rotate, plus and minus zoom, 0 resets. Use the marker list for keyboard selection."
          onKeyDown={onKey}
          className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
          style={{
            background:
              "radial-gradient(ellipse at 50% 50%, rgba(40,90,160,0.55) 0%, rgba(8,22,48,0.2) 45%, rgba(3,8,20,0) 70%), url(/textures/night-sky.jpg) center/cover, #030814",
          }}
        >
          {!webgl ? (
            <WebGLFallback markers={markers} onPick={(m) => onSelect(m)} reason="WebGL is not available in this browser, so the 3D globe can’t render." />
          ) : lost ? (
            <WebGLFallback
              markers={markers}
              onPick={(m) => onSelect(m)}
              reason="The graphics context was lost (GPU reset or too many WebGL pages)."
              retry={() => {
                setLost(false);
                setReady(false);
                setInstance((i) => i + 1);
              }}
            />
          ) : (
            size.w > 0 && (
              <GlobeCanvas
                key={instance}
                ref={globe}
                width={size.w}
                height={size.h}
                offsetX={layersOpen && size.w > 760 ? Math.min(150, size.w * 0.13) : 0}
                markers={markers}
                countryCounts={countryCounts}
                arcs={arcs}
                showArcs={showArcs}
                selectedId={selectedMarkerId}
                autoRotate={autoRotate}
                reducedMotion={reducedMotion}
                onSelect={onSelect}
                onReady={onReady}
                onContextLost={onContextLost}
                onInteract={onInteract}
              />
            )
          )}
          {webgl && !lost && !ready && size.w > 0 && (
            <div className="pointer-events-none absolute inset-0">
              <GlobeSkeleton label="Preparing geography…" />
            </div>
          )}
        </div>

        {/* Layers panel */}
        <div className="absolute left-3 top-3 z-10 w-[min(270px,calc(100%-90px))] sm:left-5">
          <div className="rounded-2xl border border-line bg-white/92 shadow-[var(--shadow-card)] backdrop-blur">
            <button type="button" className="flex w-full items-center justify-between px-3 py-2 text-left text-sm font-semibold text-ink" aria-expanded={layersOpen} onClick={() => setLayersOpen(!layersOpen)}>
              Map layers & legend
              <span className="text-muted">{layersOpen ? "−" : "+"}</span>
            </button>
            {layersOpen && (
              <ul className="scrollbar-thin max-h-[min(340px,calc(100%-60px))] space-y-0 overflow-y-auto px-2 pb-2">
                {LAYERS.map((l) => {
                  const on = layers.includes(l.id);
                  return (
                    <li key={l.id}>
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-[3px] text-[14px] hover:bg-softer">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ background: l.color }} aria-hidden>
                          {l.glyph}
                        </span>
                        <span className={cx("flex-1 leading-tight", !on && "text-muted")}>{l.label}</span>
                        <span className="text-xs tabular-nums text-muted">{layerCounts[l.id]}</span>
                        <input type="checkbox" checked={on} onChange={() => toggleLayer(l.id)} className="h-4 w-4 accent-[var(--color-primary)]" aria-label={`Show ${l.label}`} />
                      </label>
                    </li>
                  );
                })}
                <li>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-[14px] hover:bg-softer">
                    <GitCommitHorizontal size={18} className="text-cyan" aria-hidden />
                    <span className={cx("flex-1", !showArcs && "text-muted")}>Supply links (arcs)</span>
                    <span className="text-xs text-muted">{arcs.length}</span>
                    <input type="checkbox" checked={showArcs} onChange={(e) => setShowArcs(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" aria-label="Show supply-chain arcs" />
                  </label>
                </li>
              </ul>
            )}
          </div>
          <p className="mt-2 rounded-lg bg-white/80 px-2 py-1 text-xs text-muted">
            {markers.length} markers · {companies.length} companies · {signals.length} signals <DemoBadge className="ml-1 !px-1.5 !py-0 !text-[10px]" />
          </p>
        </div>

        {/* Choropleth legend */}
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 sm:block">
          <div className="pointer-events-auto flex items-center gap-3 whitespace-nowrap rounded-xl border border-white/15 bg-[#071a33]/75 px-3 py-1.5 text-xs text-white/85 shadow-lg backdrop-blur">
            <span className="font-medium">Signals by country ({TIME_WINDOWS.find((t) => t.id === filters.timeWindow)?.short})</span>
            {[...CHORO_BUCKETS].reverse().map((b) => (
              <span key={b.label} className="flex items-center gap-1">
                <span className="h-3 w-3 rounded-sm" style={{ background: b.swatch }} aria-hidden />
                {b.label}
              </span>
            ))}
            <span className="text-white/60">· {Object.keys(countryCounts).length} countries · demo data</span>
          </div>
        </div>

        {/* Controls */}
        <div className="absolute bottom-3 right-3 z-10 flex flex-col gap-2 sm:bottom-5 sm:right-5" role="toolbar" aria-label="Globe controls">
          <IconButton label="Zoom in" onClick={() => globe.current?.zoomBy(0.7)} disabled={!ready}>
            <Plus size={18} />
          </IconButton>
          <IconButton label="Zoom out" onClick={() => globe.current?.zoomBy(1.4)} disabled={!ready}>
            <Minus size={18} />
          </IconButton>
          <IconButton label="Reset view" onClick={() => globe.current?.reset()} disabled={!ready}>
            <RotateCcw size={18} />
          </IconButton>
          <IconButton label={autoRotate ? "Pause auto-rotate" : "Start auto-rotate"} aria-pressed={autoRotate} onClick={() => setAutoRotate(!autoRotate)}>
            {autoRotate ? <Pause size={18} /> : <Play size={18} />}
          </IconButton>
          <IconButton label="Accessible marker list" aria-pressed={showList} onClick={() => setShowList((v) => !v)}>
            <List size={18} />
          </IconButton>
        </div>


        {showList && (
          <div className="absolute bottom-3 right-16 top-3 z-20 w-[min(340px,calc(100%-90px))] overflow-hidden rounded-2xl border border-line bg-white shadow-[var(--shadow-pop)] sm:right-20">
            <MarkerList markers={markers} onPick={onSelect} />
          </div>
        )}
      </div>
      <MarketSummary />
    </section>
  );
}

function MarkerList({ markers, onPick }: { markers: Marker[]; onPick: (m: Marker) => void }) {
  return (
    <div className="flex h-full flex-col">
      <p className="border-b border-line px-3 py-2 text-sm font-semibold">Visible markers ({markers.length})</p>
      <ul className="scrollbar-thin flex-1 overflow-y-auto p-1">
        {markers.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => onPick(m)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-softer">
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: m.color }} aria-hidden />
              <span>
                <span className="block text-sm font-medium leading-tight">{m.name}</span>
                <span className="text-xs text-muted">{m.subtitle}</span>
              </span>
            </button>
          </li>
        ))}
        {markers.length === 0 && <li className="p-3 text-sm text-muted">No markers match the current filters and layers.</li>}
      </ul>
    </div>
  );
}

function WebGLFallback({ markers, onPick, reason, retry }: { markers: Marker[]; onPick: (m: Marker) => void; reason: string; retry?: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 pt-24 text-center">
      <p className="max-w-md font-medium text-ink">{reason}</p>
      <p className="max-w-md text-sm text-muted">Filters, layers and details still work — pick a location from the list below.</p>
      {retry && (
        <button type="button" onClick={retry} className="rounded-xl bg-primary px-4 py-2 font-medium text-white">
          Reload globe
        </button>
      )}
      <div className="h-56 w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white text-left">
        <MarkerList markers={markers} onPick={onPick} />
      </div>
    </div>
  );
}
