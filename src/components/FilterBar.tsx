"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { activeFilterCount } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { CATEGORY_LABELS } from "@/lib/taxonomy";
import type { WearableCategory } from "@/lib/types";
import { RegionSelect, TimeSelect } from "./globe/GlobeCard";
import { Button } from "./ui";

/** Compact view of the shared filter state for non-overview pages. */
export function FilterBar({ children }: { children?: React.ReactNode }) {
  const filters = useStore((s) => s.filters);
  const setFilters = useStore((s) => s.setFilters);
  const reset = useStore((s) => s.resetFilters);
  const open = useStore((s) => s.setFiltersOpen);
  const n = activeFilterCount(filters);
  return (
    <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
      <TimeSelect value={filters.timeWindow} onChange={(timeWindow) => setFilters({ timeWindow })} />
      <RegionSelect value={filters.region} onChange={(region) => setFilters({ region, country: "all" })} />
      <select
        aria-label="Wearable category"
        value={filters.categories.length === 1 ? filters.categories[0] : filters.categories.length ? "multi" : ""}
        onChange={(e) => setFilters({ categories: e.target.value ? [e.target.value as WearableCategory] : [] })}
        className="h-10 rounded-xl border border-line bg-white px-3 text-[15px]"
      >
        <option value="">All categories</option>
        {filters.categories.length > 1 && <option value="multi">{filters.categories.length} categories selected</option>}
        {(Object.keys(CATEGORY_LABELS) as WearableCategory[]).map((c) => (
          <option key={c} value={c}>
            {CATEGORY_LABELS[c]}
          </option>
        ))}
      </select>
      <Button onClick={() => open(true)}>
        <SlidersHorizontal size={16} /> All filters{n > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-white">{n}</span>}
      </Button>
      {n > 0 && (
        <Button variant="ghost" onClick={reset}>
          <RotateCcw size={15} /> Reset
        </Button>
      )}
      {children && <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
