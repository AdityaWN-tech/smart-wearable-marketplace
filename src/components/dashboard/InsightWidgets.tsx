"use client";

import { CalendarDays, Info, Maximize2, Minimize2, Minus, Plus, Radio, TrendingUp, X } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CALENDAR_EVENTS, EVENT_TYPE_META, type CalendarEventType } from "@/lib/data/events";
import { companyStageMap, matchSignal, useNow, useSignals } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { SIGNAL_CATEGORY_COLORS, SIGNAL_CATEGORY_LABELS } from "@/lib/taxonomy";
import type { SignalCategory } from "@/lib/types";
import { TICKER_GROUPS, TICKERS, type MarketSnapshot, type Quote, type TickerGroup } from "@/lib/market/tickers";
import { IconButton, Sparkline, cx } from "../ui";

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
/* 1. Wearable stocks — live quotes via /api/market/quotes (Finnhub)    */
/* ------------------------------------------------------------------ */

const POLL_MS = 60_000;
const TICKER_BY_SYMBOL = Object.fromEntries(TICKERS.map((t) => [t.symbol, t]));

function useMarketSnapshot() {
  const [data, setData] = useState<MarketSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // Real price points collected while this page is open (no history API on the free tier).
  const [ticks, setTicks] = useState<Record<string, { t: number; p: number }[]>>({});

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/market/quotes", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
      const snap = json as MarketSnapshot;
      setData(snap);
      setError(null);
      setTicks((prev) => {
        const next = { ...prev };
        for (const q of snap.quotes) {
          const arr = next[q.symbol] ?? [];
          if (!arr.length || arr[arr.length - 1].t !== q.time) next[q.symbol] = [...arr, { t: q.time, p: q.price }].slice(-240);
        }
        return next;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (timer) return;
      void load();
      timer = setInterval(() => void load(), POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const onVis = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [load]);

  return { data, error, loading, ticks, reload: load };
}

const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = (n: number, d = 2) => `${n >= 0 ? "+" : ""}${n.toFixed(d)}`;

function MoveChart({ quotes, selected, onSelect, height }: { quotes: Quote[]; selected: string; onSelect: (s: string) => void; height: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const maxAbs = Math.max(0.5, ...quotes.map((q) => Math.abs(q.changePct)));
  const rowH = Math.max(22, Math.min(34, height / Math.max(quotes.length, 1)));
  const labelW = 58;
  const valW = 58;
  const W = Math.max(w, 220);
  const mid = labelW + (W - labelW - valW) / 2;
  const half = (W - labelW - valW) / 2;
  return (
    <div ref={ref} className="w-full">
      {w > 0 && (
        <svg width={W} height={rowH * quotes.length + 4} role="img" aria-label="Today's percentage change by company">
          <line x1={mid} x2={mid} y1={0} y2={rowH * quotes.length + 4} stroke="var(--color-line-strong)" />
          {quotes.map((q, i) => {
            const len = (Math.abs(q.changePct) / maxAbs) * half;
            const up = q.changePct >= 0;
            const y = i * rowH + 2;
            return (
              <g key={q.symbol} className="cursor-pointer" onClick={() => onSelect(q.symbol)}>
                <title>{`${TICKER_BY_SYMBOL[q.symbol]?.name}: ${signed(q.changePct)}% today`}</title>
                <rect x={0} y={y} width={W} height={rowH - 2} rx="6" fill={selected === q.symbol ? "var(--color-soft)" : "transparent"} />
                <text x={8} y={y + rowH / 2 + 3} fontSize="12" fontWeight="600" fill="var(--color-ink)">
                  {q.symbol}
                </text>
                <rect x={up ? mid : mid - len} y={y + rowH * 0.22} width={Math.max(len, 1.5)} height={rowH * 0.5} rx="3" fill={up ? "#16A879" : "#E5484D"} />
                <text x={W - 6} y={y + rowH / 2 + 3} fontSize="12" textAnchor="end" fill={up ? "#0f8a63" : "#c53035"} className="tabular-nums">
                  {signed(q.changePct)}%
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

function DayRange({ q }: { q: Quote }) {
  const lo = Math.min(q.low, q.price);
  const hi = Math.max(q.high, q.price);
  const pos = (v: number) => `${((v - lo) / (hi - lo || 1)) * 100}%`;
  return (
    <div className="mt-3">
      <div className="flex justify-between text-xs text-muted">
        <span>Day low {money(q.low)}</span>
        <span>Day high {money(q.high)}</span>
      </div>
      <div className="relative mt-1 h-2 rounded-full bg-gradient-to-r from-red-200 via-slate-200 to-emerald-200">
        <span className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-slate-500" style={{ left: pos(q.prevClose) }} title={`Previous close ${money(q.prevClose)}`} />
        <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow" style={{ left: pos(q.price) }} title={`Last ${money(q.price)}`} />
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="text-muted">Open</dt>
          <dd className="font-medium tabular-nums">{money(q.open)}</dd>
        </div>
        <div>
          <dt className="text-muted">Prev close</dt>
          <dd className="font-medium tabular-nums">{money(q.prevClose)}</dd>
        </div>
        <div>
          <dt className="text-muted">Change</dt>
          <dd className={cx("font-medium tabular-nums", q.change >= 0 ? "text-emerald-600" : "text-red-600")}>{signed(q.change)}</dd>
        </div>
      </dl>
    </div>
  );
}

function LiveMarketWidget({ expanded }: { expanded: boolean }) {
  const { data, error, loading, ticks, reload } = useMarketSnapshot();
  const [group, setGroup] = useState<TickerGroup>("brands");
  const [selected, setSelected] = useState("AAPL");

  if (loading && !data) return <p className="animate-pulse py-10 text-center text-sm text-muted">Loading live prices…</p>;
  if (error && !data)
    return (
      <div className="py-8 text-center text-sm">
        <p className="text-ink">Couldn’t load market data ({error}).</p>
        <button type="button" onClick={() => void reload()} className="mt-2 font-medium text-primary hover:underline">
          Retry
        </button>
      </div>
    );
  if (data && !data.configured)
    return (
      <div className="rounded-xl border border-dashed border-line-strong bg-softer p-4 text-sm">
        <p className="font-semibold text-ink">Live prices are not connected yet</p>
        <p className="mt-1 text-muted">
          Add a Finnhub API key as the <code className="rounded bg-white px-1">FINNHUB_API_KEY</code> environment variable (server-side) and redeploy. Prices for {TICKERS.length} listed wearable companies will then refresh about every minute.
        </p>
      </div>
    );
  if (!data) return null;

  const inGroup = data.quotes.filter((q) => TICKER_BY_SYMBOL[q.symbol]?.group === group);
  const sel = data.quotes.find((q) => q.symbol === selected) ?? inGroup[0];
  const selTicks = sel ? (ticks[sel.symbol] ?? []) : [];
  const lastTrade = data.quotes.reduce((m, q) => Math.max(m, q.time), 0);

  return (
    <>
      <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Company group">
        {TICKER_GROUPS.map((g) => (
          <button
            key={g.id}
            role="tab"
            aria-selected={group === g.id}
            onClick={() => {
              setGroup(g.id);
              const first = data.quotes.find((q) => TICKER_BY_SYMBOL[q.symbol]?.group === g.id);
              if (first) setSelected(first.symbol);
            }}
            className={cx("rounded-lg px-3 py-1.5 text-[15px]", group === g.id ? "bg-soft font-semibold text-primary-deep" : "text-ink hover:bg-softer")}
          >
            {g.label}
          </button>
        ))}
      </div>

      {sel && (
        <div className="mt-3">
          <p className="text-sm text-muted">
            <span className="font-semibold text-ink">{TICKER_BY_SYMBOL[sel.symbol]?.name}</span> · {sel.symbol} · {TICKER_BY_SYMBOL[sel.symbol]?.wearable}
          </p>
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold tabular-nums text-ink">${money(sel.price)}</span>
            <span className={cx("text-sm font-semibold tabular-nums", sel.changePct >= 0 ? "text-emerald-600" : "text-red-600")}>
              {sel.changePct >= 0 ? "▲" : "▼"} {signed(sel.change)} ({signed(sel.changePct)}%)
            </span>
            {selTicks.length > 1 && <Sparkline values={selTicks.map((x) => x.p)} color={sel.changePct >= 0 ? "#16A879" : "#E5484D"} width={90} height={26} />}
          </div>
          <DayRange q={sel} />
        </div>
      )}

      <h3 className="mt-4 text-sm font-semibold text-ink">Today’s move</h3>
      <div className="mt-1">
        <MoveChart quotes={inGroup} selected={sel?.symbol ?? ""} onSelect={setSelected} height={expanded ? 320 : 180} />
      </div>

      {expanded && (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1">Company</th>
              <th>Wearable business</th>
              <th className="text-right">Price</th>
              <th className="text-right">Change</th>
            </tr>
          </thead>
          <tbody>
            {data.quotes.map((q) => (
              <tr key={q.symbol} className="border-t border-line">
                <td className="py-1.5 font-medium">
                  {TICKER_BY_SYMBOL[q.symbol]?.name} <span className="text-muted">{q.symbol}</span>
                </td>
                <td className="text-muted">{TICKER_BY_SYMBOL[q.symbol]?.wearable}</td>
                <td className="text-right tabular-nums">{money(q.price)}</td>
                <td className={cx("text-right tabular-nums", q.changePct >= 0 ? "text-emerald-600" : "text-red-600")}>{signed(q.changePct)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className="mt-3 text-xs text-muted">
        <span className={cx("mr-1 inline-block h-2 w-2 rounded-full", data.market.isOpen ? "bg-emerald-500" : "bg-slate-400")} aria-hidden />
        US market {data.market.isOpen === null ? "status unknown" : data.market.isOpen ? `open${data.market.session ? ` (${data.market.session})` : ""}` : "closed"} · Last trade{" "}
        {lastTrade ? new Date(lastTrade * 1000).toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" }) : "—"} · Prices from{" "}
        <a href="https://finnhub.io" target="_blank" rel="noreferrer" className="underline">
          Finnhub
        </a>
        , may be delayed. Not investment advice.
        {data.failed.length > 0 && ` Unavailable: ${data.failed.join(", ")}.`}
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Signal activity (computed from the dataset + current filters)    */
/* ------------------------------------------------------------------ */

const WEEKS = 14; // one bar per day: the live news feed covers the last 14 days
const DAY = 86400_000;

function SignalActivityWidget({ expanded }: { expanded: boolean }) {
  const allSignals = useSignals();
  const filters = useStore((s) => s.filters);
  const opportunities = useStore((s) => s.opportunities);
  const stages = useStore((s) => s.stages);
  const setFilters = useStore((s) => s.setFilters);
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const [focusCat, setFocusCat] = useState<SignalCategory | null>(null);

  // Same filters as the rest of the dashboard, but always the last 14 days.
  const signals = useMemo(() => {
    const stageOf = companyStageMap(opportunities, stages.map((x) => x.id));
    return allSignals.filter((s) => matchSignal(s, { ...filters, timeWindow: "all" }, stageOf));
  }, [allSignals, filters, opportunities, stages]);

  const now = useNow();
  const { weeks, cats, maxTotal, topCountries } = useMemo(() => {
    const AS_OF = Math.ceil(now / DAY) * DAY; // end of today (UTC)
    const weeks = Array.from({ length: WEEKS }, (_, i) => ({ start: AS_OF - (WEEKS - i) * DAY, counts: {} as Partial<Record<SignalCategory, number>>, total: 0 }));
    const catSet = new Set<SignalCategory>();
    const byCountry: Record<string, number> = {};
    for (const s of signals) {
      const age = AS_OF - Date.parse(s.publishedAt);
      const idx = WEEKS - 1 - Math.floor(age / DAY);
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
  }, [signals, expanded, now]);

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
        <span className="text-sm text-muted">news items in the last 14 days · current filters</span>
      </div>
      <div ref={ref} className="relative mt-2 w-full">
        {w > 0 && (
          <svg width={W} height={H} role="img" aria-label={`Daily news counts for the last 14 days, ${total} total`} onMouseLeave={() => setHover(null)}>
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
                  {(i % 3 === 1 || i === WEEKS - 1) && (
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
            <p className="font-semibold">{fmtDate(hw.start, { weekday: "short", day: "numeric", month: "short" })} · {hw.total}</p>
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
/* 3. Events & compliance calendar (real, sourced)                     */
/* ------------------------------------------------------------------ */

function CalendarWidget({ expanded }: { expanded: boolean }) {
  const addWhiteboardItem = useStore((s) => s.addWhiteboardItem);
  const [types, setTypes] = useState<CalendarEventType[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const AS_OF = useNow();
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
                  <a href={e.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs text-primary-deep hover:underline">
                    Source · date checked {fmt(e.checkedAt)}
                  </a>
                  <button
                    type="button"
                    className="mt-2 text-sm font-medium text-primary hover:underline"
                    onClick={() => addWhiteboardItem({ board: "Research", kind: "note", title: e.title, body: `${fmt(e.start)} · ${e.location}\n${e.note}\nSource: ${e.url}` })}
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
    title: "Wearable Stocks",
    icon: <TrendingUp size={18} />,
    info: "Live quotes for publicly listed companies with wearable product lines, fetched server-side from Finnhub and refreshed about every minute. The mini sparkline only covers price points seen since you opened this page. Prices may be delayed; not investment advice.",
  },
  activity: {
    title: "Signal Activity",
    icon: <Radio size={18} />,
    info: "Daily counts of live wearable news (via Finnhub) for the last 14 days, using the dashboard's current filters (time window ignored). Items are counted at the company's HQ country. Click a country to filter the dashboard.",
  },
  calendar: {
    title: "Events & Compliance Calendar",
    icon: <CalendarDays size={18} />,
    info: "Real trade shows and compliance dates relevant to wearables. Each date was checked against the organiser's or regulator's published listing (open an event for its source link and check date); organisers can change dates, so confirm before booking.",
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
    index: <LiveBadge label="Live · Finnhub" />,
    activity: <LiveBadge label="Live news · Finnhub" />,
    calendar: <LiveBadge label="Sourced dates" />,
  };
  const body = (id: WidgetId) =>
    id === "index" ? <LiveMarketWidget expanded={expanded === id} /> : id === "activity" ? <SignalActivityWidget expanded={expanded === id} /> : <CalendarWidget expanded={expanded === id} />;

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
