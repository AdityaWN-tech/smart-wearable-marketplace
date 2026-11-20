"use client";

import {
  Bell,
  Briefcase,
  ChartColumn,
  Cpu,
  Factory,
  Newspaper,
  Package,
  Rocket,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Sprout,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { buildBrief, numberBrief } from "@/lib/brief";
import { COMPANY_BY_ID, DATASET_AS_OF, FORECASTS, PRODUCTS, SOURCE_BY_ID } from "@/lib/data";
import { useFiltered } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { CATEGORY_LABELS, PRODUCT_STAGE_LABELS } from "@/lib/taxonomy";
import { TILES, type TileDef } from "@/lib/tiles";
import type { WearableCategory } from "@/lib/types";
import { SignalItem } from "../SignalItem";
import { Button, Drawer, Empty, VerificationBadge, cx } from "../ui";

export const TILE_ICONS: Record<string, LucideIcon> = {
  bell: Bell,
  sparkles: Sparkles,
  newspaper: Newspaper,
  rocket: Rocket,
  chart: ChartColumn,
  factory: Factory,
  cart: ShoppingCart,
  sprout: Sprout,
  shield: ShieldCheck,
  cpu: Cpu,
  package: Package,
  scale: Scale,
  users: Users,
  trend: TrendingUp,
  briefcase: Briefcase,
};

function useTileData() {
  const { signals, products, companies } = useFiltered();
  const watchlist = useStore((s) => s.watchlist);
  const lastVisit = useStore((s) => s.lastVisit);
  return useMemo(() => ({ signals, products, companies, watchlist, lastVisit }), [signals, products, companies, watchlist, lastVisit]);
}

export function useTileItems(t: TileDef) {
  const data = useTileData();
  return useMemo(() => (t.pick ? t.pick(data) : []), [t, data]);
}

export function TileDrawer() {
  const id = useStore((s) => s.tileOpen);
  const openTile = useStore((s) => s.openTile);
  const t = TILES.find((x) => x.id === id);
  if (!t) return null;
  return (
    <Drawer open onClose={() => openTile(null)} title={t.title} width="max-w-2xl">
      <TileBody t={t} />
    </Drawer>
  );
}

export function TileBody({ t }: { t: TileDef }) {
  const items = useTileItems(t);
  const markVisited = useStore((s) => s.markVisited);
  if (t.kind === "brief") return <BriefView />;
  if (t.kind === "pricing") return <PricingView />;
  if (t.kind === "forecast") return <ForecastView />;
  return (
    <div>
      <p className="mb-3 text-[15px] text-muted">{t.description}</p>
      {t.id === "since-last-visit" && items.length > 0 && (
        <Button size="sm" className="mb-3" onClick={markVisited}>
          Mark all as seen
        </Button>
      )}
      {items.length === 0 ? (
        <Empty title="No matching signals" hint="Try widening the time window or resetting filters." />
      ) : (
        <ul className="space-y-2">
          {items.map((s) => (
            <li key={s.id}>
              <SignalItem s={s} showSummary />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BriefView() {
  const { signals } = useFiltered();
  const { sections, cited } = useMemo(() => numberBrief(buildBrief(signals)), [signals]);
  const select = useStore((s) => s.select);
  const saveReport = useStore((s) => s.saveReport);
  return (
    <div>
      <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <strong>Deterministic demo brief.</strong> No AI provider is configured, so this summary is assembled by a fixed template from the signal records currently in view. Every line cites its record; disputed and stale items are excluded.
      </div>
      {sections.length === 0 && <Empty title="Nothing to summarise" hint="No eligible signals match the current filters." />}
      {sections.map((sec) => (
        <section key={sec.heading} className="mb-4">
          <h3 className="mb-1.5 font-semibold text-ink">{sec.heading}</h3>
          <ul className="space-y-2">
            {sec.lines.map((l) => {
              const refs = l.refs;
              return (
                <li key={l.text} className="rounded-xl border border-line px-3 py-2">
                  <p className="text-[15px]">
                    {l.text}{" "}
                    {refs.map(({ n, c }) => (
                      <button key={c.id} type="button" onClick={() => select({ type: "signal", id: c.id })} className="align-super text-xs font-semibold text-primary-deep hover:underline" aria-label={`Citation ${n}: ${c.title}`}>
                        [{n}]
                      </button>
                    ))}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    Confidence: <strong className="text-ink">{l.confidence}</strong>
                    {l.cites.map((c) => (
                      <span key={c.id} className="inline-flex items-center gap-1">
                        <VerificationBadge v={c.verification} /> {SOURCE_BY_ID[c.sourceId].name} · {c.publishedAt.slice(0, 10)}
                      </span>
                    ))}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {sections.length > 0 && (
        <Button
          variant="primary"
          onClick={() =>
            saveReport({
              title: `Wearable market brief — ${new Date(DATASET_AS_OF).toLocaleDateString("en-GB")}`,
              body: sections.map((s) => `## ${s.heading}\n` + s.lines.map((l) => `- ${l.text} [${l.cites.map((c) => c.id).join(", ")}] (confidence: ${l.confidence})`).join("\n")).join("\n\n"),
              citations: cited,
            })
          }
        >
          Save brief to Reports
        </Button>
      )}
    </div>
  );
}

export function PricingView() {
  const { products } = useFiltered();
  const select = useStore((s) => s.select);
  const priced = products.filter((p) => p.price).sort((a, b) => a.category.localeCompare(b.category) || a.price!.amount - b.price!.amount);
  return (
    <div>
      <p className="mb-3 text-sm text-muted">Illustrative list prices for fictional products from the demo catalogue source. Products without a sourced price are omitted rather than estimated.</p>
      <div className="relative overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[520px] text-left text-[15px]">
          <thead className="bg-softer text-sm text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Product</th>
              <th className="px-3 py-2 font-medium">Category</th>
              <th className="px-3 py-2 font-medium">Stage</th>
              <th className="px-3 py-2 text-right font-medium">Price (USD)</th>
              <th className="px-3 py-2 font-medium">Observed</th>
            </tr>
          </thead>
          <tbody>
            {priced.map((p) => (
              <tr key={p.id} className="border-t border-line">
                <td className="px-3 py-2">
                  <button type="button" className="font-medium text-primary-deep hover:underline" onClick={() => select({ type: "product", id: p.id })}>
                    {p.name}
                  </button>
                  <span className="block text-xs text-muted">{COMPANY_BY_ID[p.brandId].name}</span>
                </td>
                <td className="px-3 py-2">{CATEGORY_LABELS[p.category]}</td>
                <td className="px-3 py-2">{PRODUCT_STAGE_LABELS[p.stage]}</td>
                <td className="px-3 py-2 text-right tabular-nums">{p.price!.amount}</td>
                <td className="px-3 py-2 text-sm text-muted">{p.price!.observedAt.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {priced.length === 0 && <p className="mt-3 text-sm text-muted">No priced products match the filters.</p>}
      <Link href="/products" className="mt-3 inline-block font-medium text-primary-deep hover:underline">
        Open full product comparison →
      </Link>
      <p className="mt-2 text-xs text-muted">{PRODUCTS.filter((p) => !p.price).length} products have no sourced price.</p>
    </div>
  );
}

export function ForecastView() {
  const [cat, setCat] = useState<WearableCategory>("smart-ring");
  const series = FORECASTS[cat]!;
  const W = 560;
  const H = 220;
  const pad = 32;
  const max = Math.max(...series.map((p) => p.high)) * 1.05;
  const min = Math.min(...series.map((p) => p.low)) * 0.95;
  const x = (i: number) => pad + (i / (series.length - 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - min) / (max - min)) * (H - pad * 2);
  const band = series.map((p, i) => `${x(i)},${y(p.high)}`).join(" ") + " " + [...series].reverse().map((p, i) => `${x(series.length - 1 - i)},${y(p.low)}`).join(" ");
  return (
    <div>
      <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <strong>Illustrative demo series.</strong> Values are an index (Q1 26 = 100) of demo signal activity, not unit sales or revenue. No backtest has been run; the ranges are placeholders that show how forecast uncertainty will be displayed once a validated model is connected.
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {(Object.keys(FORECASTS) as WearableCategory[]).map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={cx("rounded-full border px-3 py-1 text-sm", cat === c ? "border-primary bg-soft text-primary-deep" : "border-line")}>
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Demo forecast index for ${CATEGORY_LABELS[cat]} with low, mid and high range`}>
        {[0, 0.5, 1].map((f) => (
          <line key={f} x1={pad} x2={W - pad} y1={pad + f * (H - pad * 2)} y2={pad + f * (H - pad * 2)} stroke="#DCEAF6" />
        ))}
        <polygon points={band} fill="#43C5E8" opacity={0.18} />
        <polyline points={series.map((p, i) => `${x(i)},${y(p.mid)}`).join(" ")} fill="none" stroke="#168DE2" strokeWidth={2.5} strokeDasharray="6 4" />
        <polyline points={series.filter((p) => p.actual != null).map((p, i) => `${x(i)},${y(p.actual!)}`).join(" ")} fill="none" stroke="#145A9C" strokeWidth={3} />
        {series.map((p, i) => (
          <text key={p.period} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fill="#5A6C80">
            {p.period}
          </text>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted">
        <span><span className="mr-1 inline-block h-0.5 w-5 bg-primary-deep align-middle" /> Observed (demo)</span>
        <span><span className="mr-1 inline-block h-0.5 w-5 border-t-2 border-dashed border-primary align-middle" /> Mid estimate</span>
        <span><span className="mr-1 inline-block h-3 w-5 bg-cyan/30 align-middle" /> Low–high range</span>
      </div>
      <table className="mt-3 w-full text-sm">
        <thead className="text-muted">
          <tr>
            <th className="py-1 text-left font-medium">Period</th>
            <th className="text-right font-medium">Low</th>
            <th className="text-right font-medium">Mid</th>
            <th className="text-right font-medium">High</th>
            <th className="text-right font-medium">Observed</th>
          </tr>
        </thead>
        <tbody>
          {series.map((p) => (
            <tr key={p.period} className="border-t border-line">
              <td className="py-1">{p.period}</td>
              <td className="text-right tabular-nums">{p.low}</td>
              <td className="text-right tabular-nums">{p.mid}</td>
              <td className="text-right tabular-nums">{p.high}</td>
              <td className="text-right tabular-nums">{p.actual ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">Horizon: 3 quarters. Limitations: demo data, no model validation, small sample.</p>
    </div>
  );
}
