"use client";

import { useMemo } from "react";
import { DATASET_AS_OF, SIGNALS } from "@/lib/data";
import { useFiltered } from "@/lib/selectors";
import { DemoBadge, Sparkline } from "../ui";

// Replaces the screenshot's illustrative "market size" card with figures
// computed from the records actually loaded in this workspace.
export function MarketSummary() {
  const { companies, products, signals } = useFiltered();
  const weekly = useMemo(() => {
    const ids = new Set(companies.map((c) => c.id));
    const asOf = Date.parse(DATASET_AS_OF);
    const weeks = Array.from({ length: 12 }, () => 0);
    for (const s of SIGNALS) {
      if (!ids.has(s.companyId)) continue;
      const w = Math.floor((asOf - Date.parse(s.publishedAt)) / (7 * 86400_000));
      if (w < 12) weeks[11 - w] += 1;
    }
    return weeks;
  }, [companies]);
  const thisWeek = weekly[11];
  return (
    <div className="relative z-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line bg-white/95 px-4 py-2.5 sm:px-5">
      <p className="text-sm font-semibold text-ink">Tracked in this workspace</p>
      <Stat n={companies.length} label="companies" />
      <Stat n={products.length} label="products" />
      <Stat n={signals.length} label="signals in window" />
      <div className="ml-auto flex items-center gap-3">
        <p className="text-xs text-muted">
          Signals / week (12 wks) · <span className="font-semibold text-teal">{thisWeek} this week</span>
        </p>
        <Sparkline values={weekly} width={96} height={28} />
        <DemoBadge className="!px-1.5 !text-[10px]" />
      </div>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <p className="text-sm text-muted">
      <span className="mr-1 text-lg font-bold tabular-nums text-primary-deep">{n}</span>
      {label}
    </p>
  );
}
