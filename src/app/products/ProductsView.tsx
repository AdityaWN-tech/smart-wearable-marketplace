"use client";

import { Columns3, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { FilterBar } from "@/components/FilterBar";
import { Button, Chip, Empty, PageHeader, inputCls } from "@/components/ui";
import { COMPANY_BY_ID, PRODUCT_BY_ID } from "@/lib/data";
import { useFiltered } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { CATEGORY_LABELS, PRODUCT_STAGE_LABELS, REGION_LABELS, TECH_LABELS } from "@/lib/taxonomy";

export function ProductsView() {
  const { products } = useFiltered();
  const select = useStore((s) => s.select);
  const params = useSearchParams();
  const [compare, setCompare] = useState<string[]>(() => {
    const id = params.get("compare");
    return id && PRODUCT_BY_ID[id] ? [id] : [];
  });
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"name" | "release" | "price">("release");

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return products
      .filter((p) => !t || `${p.name} ${COMPANY_BY_ID[p.brandId].name} ${p.useCase}`.toLowerCase().includes(t))
      .sort((a, b) =>
        sort === "name" ? a.name.localeCompare(b.name) : sort === "price" ? (b.price?.amount ?? -1) - (a.price?.amount ?? -1) : (b.releaseDate ?? "9999").localeCompare(a.releaseDate ?? "9999"),
      );
  }, [products, q, sort]);

  const toggleCompare = (id: string) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 4 ? c : [...c, id]));
  const compared = compare.map((id) => PRODUCT_BY_ID[id]);
  const specKeys = [...new Set(compared.flatMap((p) => Object.keys(p.specs)))];

  return (
    <div>
      <PageHeader title="Products" subtitle="Wearable product catalogue and side-by-side comparison." actions={<span className="text-sm text-muted">Real product lines · public information</span>} />
      <FilterBar>
        <input aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className={`${inputCls} w-56`} />
        <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-10 rounded-xl border border-line bg-white px-3">
          <option value="release">Newest release</option>
          <option value="name">Name</option>
          <option value="price">Price (sourced only)</option>
        </select>
      </FilterBar>

      {compared.length > 0 && (
        <section className="card mb-5 overflow-hidden" aria-labelledby="compare-title">
          <div className="flex flex-wrap items-center justify-between gap-2 p-4">
            <h2 id="compare-title" className="flex items-center gap-2 text-lg font-semibold">
              <Columns3 size={18} className="text-primary" /> Comparison ({compared.length}/4)
            </h2>
            <Button size="sm" onClick={() => setCompare([])}>
              Clear comparison
            </Button>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="bg-softer">
                <tr>
                  <th className="w-44 px-3 py-2 text-sm font-medium text-muted">Attribute</th>
                  {compared.map((p) => (
                    <th key={p.id} className="px-3 py-2">
                      <span className="flex items-center justify-between gap-2">
                        <button type="button" className="font-semibold text-primary-deep hover:underline" onClick={() => select({ type: "product", id: p.id })}>
                          {p.name}
                        </button>
                        <button type="button" aria-label={`Remove ${p.name} from comparison`} onClick={() => toggleCompare(p.id)} className="rounded p-0.5 text-muted hover:bg-soft">
                          <X size={14} />
                        </button>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["Brand", (id: string) => COMPANY_BY_ID[PRODUCT_BY_ID[id].brandId].name],
                  ["Category", (id: string) => CATEGORY_LABELS[PRODUCT_BY_ID[id].category]],
                  ["Stage", (id: string) => PRODUCT_STAGE_LABELS[PRODUCT_BY_ID[id].stage]],
                  ["Release", (id: string) => PRODUCT_BY_ID[id].releaseDate ?? "Not announced"],
                  ["Price", (id: string) => { const pr = PRODUCT_BY_ID[id].price; return pr ? `${pr.currency} ${pr.amount} (${pr.observedAt.slice(0, 10)})` : "Not tracked"; }],
                  ["Technologies", (id: string) => PRODUCT_BY_ID[id].technologies.map((t) => TECH_LABELS[t]).join(", ")],
                  ["Regions", (id: string) => PRODUCT_BY_ID[id].regions.map((r) => REGION_LABELS[r]).join(", ")],
                  ...specKeys.map((k) => [k, (id: string) => PRODUCT_BY_ID[id].specs[k] ?? "—"] as const),
                ].map(([label, fn]) => (
                  <tr key={label as string} className="border-t border-line align-top">
                    <th scope="row" className="px-3 py-2 text-sm font-medium text-muted">
                      {label as string}
                    </th>
                    {compared.map((p) => (
                      <td key={p.id} className="px-3 py-2">
                        {(fn as (id: string) => string)(p.id)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {list.length === 0 ? (
        <Empty title="No products match" hint="Reset filters to see all product lines." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.map((p) => (
            <li key={p.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <button type="button" onClick={() => select({ type: "product", id: p.id })} className="text-left text-lg font-semibold text-ink hover:text-primary-deep">
                    {p.name}
                  </button>
                  <p className="text-sm text-muted">{COMPANY_BY_ID[p.brandId].name}</p>
                </div>
                <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-xs font-medium">{PRODUCT_STAGE_LABELS[p.stage]}</span>
              </div>
              <p className="mt-2 text-sm">
                <span className="rounded-full bg-soft px-2 py-0.5 text-primary-deep">{CATEGORY_LABELS[p.category]}</span>
              </p>
              <p className="mt-2 text-sm text-muted">{p.useCase}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {p.technologies.slice(0, 4).map((t) => (
                  <span key={t} className="rounded-full border border-line px-2 py-0.5 text-xs">
                    {TECH_LABELS[t]}
                  </span>
                ))}
              </div>
              <div className="mt-auto flex items-center justify-between pt-3">
                <span className="text-sm">{p.price ? <><strong>USD {p.price.amount}</strong> <span className="text-xs text-muted">list price</span></> : <span className="text-muted">Price not tracked</span>}</span>
                <Chip active={compare.includes(p.id)} onClick={() => toggleCompare(p.id)} title={compare.length >= 4 && !compare.includes(p.id) ? "Compare up to 4 products" : undefined}>
                  {compare.includes(p.id) ? "✓ Comparing" : "Compare"}
                </Chip>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
