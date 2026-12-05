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
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Sprout,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useMemo } from "react";
import { buildBrief, numberBrief } from "@/lib/brief";
import { sourceLabel } from "@/lib/data";
import { useFiltered } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { TILES, type TileDef } from "@/lib/tiles";
import { SignalItem } from "../SignalItem";
import { Button, Drawer, Empty, VerificationBadge } from "../ui";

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
  users: Users,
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
        <strong>Template brief from live news.</strong> No AI is used: a fixed template picks the highest-confidence news items currently in view. Every line cites its article; disputed and stale items are excluded.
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
                        <VerificationBadge v={c.verification} /> {sourceLabel(c)} · {c.publishedAt.slice(0, 10)}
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
              title: `Wearable market brief — ${new Date().toLocaleDateString("en-GB")}`,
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
