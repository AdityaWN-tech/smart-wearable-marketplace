"use client";

import { Download, Printer, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { download } from "../whiteboard/WhiteboardView";
import { Button, Empty, Field, PageHeader, cx, inputCls } from "@/components/ui";
import { sourceLabel } from "@/lib/data";
import { useSignalById } from "@/lib/selectors";
import { useStore } from "@/lib/store";

export function ReportsView() {
  const signalById = useSignalById();
  const reports = useStore((s) => s.reports);
  const update = useStore((s) => s.updateReport);
  const del = useStore((s) => s.deleteReport);
  const select = useStore((s) => s.select);
  const [openId, setOpenId] = useState<string | null>(null);
  const current = reports.find((r) => r.id === openId) ?? reports[0];

  return (
    <div>
      <PageHeader title="Reports" subtitle="Saved briefs from the market brief and Whiteboard. Edit, export or print." />
      {reports.length === 0 ? (
        <Empty
          title="No saved reports yet"
          hint="Save the cited market brief or generate an opportunity brief on the Whiteboard."
          action={
            <div className="flex gap-2">
              <Link href="/market-intelligence?tab=brief" className="rounded-xl border border-line bg-white px-4 py-2 font-medium text-primary-deep hover:bg-soft">
                Open market brief
              </Link>
              <Link href="/whiteboard" className="rounded-xl bg-primary px-4 py-2 font-medium text-white">
                Open Whiteboard
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
          <ul className="no-print card h-fit space-y-1 p-2">
            {reports.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setOpenId(r.id)} className={cx("w-full rounded-xl px-3 py-2 text-left", current?.id === r.id ? "bg-soft font-semibold text-primary-deep" : "hover:bg-softer")}>
                  {r.title}
                  <span className="block text-xs font-normal text-muted">{r.createdAt.slice(0, 16).replace("T", " ")}</span>
                </button>
              </li>
            ))}
          </ul>
          {current && (
            <article className="card p-5">
              <div className="no-print mb-3 flex flex-wrap gap-2">
                <Button onClick={() => download(`${current.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.md`, current.body)}>
                  <Download size={15} /> Download .md
                </Button>
                <Button onClick={() => window.print()}>
                  <Printer size={15} /> Print / PDF
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    if (confirm(`Delete “${current.title}”?`)) {
                      del(current.id);
                      setOpenId(null);
                    }
                  }}
                >
                  <Trash2 size={15} /> Delete
                </Button>
              </div>
              <div className="no-print space-y-3">
                <Field label="Title">
                  <input className={inputCls} value={current.title} onChange={(e) => update(current.id, { title: e.target.value })} />
                </Field>
                <Field label="Body (Markdown)">
                  <textarea rows={18} className={`${inputCls} font-mono text-sm`} value={current.body} onChange={(e) => update(current.id, { body: e.target.value })} />
                </Field>
              </div>
              <div className="hidden whitespace-pre-wrap print:block">
                <h1 className="text-2xl font-bold">{current.title}</h1>
                {current.body}
              </div>
              <section className="mt-4">
                <h2 className="mb-1 font-semibold">Citations ({current.citations.length})</h2>
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {current.citations.map((id) => {
                    const live = signalById[id];
                    const s = live ? { id, title: live.title, publisher: sourceLabel(live), url: live.sourceUrl, publishedAt: live.publishedAt, verification: live.verification } : current.sources?.find((x) => x.id === id);
                    if (!s) return <li key={id} className="text-muted">Cited news item is no longer available.</li>;
                    return (
                      <li key={id}>
                        <button type="button" className="no-print text-left text-primary-deep hover:underline" onClick={() => select({ type: "signal", id })}>
                          {s.title}
                        </button>
                        <span className="hidden print:inline">{s.title}</span> — {s.publisher}, {s.publishedAt.slice(0, 10)}, {s.verification} ·{" "}
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-muted hover:underline">
                          {s.url}
                        </a>
                      </li>
                    );
                  })}
                </ol>
                <p className="mt-2 text-xs text-muted">Cited items are news articles retrieved via Finnhub; categories and verification were assigned automatically.</p>
              </section>
            </article>
          )}
        </div>
      )}
    </div>
  );
}
