"use client";

import { CalendarDays, ChevronDown, Info, Maximize2, Minimize2, Minus, Plus, Radio, TrendingUp, X } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { DATASET_AS_OF, SIGNALS } from "@/lib/data";
import { CALENDAR_EVENTS, EVENT_TYPE_META, type CalendarEventType } from "@/lib/data/events";
import { companyStageMap, matchSignal } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { SIGNAL_CATEGORY_COLORS, SIGNAL_CATEGORY_LABELS } from "@/lib/taxonomy";
import type { SignalCategory } from "@/lib/types";
import { DemoBadge, IconButton, cx } from "../ui";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

// Deterministic PRNG so the illustrative index is stable across renders/builds.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AS_OF = Date.parse(DATASET_AS_OF);
const fmtDate = (ms: number, opts: Intl.DateTimeFormatOptions) => new Date(ms).toLocaleString("en-GB", { timeZone: "UTC", ...opts });

/* ------------------------------------------------------------------ */
/* Widget chrome: info / minimise / expand / close                     */
/* ------------------------------------------------------------------ */

type WidgetId = "index" | "activity" | "calendar";

function Widget({
  title,
  icon,
  badge,
  info,
  minimised,
  onMinimise,
  onExpand,
  onClose,
  expanded,
  children,
}: {
  title: string;
  icon: ReactNode;
  badge: ReactNode;
  info: string;
  minimised: boolean;
  onMinimise: () => void;
  onExpand: () => void;
  onClose: () => void;
  expanded: boolean;
  children: ReactNode;
}) {
  const [showInfo, setShowInfo] = useState(false);
  return (
    <section
      aria-label={title}
      className={cx(
        "card flex min-w-0 flex-col",
        expanded && "fixed inset-2 z-[56] overflow-auto sm:inset-8",
      )}
    >
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="shrink-0 text-primary" aria-hidden>
            {icon}
          </span>
          <h2 className="min-w-0 text-base font-semibold leading-tight text-ink">{title}</h2>
          <span className="shrink-0">{badge}</span>
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          <IconButton label={`About ${title}`} aria-pressed={showInfo} onClick={() => setShowInfo((v) => !v)} className="h-8 w-8 border-0 shadow-none">
            <Info size={16} />
          </IconButton>
          {!expanded && (
            <IconButton label={minimised ? `Restore ${title}` : `Minimise ${title}`} onClick={onMinimise} className="h-8 w-8 border-0 shadow-none">
              {minimised ? <Plus size={16} /> : <Minus size={16} />}
            </IconButton>
          )}
          <IconButton label={expanded ? `Exit full view of ${title}` : `Expand ${title}`} onClick={onExpand} className="h-8 w-8 border-0 shadow-none">
            {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </IconButton>
          {!expanded && (
            <IconButton label={`Close ${title}`} onClick={onClose} className="h-8 w-8 border-0 shadow-none">
              <X size={16} />
            </IconButton>
          )}
        </div>
      </header>
      {showInfo && <p className="border-b border-line bg-softer px-4 py-2 text-sm text-muted">{info}</p>}
      {!minimised && <div className="flex min-h-0 flex-1 flex-col p-4">{children}</div>}
    </section>
  );
}

function LiveBadge({ label }: { label: string }) {
  return <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{label}</span>;
}

/* ------------------------------------------------------------------ */
/* 1. Wearable segment index (illustrative)                            */
/* ------------------------------------------------------------------ */

const SEGMENTS = [
  { id: "watch", label: "Smartwatches", drift: 0.0002, vol: 0.006, seed: 11 },
  { id: "ring", label: "Smart rings", drift: 0.0011, vol: 0.011, seed: 29 },
  { id: "hear", label: "Hearables", drift: 0.0004, vol: 0.007, seed: 37 },
  { id: "glass", label: "Smart glasses", drift: 0.0014, vol: 0.016, seed: 41 },
  { id: "med", label: "Medical wearables", drift: 0.0008, vol: 0.008, seed: 53 },
  { id: "band", label: "Fitness bands", drift: -0.0002, vol: 0.006, seed: 67 },
  { id: "cloth", label: "Smart clothing", drift: 0.0006, vol: 0.013, seed: 79 },
] as const;
type SegmentId = (typeof SEGMENTS)[number]["id"];

const RANGES = [
  { id: "1D", points: 48, stepMs: 30 * 60_000 },
  { id: "1M", points: 30, stepMs: 86400_000 },
  { id: "3M", points: 90, stepMs: 86400_000 },
  { id: "1Y", points: 52, stepMs: 7 * 86400_000 },
  { id: "5Y", points: 60, stepMs: 30 * 86400_000 },
  { id: "All", points: 96, stepMs: 30 * 86400_000 },
] as const;
type RangeId = (typeof RANGES)[number]["id"];

function seriesFor(segId: SegmentId, rangeId: RangeId) {
  const seg = SEGMENTS.find((s) => s.id === segId)!;
  const range = RANGES.find((r) => r.id === rangeId)!;
  const rand = mulberry32(seg.seed * 97 + range.points);
  const scale = Math.sqrt(range.stepMs / 86400_000);
  const vals: number[] = [];
  let v = 100;
  for (let i = 0; i < range.points; i++) {
    v *= 1 + seg.drift * (range.stepMs / 86400_000) + (rand() - 0.5) * 2 * seg.vol * scale;
    vals.push(v);
  }
  // Re-base so the latest value is comparable across ranges.
  const last = vals[vals.length - 1];
  return vals.map((x, i) => ({ t: AS_OF - (range.points - 1 - i) * range.stepMs, v: (x / last) * 100 * (1 + seg.drift * 120) }));
}

function changePct(segId: SegmentId, rangeId: RangeId) {
  const s = seriesFor(segId, rangeId);
  return ((s[s.length - 1].v - s[0].v) / s[0].v) * 100;
}

function IndexChart({ segId, rangeId, height }: { segId: SegmentId; rangeId: RangeId; height: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const data = useMemo(() => seriesFor(segId, rangeId), [segId, rangeId]);
  const pad = { l: 8, r: 44, t: 10, b: 24 };
  const W = Math.max(w, 200);
  const min = Math.min(...data.map((d) => d.v));
  const max = Math.max(...data.map((d) => d.v));
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min || 1)) * (height - pad.t - pad.b);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.v).toFixed(1)}`).join("");
  const area = `${line}L${x(data.length - 1)},${height - pad.b}L${x(0)},${height - pad.b}Z`;
  const up = data[data.length - 1].v >= data[0].v;
  const color = up ? "#16A879" : "#E5484D";
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * (data.length - 1)));
  const dayRange = rangeId === "1D";
  const fmtTick = (t: number) =>
    dayRange ? fmtDate(t, { hour: "2-digit", minute: "2-digit" }) : rangeId === "1M" || rangeId === "3M" ? fmtDate(t, { day: "numeric", month: "short" }) : fmtDate(t, { month: "short", year: "2-digit" });
  const hv = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="relative w-full select-none">
      {w > 0 && (
        <svg
          width={W}
          height={height}
          role="img"
          aria-label={`Illustrative ${SEGMENTS.find((s) => s.id === segId)!.label} index, ${rangeId}, ${up ? "up" : "down"} ${Math.abs(changePct(segId, rangeId)).toFixed(1)} percent`}
          onMouseMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left - pad.l) / (W - pad.l - pad.r)) * (data.length - 1));
            setHover(Math.max(0, Math.min(data.length - 1, i)));
          }}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id={`g-${segId}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((f) => {
            const v = min + f * (max - min);
            return (
              <g key={f}>
                <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeDasharray="3 4" />
                <text x={W - pad.r + 6} y={y(v) + 4} fontSize="11" fill="var(--color-muted)">
                  {v.toFixed(1)}
                </text>
              </g>
            );
          })}
          <path d={area} fill={`url(#g-${segId})`} />
          <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
          {ticks.map((i) => (
            <text key={i} x={x(i)} y={height - 6} fontSize="11" fill="var(--color-muted)" textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}>
              {fmtTick(data[i].t)}
            </text>
          ))}
          {hv && hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={height - pad.b} stroke="var(--color-muted)" strokeDasharray="2 3" />
              <circle cx={x(hover)} cy={y(hv.v)} r="4" fill="#fff" stroke={color} strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {hv && hover !== null && (
        <div
          className="pointer-events-none absolute top-1 rounded-lg border border-line bg-white px-2 py-1 text-xs shadow-md"
          style={{ left: Math.min(Math.max(x(hover) - 60, 0), W - 130) }}
        >
          <strong className="tabular-nums">{hv.v.toFixed(2)}</strong>
          <span className="ml-1 text-muted">{fmtDate(hv.t, dayRange ? { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" })}</span>
        </div>
      )}
    </div>
  );
}

function SegmentIndexWidget({ expanded }: { expanded: boolean }) {
  const [seg, setSeg] = useState<SegmentId>("watch");
  const [range, setRange] = useState<RangeId>("1M");
  const [moreOpen, setMoreOpen] = useState(false);
  const primary = SEGMENTS.slice(0, 3);
  const more = SEGMENTS.slice(3);
  const pct = changePct(seg, range);
  const series = seriesFor(seg, range);
  const last = series[series.length - 1].v;

  return (
    <>
      <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Wearable segment">
        {primary.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={seg === s.id}
            onClick={() => setSeg(s.id)}
            className={cx("rounded-lg px-3 py-1.5 text-[15px]", seg === s.id ? "bg-soft font-semibold text-primary-deep" : "text-ink hover:bg-softer")}
          >
            {s.label}
          </button>
        ))}
        <div className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((v) => !v)}
            className={cx("flex items-center gap-1 rounded-lg px-3 py-1.5 text-[15px]", more.some((m) => m.id === seg) ? "bg-soft font-semibold text-primary-deep" : "hover:bg-softer")}
          >
            {more.find((m) => m.id === seg)?.label ?? "More"} <ChevronDown size={15} />
          </button>
          {moreOpen && (
            <ul role="menu" className="absolute left-0 top-full z-20 mt-1 w-48 rounded-xl border border-line bg-white p-1 shadow-[var(--shadow-pop)]">
              {more.map((m) => (
                <li key={m.id}>
                  <button
                    role="menuitem"
                    type="button"
                    className="w-full rounded-lg px-3 py-1.5 text-left text-sm hover:bg-softer"
                    onClick={() => {
                      setSeg(m.id);
                      setMoreOpen(false);
                    }}
                  >
                    {m.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-3">
        <span className="text-2xl font-bold tabular-nums text-ink">{last.toFixed(2)}</span>
        <span className={cx("text-sm font-semibold tabular-nums", pct >= 0 ? "text-emerald-600" : "text-red-600")}>
          {pct >= 0 ? "▲" : "▼"} {Math.abs(pct).toFixed(2)}% · {range}
        </span>
      </div>

      <div className="mt-1">
        <IndexChart segId={seg} rangeId={range} height={expanded ? 380 : 190} />
      </div>

      <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Chart range">
        {RANGES.map((r) => (
          <button
            key={r.id}
            role="radio"
            aria-checked={range === r.id}
            onClick={() => setRange(r.id)}
            className={cx("rounded-lg px-2.5 py-1 text-sm tabular-nums", range === r.id ? "bg-soft font-semibold text-primary-deep" : "text-muted hover:bg-softer")}
          >
            {r.id}
          </button>
        ))}
      </div>

      <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
        {SEGMENTS.slice(0, expanded ? SEGMENTS.length : 4).map((s) => {
          const c = changePct(s.id, "1D");
          return (
            <li key={s.id}>
              <button type="button" onClick={() => setSeg(s.id)} className={cx("flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-softer", seg === s.id && "bg-softer")}>
                <span className="flex-1 font-medium">{s.label}</span>
                <span className="tabular-nums text-muted">{seriesFor(s.id, "1D").at(-1)!.v.toFixed(2)}</span>
                <span className={cx("w-16 text-right tabular-nums", c >= 0 ? "text-emerald-600" : "text-red-600")}>
                  {c >= 0 ? "+" : ""}
                  {c.toFixed(2)}%
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-muted">Illustrative index (base 100), generated for the demo. Not market, price or shipment data.</p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Signal activity (computed from the dataset + current filters)    */
/* ------------------------------------------------------------------ */

const WEEKS = 12;

function SignalActivityWidget({ expanded }: { expanded: boolean }) {
  const filters = useStore((s) => s.filters);
  const opportunities = useStore((s) => s.opportunities);
  const stages = useStore((s) => s.stages);
  const setFilters = useStore((s) => s.setFilters);
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const [focusCat, setFocusCat] = useState<SignalCategory | null>(null);

  // Same filters as the rest of the dashboard, but always the last 12 weeks.
  const signals = useMemo(() => {
    const stageOf = companyStageMap(opportunities, stages.map((x) => x.id));
    return SIGNALS.filter((s) => matchSignal(s, { ...filters, timeWindow: "all" }, stageOf));
  }, [filters, opportunities, stages]);

  const { weeks, cats, maxTotal, topCountries } = useMemo(() => {
    const weeks = Array.from({ length: WEEKS }, (_, i) => ({ start: AS_OF - (WEEKS - i) * 7 * 86400_000, counts: {} as Partial<Record<SignalCategory, number>>, total: 0 }));
    const catSet = new Set<SignalCategory>();
    const byCountry: Record<string, number> = {};
    for (const s of signals) {
      const age = AS_OF - Date.parse(s.publishedAt);
      const idx = WEEKS - 1 - Math.floor(age / (7 * 86400_000));
      if (idx < 0 || idx >= WEEKS) continue;
      weeks[idx].counts[s.category] = (weeks[idx].counts[s.category] ?? 0) + 1;
      weeks[idx].total++;
      catSet.add(s.category);
      byCountry[s.country] = (byCountry[s.country] ?? 0) + 1;
    }
    const topCountries = Object.entries(byCountry)
      .sort((a, b) => b[1] - a[1])
      .slice(0, expanded ? 10 : 5);
    return { weeks, cats: [...catSet], maxTotal: Math.max(1, ...weeks.map((x) => x.total)), topCountries };
  }, [signals, expanded]);

  const H = expanded ? 300 : 170;
  const pad = { l: 22, r: 4, t: 8, b: 20 };
  const W = Math.max(w, 200);
  const bw = (W - pad.l - pad.r) / WEEKS;
  const yv = (v: number) => (v / maxTotal) * (H - pad.t - pad.b);
  const total = weeks.reduce((a, x) => a + x.total, 0);
  const hw = hover !== null ? weeks[hover] : null;

  return (
    <>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold tabular-nums text-ink">{total}</span>
        <span className="text-sm text-muted">signals in the last 12 weeks · current filters</span>
      </div>
      <div ref={ref} className="relative mt-2 w-full">
        {w > 0 && (
          <svg width={W} height={H} role="img" aria-label={`Weekly signal counts for the last 12 weeks, ${total} total`} onMouseLeave={() => setHover(null)}>
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line x1={pad.l} x2={W - pad.r} y1={H - pad.b - f * (H - pad.t - pad.b)} y2={H - pad.b - f * (H - pad.t - pad.b)} stroke="var(--color-line)" strokeDasharray="3 4" />
                <text x={pad.l - 6} y={H - pad.b - f * (H - pad.t - pad.b) + 4} fontSize="11" textAnchor="end" fill="var(--color-muted)">
                  {Math.round(f * maxTotal)}
                </text>
              </g>
            ))}
            {weeks.map((wk, i) => {
              let acc = 0;
              return (
                <g key={i} onMouseEnter={() => setHover(i)}>
                  <rect x={pad.l + i * bw} y={pad.t} width={bw} height={H - pad.t - pad.b} fill={hover === i ? "var(--color-softer)" : "transparent"} />
                  {cats.map((c) => {
                    const n = wk.counts[c] ?? 0;
                    if (!n) return null;
                    const h = yv(n);
                    acc += h;
                    return (
                      <rect
                        key={c}
                        x={pad.l + i * bw + bw * 0.18}
                        y={H - pad.b - acc}
                        width={bw * 0.64}
                        height={Math.max(h - 1, 1)}
                        rx="2"
                        fill={SIGNAL_CATEGORY_COLORS[c]}
                        opacity={focusCat && focusCat !== c ? 0.18 : 1}
                      />
                    );
                  })}
                  {(i % 3 === 2 || i === WEEKS - 1) && (
                    <text x={pad.l + i * bw + bw / 2} y={H - 5} fontSize="11" textAnchor="middle" fill="var(--color-muted)">
                      {fmtDate(wk.start, { day: "numeric", month: "short" })}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
        {hw && hover !== null && (
          <div className="pointer-events-none absolute top-0 z-10 min-w-40 rounded-lg border border-line bg-white px-2 py-1.5 text-xs shadow-md" style={{ left: Math.min(pad.l + hover * bw, W - 170) }}>
            <p className="font-semibold">Week of {fmtDate(hw.start, { day: "numeric", month: "short" })} · {hw.total}</p>
            {Object.entries(hw.counts).map(([c, n]) => (
              <p key={c} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ background: SIGNAL_CATEGORY_COLORS[c as SignalCategory] }} aria-hidden />
                {SIGNAL_CATEGORY_LABELS[c as SignalCategory]} <span className="ml-auto pl-2 tabular-nums">{n}</span>
              </p>
            ))}
            {hw.total === 0 && <p className="text-muted">No signals</p>}
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-1" aria-label="Highlight a category">
        {cats.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={focusCat === c}
            onClick={() => setFocusCat((f) => (f === c ? null : c))}
            className={cx("flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs", focusCat === c ? "border-primary bg-soft" : "border-line hover:bg-softer")}
          >
            <span className="h-2 w-2 rounded-sm" style={{ background: SIGNAL_CATEGORY_COLORS[c] }} aria-hidden />
            {SIGNAL_CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      <h3 className="mt-4 text-sm font-semibold text-ink">Top countries</h3>
      <ul className="mt-1 space-y-1">
        {topCountries.map(([country, n]) => (
          <li key={country}>
            <button
              type="button"
              title={`Filter dashboard to ${country}`}
              onClick={() => setFilters({ country: filters.country === country ? "all" : country })}
              className={cx("flex w-full items-center gap-2 rounded-lg px-1 py-0.5 text-left text-sm hover:bg-softer", filters.country === country && "bg-soft")}
            >
              <span className="w-28 shrink-0 truncate">{country}</span>
              <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-softer">
                <span className="block h-full rounded-full bg-gradient-to-r from-sky-400 to-teal-500" style={{ width: `${(n / topCountries[0][1]) * 100}%` }} />
              </span>
              <span className="w-6 text-right tabular-nums text-muted">{n}</span>
            </button>
          </li>
        ))}
        {topCountries.length === 0 && <li className="text-sm text-muted">No signals match the current filters.</li>}
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Events & compliance calendar (demo)                              */
/* ------------------------------------------------------------------ */

function CalendarWidget({ expanded }: { expanded: boolean }) {
  const addWhiteboardItem = useStore((s) => s.addWhiteboardItem);
  const [types, setTypes] = useState<CalendarEventType[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const today = new Date(AS_OF).toISOString().slice(0, 10);
  const list = CALENDAR_EVENTS.filter((e) => e.end >= today && (types.length === 0 || types.includes(e.type)));
  const next = CALENDAR_EVENTS.find((e) => e.start > today);
  const daysTo = next ? Math.ceil((Date.parse(next.start) - AS_OF) / 86400_000) : null;
  const fmt = (d: string) => fmtDate(Date.parse(d), { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      <div className="flex flex-wrap gap-1" aria-label="Event types">
        {(Object.keys(EVENT_TYPE_META) as CalendarEventType[]).map((t) => {
          const on = types.includes(t);
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() => setTypes((xs) => (on ? xs.filter((x) => x !== t) : [...xs, t]))}
              className={cx("flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs", on ? "border-primary bg-soft font-semibold" : "border-line hover:bg-softer")}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: EVENT_TYPE_META[t].color }} aria-hidden />
              {EVENT_TYPE_META[t].label}
            </button>
          );
        })}
      </div>
      {next && daysTo !== null && (
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">
          Next in {daysTo} d · {next.title}
        </p>
      )}
      <ul className={cx("scrollbar-thin mt-2 divide-y divide-line overflow-y-auto", expanded ? "max-h-none" : "max-h-[380px]")}>
        {list.map((e) => {
          const meta = EVENT_TYPE_META[e.type];
          const isOpen = open === e.id;
          const ongoing = e.start <= today;
          return (
            <li key={e.id} className="py-2">
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : e.id)} className="w-full text-left">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                  <span className="tabular-nums">
                    {fmt(e.start)}
                    {e.end !== e.start && ` → ${fmt(e.end)}`}
                  </span>
                  <span className="rounded-full border px-1.5 py-px font-medium" style={{ borderColor: meta.color, color: meta.color }}>
                    {meta.label}
                  </span>
                  {ongoing && <span className="rounded-full bg-amber-100 px-1.5 py-px font-semibold text-amber-800">Open now</span>}
                </span>
                <span className="mt-0.5 block text-[15px] font-medium leading-snug text-primary-deep hover:underline">{e.title}</span>
                <span className="text-xs text-muted">{e.location}</span>
              </button>
              {isOpen && (
                <div className="mt-2 rounded-lg bg-softer p-2 text-sm">
                  <p className="text-ink">{e.note}</p>
                  <button
                    type="button"
                    className="mt-2 text-sm font-medium text-primary hover:underline"
                    onClick={() => addWhiteboardItem({ board: "Research", kind: "note", title: e.title, body: `${fmt(e.start)} · ${e.location}\n${e.note}\n(Demo calendar event)` })}
                  >
                    Save to Whiteboard →
                  </button>
                </div>
              )}
            </li>
          );
        })}
        {list.length === 0 && <li className="py-3 text-sm text-muted">No upcoming events of the selected types.</li>}
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Container                                                           */
/* ------------------------------------------------------------------ */

const META: Record<WidgetId, { title: string; icon: ReactNode; info: string }> = {
  index: {
    title: "Wearable Segment Index",
    icon: <TrendingUp size={18} />,
    info: "An illustrative, deterministic index per wearable segment (base 100) to demonstrate the charting module. It is generated for the demo and is not market, price or shipment data.",
  },
  activity: {
    title: "Signal Activity",
    icon: <Radio size={18} />,
    info: "Weekly counts of market signals in this workspace for the last 12 weeks, using the dashboard's current filters (time window ignored). Click a country to filter the dashboard.",
  },
  calendar: {
    title: "Events & Compliance Calendar",
    icon: <CalendarDays size={18} />,
    info: "Fictional sample calendar of trade shows, standards deadlines, regulation consultations and procurement dates. Replace with a verified source before relying on any date.",
  },
};

export function InsightWidgets() {
  const [closed, setClosed] = useState<WidgetId[]>([]);
  const [minimised, setMinimised] = useState<WidgetId[]>([]);
  const [expanded, setExpanded] = useState<WidgetId | null>(null);

  useEffect(() => {
    if (!expanded) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(null);
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [expanded]);

  const ids: WidgetId[] = ["index", "activity", "calendar"];
  const visible = ids.filter((id) => !closed.includes(id));
  const badge: Record<WidgetId, ReactNode> = {
    index: <DemoBadge className="!px-1.5 !py-0 !text-[10px]" label="Illustrative" />,
    activity: <LiveBadge label="from dataset" />,
    calendar: <DemoBadge className="!px-1.5 !py-0 !text-[10px]" />,
  };
  const body = (id: WidgetId) =>
    id === "index" ? <SegmentIndexWidget expanded={expanded === id} /> : id === "activity" ? <SignalActivityWidget expanded={expanded === id} /> : <CalendarWidget expanded={expanded === id} />;

  return (
    <div className="mt-4">
      {expanded && <div className="fixed inset-0 z-[55] bg-ink/30" onClick={() => setExpanded(null)} aria-hidden />}
      {visible.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((id) => (
            <Widget
              key={id}
              title={META[id].title}
              icon={META[id].icon}
              info={META[id].info}
              badge={badge[id]}
              minimised={minimised.includes(id) && expanded !== id}
              onMinimise={() => setMinimised((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))}
              expanded={expanded === id}
              onExpand={() => setExpanded((e) => (e === id ? null : id))}
              onClose={() => setClosed((c) => [...c, id])}
            >
              {body(id)}
            </Widget>
          ))}
        </div>
      )}
      {closed.length > 0 && (
        <p className="mt-2 text-sm text-muted">
          {closed.length} widget{closed.length > 1 ? "s" : ""} hidden ({closed.map((c) => META[c].title).join(", ")}) ·{" "}
          <button type="button" className="font-medium text-primary hover:underline" onClick={() => setClosed([])}>
            Restore
          </button>
        </p>
      )}
    </div>
  );
}
