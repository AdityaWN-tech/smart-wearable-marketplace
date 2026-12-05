"use client";

import { Briefcase, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { FilterBar } from "@/components/FilterBar";
import { Button, Empty, PageHeader, inputCls } from "@/components/ui";
import { useFiltered, useSignals } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { CATEGORY_LABELS, REGION_LABELS, ROLE_LABELS } from "@/lib/taxonomy";
import type { CompanyRole } from "@/lib/types";

const ROLE_GROUPS: { label: string; roles: CompanyRole[] }[] = [
  { label: "All", roles: [] },
  { label: "Brands", roles: ["brand"] },
  { label: "Manufacturers", roles: ["manufacturer", "oem", "odm", "contract-manufacturer"] },
  { label: "Suppliers", roles: ["component-supplier"] },
  { label: "Buyers", roles: ["retailer", "distributor", "enterprise-buyer", "healthcare-buyer"] },
  { label: "Investors", roles: ["investor"] },
  { label: "R&D", roles: ["research-centre"] },
];

export function CompaniesView() {
  const { companies, stageOf } = useFiltered();
  const allSignals = useSignals();
  const stages = useStore((s) => s.stages);
  const watchlist = useStore((s) => s.watchlist);
  const toggleWatch = useStore((s) => s.toggleWatch);
  const select = useStore((s) => s.select);
  const addOpportunity = useStore((s) => s.addOpportunity);
  const [group, setGroup] = useState(0);
  const [q, setQ] = useState("");
  const [watchedOnly, setWatchedOnly] = useState(false);

  const list = useMemo(() => {
    const g = ROLE_GROUPS[group].roles;
    const t = q.trim().toLowerCase();
    return companies
      .filter((c) => !g.length || c.roles.some((r) => g.includes(r)))
      .filter((c) => !watchedOnly || watchlist.includes(c.id))
      .filter((c) => !t || `${c.name} ${c.description} ${c.hqCountry}`.toLowerCase().includes(t))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [companies, group, q, watchedOnly, watchlist]);

  return (
    <div>
      <PageHeader title="Companies" subtitle="Brands, manufacturers, suppliers, buyers, investors and research centres." actions={<span className="text-sm text-muted">Listed wearable companies · public information</span>} />
      <FilterBar>
        <input aria-label="Search companies" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search companies" className={`${inputCls} w-56`} />
        <label className="flex items-center gap-2 text-[15px]">
          <input type="checkbox" className="h-4 w-4 accent-[var(--color-primary)]" checked={watchedOnly} onChange={(e) => setWatchedOnly(e.target.checked)} /> Watched only
        </label>
      </FilterBar>
      <div role="tablist" aria-label="Company type" className="mb-4 flex flex-wrap gap-2">
        {ROLE_GROUPS.map((g, i) => (
          <button key={g.label} role="tab" aria-selected={group === i} onClick={() => setGroup(i)} className={`rounded-xl px-3.5 py-1.5 text-[15px] font-medium ${group === i ? "bg-primary text-white" : "border border-line bg-white hover:bg-softer"}`}>
            {g.label}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty title="No companies match" hint="Adjust filters or search." />
      ) : (
        <div className="card relative overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-[15px]">
            <thead className="bg-softer text-sm text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Company</th>
                <th className="px-3 py-2.5 font-medium">Roles</th>
                <th className="px-3 py-2.5 font-medium">Categories</th>
                <th className="px-3 py-2.5 font-medium">HQ</th>
                <th className="px-3 py-2.5 font-medium">Signals</th>
                <th className="px-3 py-2.5 font-medium">Pipeline</th>
                <th className="px-3 py-2.5 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => {
                const watched = watchlist.includes(c.id);
                const st = stageOf[c.id];
                return (
                  <tr key={c.id} className="border-t border-line align-top hover:bg-softer/60">
                    <td className="px-4 py-3">
                      <button type="button" className="text-left font-semibold text-primary-deep hover:underline" onClick={() => select({ type: "company", id: c.id })}>
                        {c.name}
                      </button>
                      <p className="max-w-xs text-sm text-muted">{c.description}</p>
                    </td>
                    <td className="px-3 py-3 text-sm">{c.roles.map((r) => ROLE_LABELS[r]).join(", ")}</td>
                    <td className="px-3 py-3 text-sm">{c.categories.slice(0, 3).map((x) => CATEGORY_LABELS[x]).join(", ")}</td>
                    <td className="px-3 py-3 text-sm">
                      {c.hqCountry}
                      <span className="block text-xs text-muted">{REGION_LABELS[c.region]}</span>
                    </td>
                    <td className="px-3 py-3 text-sm tabular-nums">{allSignals.filter((s) => s.companyId === c.id).length}</td>
                    <td className="px-3 py-3 text-sm">{st ? stages.find((x) => x.id === st)?.name : <span className="text-muted">—</span>}</td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        <button type="button" aria-label={watched ? `Unwatch ${c.name}` : `Watch ${c.name}`} aria-pressed={watched} onClick={() => toggleWatch(c.id)} className="rounded-lg p-1.5 hover:bg-soft">
                          <Star size={17} className={watched ? "fill-amber-400 text-amber-500" : "text-muted"} />
                        </button>
                        <Button size="sm" variant="ghost" onClick={() => addOpportunity({ name: `${c.name} opportunity`, companyId: c.id })} aria-label={`Add ${c.name} to pipeline`}>
                          <Briefcase size={15} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-sm text-muted">{list.length} companies</p>
    </div>
  );
}
