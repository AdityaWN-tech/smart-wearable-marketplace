"use client";

import { FileText, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Empty, Field, Modal, PageHeader, cx, inputCls } from "@/components/ui";
import { COMPANIES, COMPANY_BY_ID, PRODUCTS, PRODUCT_BY_ID, sourceLabel } from "@/lib/data";
import { useSignals } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { CATEGORY_LABELS, PRODUCT_STAGE_LABELS, ROLE_LABELS, TECH_LABELS } from "@/lib/taxonomy";
import type { Signal, WhiteboardItem, WhiteboardKind } from "@/lib/types";

export function buildOpportunityBrief(items: WhiteboardItem[], signals: Signal[]) {
  const byId = Object.fromEntries(signals.map((s) => [s.id, s]));
  const companyOf = (i: WhiteboardItem) =>
    i.kind === "company" ? i.refId : i.kind === "product" && i.refId ? PRODUCT_BY_ID[i.refId]?.brandId : i.kind === "signal" && i.refId ? byId[i.refId]?.companyId : undefined;
  const companies = [...new Set(items.map(companyOf).filter(Boolean) as string[])];
  // Board signals that have left the 14-day live feed can no longer be cited.
  const evidence = [
    ...new Set([
      ...items.filter((i) => i.kind === "signal" && i.refId && byId[i.refId]).map((i) => i.refId!),
      ...signals.filter((s) => companies.includes(s.companyId) && s.verification !== "disputed").slice(0, 6).map((s) => s.id),
    ]),
  ];
  const lines: string[] = [];
  lines.push(`# Opportunity brief`);
  lines.push("");
  lines.push(`_Template-generated from ${items.length} whiteboard item(s). Edit freely. Evidence is live news retrieved via Finnhub._`);
  lines.push("");
  lines.push("## Summary");
  lines.push(companies.length ? `Opportunity involving ${companies.map((c) => COMPANY_BY_ID[c].name).join(", ")}. [Describe the opportunity in one or two sentences.]` : "[Describe the opportunity.]");
  lines.push("");
  lines.push("## Evidence");
  if (!evidence.length) lines.push("- [No linked signals — add signals to the board for traceable evidence.]");
  evidence.forEach((id, n) => {
    const s = byId[id];
    lines.push(`- [${n + 1}] ${s.title} — ${sourceLabel(s)}, ${s.publishedAt.slice(0, 10)}, ${s.verification} (confidence ${s.confidence}) <${s.sourceUrl}>`);
  });
  lines.push("");
  lines.push("## Notes from the board");
  items.filter((i) => i.kind === "note").forEach((i) => lines.push(`- ${i.title}${i.body ? `: ${i.body}` : ""}`));
  if (!items.some((i) => i.kind === "note")) lines.push("- [None]");
  lines.push("");
  lines.push("## Assumptions");
  lines.push("- [List what must be true for this to work — volumes, pricing, certification, timing.]");
  lines.push("");
  lines.push("## Risks");
  const risks = evidence.map((id) => byId[id]).filter((s) => s.category === "supply" || s.category === "standards");
  risks.forEach((s) => lines.push(`- ${s.title} [${evidence.indexOf(s.id) + 1}]`));
  lines.push("- [Add commercial, technical and regulatory risks.]");
  lines.push("");
  lines.push("## Next actions");
  lines.push("- [ ] [Owner] — [Action] — [Date]");
  return { body: lines.join("\n"), citations: evidence };
}

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function WhiteboardView() {
  const signals = useSignals();
  const items = useStore((s) => s.whiteboard);
  const boards = useStore((s) => s.boards);
  const addBoard = useStore((s) => s.addBoard);
  const add = useStore((s) => s.addWhiteboardItem);
  const update = useStore((s) => s.updateWhiteboardItem);
  const remove = useStore((s) => s.removeWhiteboardItem);
  const saveReport = useStore((s) => s.saveReport);
  const select = useStore((s) => s.select);
  const [board, setBoard] = useState(boards[0]);
  const [picked, setPicked] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [newBoard, setNewBoard] = useState(false);
  const [boardName, setBoardName] = useState("");
  const [brief, setBrief] = useState<{ body: string; citations: string[] } | null>(null);
  const [briefTitle, setBriefTitle] = useState("Opportunity brief");

  const boardItems = items.filter((i) => i.board === board);
  const companyItems = boardItems.filter((i) => i.kind === "company" && i.refId && COMPANY_BY_ID[i.refId]);
  const productItems = boardItems.filter((i) => i.kind === "product" && i.refId && PRODUCT_BY_ID[i.refId]);

  return (
    <div>
      <PageHeader
        title="Whiteboard"
        subtitle="Save research, compare competitors, build shortlists and draft opportunity briefs."
        actions={
          <>
            <Button onClick={() => setAdding(true)}>
              <Plus size={16} /> Add item
            </Button>
            <Button
              variant="primary"
              disabled={!boardItems.length}
              onClick={() => {
                const src = picked.length ? boardItems.filter((i) => picked.includes(i.id)) : boardItems;
                setBrief(buildOpportunityBrief(src, signals));
                setBriefTitle(`Opportunity brief — ${board}`);
              }}
            >
              <FileText size={16} /> Generate opportunity brief {picked.length ? `(${picked.length})` : ""}
            </Button>
          </>
        }
      />
      <div role="tablist" aria-label="Boards" className="mb-4 flex flex-wrap gap-2">
        {boards.map((b) => (
          <button key={b} role="tab" aria-selected={board === b} onClick={() => { setBoard(b); setPicked([]); }} className={cx("rounded-xl px-3.5 py-1.5 text-[15px] font-medium", board === b ? "bg-primary text-white" : "border border-line bg-white hover:bg-softer")}>
            {b} <span className="opacity-70">({items.filter((i) => i.board === b).length})</span>
          </button>
        ))}
        <button type="button" onClick={() => setNewBoard(true)} className="rounded-xl border border-dashed border-line-strong px-3.5 py-1.5 text-[15px] text-primary-deep hover:bg-soft">
          + New board
        </button>
      </div>

      {boardItems.length === 0 ? (
        <Empty title={`“${board}” is empty`} hint="Add notes, companies, products or signals — or use “Save to Whiteboard” anywhere in the app." action={<Button onClick={() => setAdding(true)}>Add item</Button>} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {boardItems.map((i) => (
            <li key={i.id} className={cx("card flex flex-col p-4", picked.includes(i.id) && "ring-2 ring-primary")}>
              <div className="mb-2 flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
                  <input type="checkbox" className="h-4 w-4 accent-[var(--color-primary)]" checked={picked.includes(i.id)} onChange={() => setPicked((p) => (p.includes(i.id) ? p.filter((x) => x !== i.id) : [...p, i.id]))} aria-label={`Include ${i.title} in brief`} />
                  {i.kind}
                </label>
                <select aria-label="Move to board" value={i.board} onChange={(e) => update(i.id, { board: e.target.value })} className="ml-auto rounded-lg border border-line px-1.5 py-0.5 text-xs">
                  {boards.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
                <button type="button" aria-label={`Remove ${i.title}`} onClick={() => remove(i.id)} className="rounded-lg p-1 text-muted hover:bg-rose-50 hover:text-rose-700">
                  <Trash2 size={15} />
                </button>
              </div>
              <input aria-label="Title" value={i.title} onChange={(e) => update(i.id, { title: e.target.value })} className="w-full rounded-lg border border-transparent px-1 text-[16px] font-semibold hover:border-line focus:border-primary focus:outline-none" />
              <textarea aria-label="Notes" rows={3} value={i.body} placeholder="Add notes…" onChange={(e) => update(i.id, { body: e.target.value })} className="mt-1 w-full flex-1 resize-y rounded-lg border border-transparent px-1 text-[15px] text-ink hover:border-line focus:border-primary focus:outline-none" />
              {i.refId && i.kind !== "note" && (
                <button type="button" onClick={() => select({ type: i.kind as "company" | "product" | "signal", id: i.refId! })} className="mt-2 self-start text-sm font-medium text-primary-deep hover:underline">
                  Open record →
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {companyItems.length >= 2 && (
        <section className="card mt-5 relative overflow-x-auto p-4">
          <h2 className="mb-2 text-lg font-semibold">Company comparison</h2>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr>
                <th />
                {companyItems.map((i) => (
                  <th key={i.id} className="pb-2 pr-3 text-[15px] font-semibold">
                    {COMPANY_BY_ID[i.refId!].name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Roles", (id: string) => COMPANY_BY_ID[id].roles.map((r) => ROLE_LABELS[r]).join(", ")],
                ["Categories", (id: string) => COMPANY_BY_ID[id].categories.map((c) => CATEGORY_LABELS[c]).join(", ")],
                ["Technologies", (id: string) => COMPANY_BY_ID[id].technologies.map((t) => TECH_LABELS[t]).join(", ") || "—"],
                ["Capabilities", (id: string) => COMPANY_BY_ID[id].capabilities.join(", ") || "—"],
                ["HQ", (id: string) => COMPANY_BY_ID[id].hqCountry],
                ["News (14 days)", (id: string) => String(signals.filter((s) => s.companyId === id).length)],
              ].map(([label, fn]) => (
                <tr key={label as string} className="border-t border-line align-top">
                  <th className="w-36 py-2 pr-3 font-medium text-muted">{label as string}</th>
                  {companyItems.map((i) => (
                    <td key={i.id} className="py-2 pr-3">
                      {(fn as (id: string) => string)(i.refId!)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {productItems.length >= 2 && (
        <section className="card mt-5 relative overflow-x-auto p-4">
          <h2 className="mb-2 text-lg font-semibold">Product comparison</h2>
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr>
                <th />
                {productItems.map((i) => (
                  <th key={i.id} className="pb-2 pr-3 text-[15px] font-semibold">
                    {PRODUCT_BY_ID[i.refId!].name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Category", (id: string) => CATEGORY_LABELS[PRODUCT_BY_ID[id].category]],
                ["Stage", (id: string) => PRODUCT_STAGE_LABELS[PRODUCT_BY_ID[id].stage]],
                ["Price", (id: string) => (PRODUCT_BY_ID[id].price ? `USD ${PRODUCT_BY_ID[id].price!.amount}` : "Not tracked")],
                ["Technologies", (id: string) => PRODUCT_BY_ID[id].technologies.map((t) => TECH_LABELS[t]).join(", ")],
              ].map(([label, fn]) => (
                <tr key={label as string} className="border-t border-line">
                  <th className="w-36 py-2 pr-3 font-medium text-muted">{label as string}</th>
                  {productItems.map((i) => (
                    <td key={i.id} className="py-2 pr-3">
                      {(fn as (id: string) => string)(i.refId!)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <AddItem open={adding} onClose={() => setAdding(false)} board={board} onAdd={add} />
      <Modal
        open={newBoard}
        onClose={() => setNewBoard(false)}
        title="New board"
        footer={
          <Button
            variant="primary"
            disabled={!boardName.trim()}
            onClick={() => {
              addBoard(boardName.trim());
              setBoard(boardName.trim());
              setBoardName("");
              setNewBoard(false);
            }}
          >
            Create board
          </Button>
        }
      >
        <Field label="Board name">
          <input autoFocus className={inputCls} value={boardName} onChange={(e) => setBoardName(e.target.value)} />
        </Field>
      </Modal>
      <Modal
        open={!!brief}
        onClose={() => setBrief(null)}
        title="Opportunity brief (editable)"
        footer={
          brief && (
            <>
              <Button onClick={() => download(`${briefTitle.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.md`, brief.body)}>Download .md</Button>
              <Button
                variant="primary"
                onClick={() => {
                  saveReport({ title: briefTitle, body: brief.body, citations: brief.citations });
                  setBrief(null);
                }}
              >
                Save to Reports
              </Button>
            </>
          )
        }
      >
        {brief && (
          <div className="space-y-3">
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Manual template — no AI provider is configured. Evidence lines are pulled from the linked records; everything in [brackets] is for you to complete.</p>
            <Field label="Title">
              <input className={inputCls} value={briefTitle} onChange={(e) => setBriefTitle(e.target.value)} />
            </Field>
            <Field label="Brief">
              <textarea rows={16} className={`${inputCls} font-mono text-sm`} value={brief.body} onChange={(e) => setBrief({ ...brief, body: e.target.value })} />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  );
}

function AddItem({ open, onClose, board, onAdd }: { open: boolean; onClose: () => void; board: string; onAdd: (i: Omit<WhiteboardItem, "id" | "createdAt">) => void }) {
  const [kind, setKind] = useState<WhiteboardKind>("note");
  const [refId, setRefId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const signals = useSignals();
  const options = useMemo(
    () =>
      kind === "company"
        ? COMPANIES.map((c) => [c.id, c.name])
        : kind === "product"
          ? PRODUCTS.map((p) => [p.id, p.name])
          : kind === "signal"
            ? signals.map((s) => [s.id, s.title])
            : [],
    [kind, signals],
  );
  const reset = () => {
    setTitle("");
    setBody("");
    setRefId("");
  };
  const valid = kind === "note" ? !!title.trim() : !!refId;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Add to “${board}”`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!valid}
            onClick={() => {
              const label = options.find((o) => o[0] === refId)?.[1];
              onAdd({ board, kind, refId: kind === "note" ? undefined : refId, title: kind === "note" ? title.trim() : label ?? "", body });
              reset();
              onClose();
            }}
          >
            Add
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Type">
          <select className={inputCls} value={kind} onChange={(e) => { setKind(e.target.value as WhiteboardKind); setRefId(""); }}>
            <option value="note">Note</option>
            <option value="company">Company</option>
            <option value="product">Product</option>
            <option value="signal">Signal</option>
          </select>
        </Field>
        {kind === "note" ? (
          <Field label="Title">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        ) : (
          <Field label={`Choose ${kind}`}>
            <select className={inputCls} value={refId} onChange={(e) => setRefId(e.target.value)}>
              <option value="">Select…</option>
              {options.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Notes">
          <textarea rows={3} className={inputCls} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
