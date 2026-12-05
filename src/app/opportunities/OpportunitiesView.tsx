"use client";

import { Briefcase, PencilRuler } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { FilterBar } from "@/components/FilterBar";
import { SignalItem } from "@/components/SignalItem";
import { Button, Empty, PageHeader, inputCls } from "@/components/ui";
import { COMPANIES, COMPANY_BY_ID } from "@/lib/data";
import { findMatches } from "@/lib/matching";
import { useFiltered, useSignals } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { ROLE_LABELS } from "@/lib/taxonomy";

export function OpportunitiesView() {
  const params = useSearchParams();
  const router = useRouter();
  const forId = params.get("for") && COMPANY_BY_ID[params.get("for")!] ? params.get("for")! : "garmin";
  const me = COMPANY_BY_ID[forId];
  const { companies, signals } = useFiltered();
  const allowed = useMemo(() => new Set(companies.map((c) => c.id)), [companies]);
  const allSignals = useSignals();
  const matches = useMemo(() => findMatches(me, allSignals).filter((m) => allowed.has(m.company.id)), [me, allSignals, allowed]);
  const select = useStore((s) => s.select);
  const addOpportunity = useStore((s) => s.addOpportunity);
  const addWb = useStore((s) => s.addWhiteboardItem);
  const demand = signals.filter((s) => s.category === "procurement" || (["market", "money"].includes(s.category) && /\b(demand|orders?|sales|adoption|growth|expan\w*)\b/i.test(s.title)));

  return (
    <div>
      <PageHeader title="Opportunities" subtitle="Supplier / buyer matching with explained reasons, plus open demand signals." actions={<span className="text-sm text-muted">Heuristic on public product categories</span>} />
      <FilterBar />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card p-4 sm:p-5" aria-labelledby="match-title">
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <div className="flex-1">
              <h2 id="match-title" className="text-lg font-semibold">
                Matches for
              </h2>
              <p className="text-sm text-muted">Choose whose perspective to match from.</p>
            </div>
            <select aria-label="Match from company" value={forId} onChange={(e) => router.replace(`/opportunities?for=${e.target.value}`)} className={`${inputCls} max-w-xs`}>
              {COMPANIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.roles.map((r) => ROLE_LABELS[r]).join(", ")}
                </option>
              ))}
            </select>
          </div>
          <p className="mb-3 rounded-xl border border-line bg-softer px-3 py-2 text-sm text-muted">
            Score = shared categories (≤40) + technology overlap (≤20) + shared regions (15) + stated needs met (15) + recent intent signals (10). It is a ranking aid, not a compatibility claim.
          </p>
          {matches.length === 0 ? (
            <Empty title="No complementary companies match the current filters" hint="Reset filters or choose another perspective." />
          ) : (
            <ul className="space-y-3">
              {matches.map((m) => (
                <li key={m.company.id} className="rounded-2xl border border-line p-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-soft text-primary-deep">
                      <span className="text-xl font-bold tabular-nums">{m.score}</span>
                      <span className="text-[10px] uppercase">score</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <button type="button" className="text-left text-lg font-semibold text-primary-deep hover:underline" onClick={() => select({ type: "company", id: m.company.id })}>
                        {m.company.name}
                      </button>
                      <p className="text-sm font-medium text-teal">{m.relation}</p>
                      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-[15px]">
                        {m.reasons.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                      <ul className="mt-2 space-y-0.5 text-sm text-amber-800">
                        {m.caveats.map((c) => (
                          <li key={c}>⚠ {c}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button size="sm" onClick={() => addOpportunity({ name: `${me.name} × ${m.company.name}`, companyId: m.company.id, nextAction: "Qualify fit" })}>
                        <Briefcase size={15} /> Add to pipeline
                      </Button>
                      <Button size="sm" onClick={() => addWb({ board: "Product-to-buyer fit", kind: "company", refId: m.company.id, title: m.company.name, body: `${m.relation}. Score ${m.score}. ${m.reasons.join(". ")}` })}>
                        <PencilRuler size={15} /> Save to fit board
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card h-fit p-4" aria-labelledby="demand-title">
          <h2 id="demand-title" className="mb-2 text-lg font-semibold">
            Open demand & buying signals
          </h2>
          {demand.length === 0 ? (
            <Empty title="No demand signals in window" />
          ) : (
            <ul className="space-y-2">
              {demand.map((s) => (
                <li key={s.id}>
                  <SignalItem s={s} />
                  <div className="mt-1 flex justify-end">
                    <Button size="sm" variant="ghost" onClick={() => addOpportunity({ name: s.title, companyId: s.companyId, evidence: [s.id], nextAction: "Review requirement" })}>
                      <Briefcase size={14} /> Pursue
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
