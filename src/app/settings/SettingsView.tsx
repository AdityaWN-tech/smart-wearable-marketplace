"use client";

import Link from "next/link";
import { Button, PageHeader } from "@/components/ui";
import { SOURCES } from "@/lib/data";
import { useStore } from "@/lib/store";
import { TILES } from "@/lib/tiles";

export function SettingsView() {
  const hidden = useStore((s) => s.hiddenTiles);
  const toggleHidden = useStore((s) => s.toggleTileHidden);
  const stages = useStore((s) => s.stages);
  const resetDemo = useStore((s) => s.resetDemo);
  const customViews = useStore((s) => s.customViews);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" subtitle="Workspace preferences, layout and data sources." />
      <div className="space-y-4">
        <section className="card p-5">
          <h2 className="mb-2 text-lg font-semibold">Overview tiles</h2>
          <ul className="grid gap-1 sm:grid-cols-2">
            {TILES.map((t) => (
              <li key={t.id}>
                <label className="flex items-center gap-2 py-1 text-[15px]">
                  <input type="checkbox" className="h-4 w-4 accent-[var(--color-primary)]" checked={!hidden.includes(t.id)} onChange={() => toggleHidden(t.id)} />
                  {t.title}
                </label>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="mb-2 text-lg font-semibold">Pipeline stages</h2>
          <p className="text-[15px]">{stages.map((s) => s.name).join(" → ")}</p>
          <Link href="/pipeline" className="mt-2 inline-block font-medium text-primary-deep hover:underline">
            Edit stages on the Pipeline page →
          </Link>
        </section>
        <section className="card p-5">
          <h2 className="mb-2 text-lg font-semibold">Data</h2>
          <p className="text-[15px]">
            News and stock quotes are live from Finnhub. {SOURCES.filter((s) => s.status === "active").length} sources active, {SOURCES.filter((s) => s.status === "proposed").length} more proposed (not connected yet).
          </p>
          <p className="mt-1 text-sm text-muted">Workspace data (views, pipeline, whiteboard, reports, watchlist) is stored only in this browser’s local storage. {customViews.length} custom views saved.</p>
          <Link href="/market-intelligence?tab=sources" className="mt-2 inline-block font-medium text-primary-deep hover:underline">
            Open source register →
          </Link>
        </section>
        <section className="card border-rose-200 p-5">
          <h2 className="mb-2 text-lg font-semibold">Reset</h2>
          <p className="mb-3 text-sm text-muted">Clear your saved views, pipeline, whiteboard and reports in this browser.</p>
          <Button variant="danger" onClick={() => confirm("Reset the workspace? This clears your local pipeline, whiteboard, views and reports.") && resetDemo()}>
            Reset workspace
          </Button>
        </section>
      </div>
    </div>
  );
}
