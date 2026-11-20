"use client";

import { MessageSquareQuote, Star } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { FilterBar } from "@/components/FilterBar";
import { SignalItem } from "@/components/SignalItem";
import { Button, Chip, DemoBadge, Empty, PageHeader, VerificationBadge, inputCls } from "@/components/ui";
import { BriefView } from "@/components/dashboard/Tiles";
import { answerFromEvidence } from "@/lib/brief";
import { COMPANY_BY_ID, SOURCES } from "@/lib/data";
import { useFiltered } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { SIGNAL_CATEGORY_LABELS, VERIFICATION_META } from "@/lib/taxonomy";
import type { SignalCategory, Verification } from "@/lib/types";

export function MarketIntelligence() {
  const { signals } = useFiltered();
  const [cats, setCats] = useState<SignalCategory[]>([]);
  const [ver, setVer] = useState<Verification[]>([]);
  const [sort, setSort] = useState<"recent" | "confidence">("recent");
  const [q, setQ] = useState("");
  const params = useSearchParams();
  const initialTab = params.get("tab");
  const [tab, setTab] = useState<"feed" | "brief" | "watchlist" | "sources">(
    initialTab === "brief" || initialTab === "watchlist" || initialTab === "sources" ? initialTab : "feed",
  );

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return signals
      .filter((s) => !cats.length || cats.includes(s.category))
      .filter((s) => !ver.length || ver.includes(s.verification))
      .filter((s) => !t || `${s.title} ${s.summary} ${COMPANY_BY_ID[s.companyId].name}`.toLowerCase().includes(t))
      .sort((a, b) => (sort === "recent" ? b.publishedAt.localeCompare(a.publishedAt) : b.confidence - a.confidence));
  }, [signals, cats, ver, sort, q]);

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <div>
      <PageHeader title="Market Intelligence" subtitle="Signals, cited briefs, watchlists and the source register." actions={<DemoBadge label="Demo dataset" />} />
      <FilterBar />
      <div role="tablist" aria-label="Market intelligence sections" className="mb-4 flex flex-wrap gap-2">
        {(
          [
            ["feed", `Signals (${signals.length})`],
            ["brief", "Cited brief & Ask"],
            ["watchlist", "Watchlist"],
            ["sources", "Source register"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-xl px-4 py-2 text-[15px] font-medium ${tab === id ? "bg-primary text-white" : "border border-line bg-white text-ink hover:bg-softer"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "feed" && (
        <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="card h-fit space-y-4 p-4">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Search signals</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} className={inputCls} placeholder="Keyword or company" />
            </label>
            <div>
              <p className="mb-1.5 text-sm font-semibold">Signal type</p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(SIGNAL_CATEGORY_LABELS) as SignalCategory[]).map((c) => (
                  <Chip key={c} active={cats.includes(c)} onClick={() => setCats(toggle(cats, c))}>
                    {SIGNAL_CATEGORY_LABELS[c]}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-sm font-semibold">Verification</p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(VERIFICATION_META) as Verification[]).map((v) => (
                  <Chip key={v} active={ver.includes(v)} onClick={() => setVer(toggle(ver, v))}>
                    {VERIFICATION_META[v].icon} {VERIFICATION_META[v].label}
                  </Chip>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={inputCls}>
                <option value="recent">Most recent</option>
                <option value="confidence">Highest confidence</option>
              </select>
            </label>
            {(cats.length > 0 || ver.length > 0 || q) && (
              <Button size="sm" onClick={() => { setCats([]); setVer([]); setQ(""); }}>
                Clear feed filters
              </Button>
            )}
          </div>
          <div>
            <p className="mb-2 text-sm text-muted" aria-live="polite">
              {list.length} signals
            </p>
            {list.length === 0 ? (
              <Empty title="No signals match" hint="Widen the time window or clear filters." />
            ) : (
              <ul className="grid gap-2 md:grid-cols-2">
                {list.map((s) => (
                  <li key={s.id} className="rounded-xl bg-white">
                    <SignalItem s={s} showSummary />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === "brief" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-semibold">Wearable market brief (cited)</h2>
            <BriefView />
          </section>
          <AskEvidence />
        </div>
      )}

      {tab === "watchlist" && <Watchlist />}
      {tab === "sources" && <SourceRegister />}
    </div>
  );
}

function AskEvidence() {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const { signals } = useFiltered();
  const select = useStore((s) => s.select);
  const answer = useMemo(() => (asked ? answerFromEvidence(asked, signals) : null), [asked, signals]);
  return (
    <section className="card p-5">
      <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold">
        <MessageSquareQuote size={18} className="text-primary" /> Ask the evidence
      </h2>
      <p className="mb-3 text-sm text-muted">Keyword retrieval over the signals in view. Answers only quote loaded records, each cited — otherwise it declines. No AI model is used.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setAsked(q);
        }}
        className="flex gap-2"
      >
        <input aria-label="Question" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Which buyers opened tenders?" className={inputCls} />
        <Button type="submit" variant="primary" disabled={!q.trim()}>
          Ask
        </Button>
      </form>
      {asked &&
        (answer ? (
          <ul className="mt-4 space-y-2">
            {answer.map((a, i) => (
              <li key={a.cites[0].id} className="rounded-xl border border-line px-3 py-2">
                <p className="text-[15px]">
                  {a.text}{" "}
                  <button type="button" className="align-super text-xs font-semibold text-primary-deep hover:underline" onClick={() => select({ type: "signal", id: a.cites[0].id })}>
                    [{i + 1}]
                  </button>
                </p>
                <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                  <VerificationBadge v={a.cites[0].verification} /> {a.cites[0].publishedAt.slice(0, 10)} · confidence {a.confidence}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-xl border border-line bg-softer px-3 py-2 text-[15px]">
            I can’t answer that from the records in view — no matching evidence. Try different keywords or widen the filters.
          </p>
        ))}
    </section>
  );
}

function Watchlist() {
  const watchlist = useStore((s) => s.watchlist);
  const toggle = useStore((s) => s.toggleWatch);
  const select = useStore((s) => s.select);
  const { signals } = useFiltered();
  if (!watchlist.length) return <Empty title="Your watchlist is empty" hint="Use “Watch company” in any company panel." />;
  return (
    <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {watchlist.map((id) => {
        const c = COMPANY_BY_ID[id];
        if (!c) return null;
        const recent = signals.filter((s) => s.companyId === id);
        return (
          <li key={id} className="card p-4">
            <div className="flex items-start justify-between gap-2">
              <button type="button" className="text-left text-lg font-semibold text-primary-deep hover:underline" onClick={() => select({ type: "company", id })}>
                {c.name}
              </button>
              <button type="button" aria-label={`Unwatch ${c.name}`} onClick={() => toggle(id)} className="rounded-lg p-1 hover:bg-soft">
                <Star size={18} className="fill-amber-400 text-amber-500" />
              </button>
            </div>
            <p className="text-sm text-muted">{c.description}</p>
            <p className="mt-2 text-sm font-medium">{recent.length} signals in window</p>
            <ul className="mt-1 space-y-1">
              {recent.slice(0, 2).map((s) => (
                <li key={s.id}>
                  <SignalItem s={s} compact />
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}

function SourceRegister() {
  return (
    <section id="sources" className="card overflow-hidden">
      <div className="p-4">
        <h2 className="text-lg font-semibold">Source register</h2>
        <p className="text-sm text-muted">
          Demo sources back the fictional signals. Real sources are <strong>proposed only</strong> — nothing is retrieved from them yet; licence and terms must be confirmed before activation.
        </p>
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-softer text-muted">
            <tr>
              {["Source", "Type", "Coverage", "Access", "Licence / terms", "Frequency", "Tier", "Status"].map((h) => (
                <th key={h} className="px-3 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SOURCES.map((s) => (
              <tr key={s.id} className="border-t border-line align-top">
                <td className="px-3 py-2">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary-deep hover:underline">
                    {s.name}
                  </a>
                  {s.demo && <DemoBadge className="ml-2 !text-[10px]" label="Demo" />}
                  <p className="text-xs text-muted">{s.notes}</p>
                </td>
                <td className="px-3 py-2">{s.type}</td>
                <td className="px-3 py-2">{s.coverage}</td>
                <td className="px-3 py-2">{s.access}</td>
                <td className="px-3 py-2">{s.licence}</td>
                <td className="px-3 py-2">{s.frequency}</td>
                <td className="px-3 py-2">{s.tier}</td>
                <td className="px-3 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"}`}>{s.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
