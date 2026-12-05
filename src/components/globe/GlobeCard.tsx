"use client";

import { Expand, Filter, GitCommitHorizontal, Globe2, List, Minimize2, Minus, Pause, Play, Plus, RotateCcw, Sunrise } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { COUNTRIES_BY_REGION } from "@/lib/data";
import { activeFilterCount, type Marker, useFiltered } from "@/lib/selectors";
import { BUILT_IN_VIEWS, useStore } from "@/lib/store";
import { LAYERS, REGION_LABELS, REGION_VIEW, TIME_WINDOWS } from "@/lib/taxonomy";
import type { Filters, RegionId } from "@/lib/types";
import { DemoBadge, IconButton, cx } from "../ui";
import type { GlobeHandle } from "./GlobeCanvas";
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
    <div role="radiogroup" aria-label="Time window" className="flex h-9 items-center rounded-xl border border-line bg-white p-0.5">
      {TIME_WINDOWS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={value === t.id}
          title={t.label}
          onClick={() => onChange(t.id)}
          className={cx(
            "h-full flex-1 rounded-[10px] px-2 text-[13px] font-medium tabular-nums transition-colors",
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
  const customViews = useStore((s) => s.customViews);
  const activeViewId = useStore((s) => s.activeViewId);
  const applyView = useStore((s) => s.applyView);
  const setFiltersOpen = useStore((s) => s.setFiltersOpen);
  const reducedMotion = useReducedMotion();
  // Static by default (explicit opt-in via the play button or Settings).
  const autoRotate = autoRotatePref ?? false;
  const [horizon, setHorizon] = useState(false);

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
    if (filters.region === "global") return globe.current?.reset();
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
        expanded ? "fixed inset-2 z-[55] sm:inset-4" : "h-[600px] sm:h-[620px] xl:h-[min(680px,calc(100vh-150px))] xl:min-h-[520px]",
      )}
    >
      {/* Header */}
      <div className="relative z-10 flex items-center gap-2 border-b border-line px-4 py-2.5">
        <h2 id="globe-title" className="text-[15px] font-semibold text-ink">
          Global situation
        </h2>
        <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-px text-[11px] font-medium text-amber-800">
          {signals.length} signals · {TIME_WINDOWS.find((t) => t.id === filters.timeWindow)?.short}
        </span>
        <p className="hidden truncate text-sm text-muted md:block">Brands, manufacturers, suppliers, buyers, R&amp;D and demand signals</p>
        <IconButton label={expanded ? "Exit expanded globe" : "Expand globe"} onClick={() => setExpanded((v) => !v)} className="ml-auto h-8 w-8 border-0 shadow-none">
          {expanded ? <Minimize2 size={16} /> : <Expand size={16} />}
        </IconButton>
      </div>

      {/* Globe area */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={wrapRef}
          tabIndex={0}
          role="application"
          aria-label="Interactive 3D globe. Arrow keys rotate, plus and minus zoom, 0 resets. Use the marker list for keyboard selection."
          onKeyDown={onKey}
          className="absolute inset-0 cursor-grab touch-none overflow-hidden active:cursor-grabbing"
          style={{
            background:
              "radial-gradient(ellipse 70% 60% at 55% 100%, rgba(60,110,190,0.22) 0%, rgba(10,14,22,0) 70%), linear-gradient(#0b0c0f, #07080a)",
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
                offsetX={size.w > 760 ? Math.min(130, size.w * 0.1) : 0}
                horizon={horizon}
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

        {/* Left control column: view, filters, geography, time, layers */}
        <div className="scrollbar-thin absolute bottom-3 left-3 top-3 z-10 flex w-[min(250px,calc(100%-80px))] flex-col gap-1.5 overflow-y-auto sm:left-4">
          <div className="flex gap-1.5">
            <select
              aria-label="Saved view"
              value={activeViewId ?? ""}
              onChange={(e) => e.target.value && applyView(e.target.value)}
              className="h-9 min-w-0 flex-1 rounded-xl border border-line bg-white/95 px-2 text-[13px] shadow-sm"
            >
              {!activeViewId && <option value="">View: Custom</option>}
              {[...BUILT_IN_VIEWS, ...customViews].map((v) => (
                <option key={v.id} value={v.id}>
                  View: {v.name.replace(" (Default)", "")}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="relative inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-white/95 px-2.5 text-[13px] font-medium text-primary-deep shadow-sm hover:bg-soft"
              aria-label={`Filters${activeFilterCount(filters) ? `, ${activeFilterCount(filters)} active` : ""}`}
            >
              <Filter size={14} />
              {activeFilterCount(filters) > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] text-white">{activeFilterCount(filters)}</span>}
            </button>
          </div>
          <select
            aria-label="Region"
            value={filters.region}
            onChange={(e) => setFilters({ region: e.target.value as Filters["region"], country: "all" })}
            className="h-9 rounded-xl border border-line bg-white/95 px-2 text-[13px] shadow-sm"
          >
            <option value="global">Global</option>
            {(Object.keys(REGION_LABELS) as RegionId[]).map((r) => (
              <option key={r} value={r}>
                {REGION_LABELS[r]}
              </option>
            ))}
          </select>
          {countries.length > 0 && (
            <select aria-label="Country" value={filters.country} onChange={(e) => setFilters({ country: e.target.value })} className="h-9 rounded-xl border border-line bg-white/95 px-2 text-[13px] shadow-sm">
              <option value="all">All countries</option>
              {countries.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
          <TimePills value={filters.timeWindow} onChange={(timeWindow) => setFilters({ timeWindow })} />
          <div className="rounded-xl border border-line bg-white/95 shadow-sm backdrop-blur">
            <button type="button" className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted" aria-expanded={layersOpen} onClick={() => setLayersOpen(!layersOpen)}>
              Layers
              <span>{layersOpen ? "−" : "+"}</span>
            </button>
            {layersOpen && (
              <ul className="space-y-0 px-1.5 pb-1.5">
                {LAYERS.map((l) => {
                  const on = layers.includes(l.id);
                  return (
                    <li key={l.id}>
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-[2px] text-[13px] hover:bg-softer">
                        <input type="checkbox" checked={on} onChange={() => toggleLayer(l.id)} className="h-3.5 w-3.5 accent-[var(--color-primary)]" aria-label={`Show ${l.label}`} />
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white" style={{ background: l.color }} aria-hidden>
                          {l.glyph}
                        </span>
                        <span className={cx("flex-1 leading-tight", !on && "text-muted")}>{l.label}</span>
                        <span className="text-[11px] tabular-nums text-muted">{layerCounts[l.id]}</span>
                      </label>
                    </li>
                  );
                })}
                <li>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-[2px] text-[13px] hover:bg-softer">
                    <input type="checkbox" checked={showArcs} onChange={(e) => setShowArcs(e.target.checked)} className="h-3.5 w-3.5 accent-[var(--color-primary)]" aria-label="Show supply-chain arcs" />
                    <GitCommitHorizontal size={16} className="text-cyan" aria-hidden />
                    <span className={cx("flex-1", !showArcs && "text-muted")}>Supply links</span>
                    <span className="text-[11px] tabular-nums text-muted">{arcs.length}</span>
                  </label>
                </li>
              </ul>
            )}
          </div>
          <p className="rounded-lg bg-white/85 px-2 py-1 text-[11px] text-muted">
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
          <IconButton label={horizon ? "Show full globe" : "Show horizon view"} aria-pressed={!horizon} onClick={() => setHorizon((v) => !v)} disabled={!ready}>
            {horizon ? <Globe2 size={18} /> : <Sunrise size={18} />}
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
