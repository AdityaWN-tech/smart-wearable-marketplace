"use client";

import { ArrowDown, ArrowUp, KanbanSquare, List, Plus, Settings2, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button, Drawer, Empty, Field, Modal, PageHeader, cx, inputCls } from "@/components/ui";
import { COMPANIES, COMPANY_BY_ID, OWNERS } from "@/lib/data";
import { useNow, useSignalById } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { CATEGORY_LABELS, REGION_LABELS } from "@/lib/taxonomy";
import type { Opportunity, PipelineStage, RegionId, WearableCategory } from "@/lib/types";

const PRIORITY_TONE = { high: "bg-rose-50 text-rose-700 border-rose-200", medium: "bg-amber-50 text-amber-800 border-amber-200", low: "bg-slate-50 text-slate-700 border-slate-200" };

export function PipelineView() {
  const params = useSearchParams();
  const opportunities = useStore((s) => s.opportunities);
  const stages = useStore((s) => s.stages);
  const move = useStore((s) => s.moveOpportunity);
  const [view, setView] = useState<"board" | "list">("board");
  const [stageF, setStageF] = useState<string>(() => params.get("stage") ?? "");
  const [ownerF, setOwnerF] = useState("");
  const [catF, setCatF] = useState<WearableCategory | "">("");
  const [regionF, setRegionF] = useState<RegionId | "">("");
  const [days, setDays] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [stageEditor, setStageEditor] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);

  const now = useNow();
  const list = useMemo(
    () =>
      opportunities.filter((o) => {
        const c = COMPANY_BY_ID[o.companyId];
        if (stageF && o.stage !== stageF) return false;
        if (ownerF && o.owner !== ownerF) return false;
        if (catF && !c?.categories.includes(catF)) return false;
        if (regionF && c?.region !== regionF) return false;
        if (days && now - Date.parse(o.updatedAt) > +days * 86400_000) return false;
        return true;
      }),
    [opportunities, stageF, ownerF, catF, regionF, days, now],
  );
  const owners = [...new Set([...OWNERS, ...opportunities.map((o) => o.owner)])];
  const visibleStages = stageF ? stages.filter((s) => s.id === stageF) : stages;
  const anyFilter = stageF || ownerF || catF || regionF || days;

  return (
    <div>
      <PageHeader
        title="Pipeline"
        subtitle="Track partnerships, supply deals and buyer opportunities through configurable stages."
        actions={
          <>
            <span className="text-sm text-muted">Saved in this browser</span>
            <Button onClick={() => setStageEditor(true)}>
              <Settings2 size={16} /> Edit stages
            </Button>
            <Button variant="primary" onClick={() => setCreating(true)}>
              <Plus size={16} /> New opportunity
            </Button>
          </>
        }
      />
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <select aria-label="Stage" value={stageF} onChange={(e) => setStageF(e.target.value)} className="h-10 rounded-xl border border-line bg-white px-3">
          <option value="">All stages</option>
          {stages.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select aria-label="Owner" value={ownerF} onChange={(e) => setOwnerF(e.target.value)} className="h-10 rounded-xl border border-line bg-white px-3">
          <option value="">All owners</option>
          {owners.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select aria-label="Category" value={catF} onChange={(e) => setCatF(e.target.value as WearableCategory)} className="h-10 rounded-xl border border-line bg-white px-3">
          <option value="">All categories</option>
          {(Object.keys(CATEGORY_LABELS) as WearableCategory[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
        <select aria-label="Geography" value={regionF} onChange={(e) => setRegionF(e.target.value as RegionId)} className="h-10 rounded-xl border border-line bg-white px-3">
          <option value="">All regions</option>
          {(Object.keys(REGION_LABELS) as RegionId[]).map((r) => (
            <option key={r} value={r}>
              {REGION_LABELS[r]}
            </option>
          ))}
        </select>
        <select aria-label="Updated" value={days} onChange={(e) => setDays(e.target.value)} className="h-10 rounded-xl border border-line bg-white px-3">
          <option value="">Any update date</option>
          <option value="7">Updated in 7 days</option>
          <option value="30">Updated in 30 days</option>
          <option value="90">Updated in 90 days</option>
        </select>
        {anyFilter && (
          <Button variant="ghost" onClick={() => { setStageF(""); setOwnerF(""); setCatF(""); setRegionF(""); setDays(""); }}>
            Clear
          </Button>
        )}
        <div className="ml-auto flex rounded-xl border border-line p-0.5" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "board"} onClick={() => setView("board")} className={cx("flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm", view === "board" && "bg-soft font-semibold text-primary-deep")}>
            <KanbanSquare size={15} /> Board
          </button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} className={cx("flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm", view === "list" && "bg-soft font-semibold text-primary-deep")}>
            <List size={15} /> List
          </button>
        </div>
      </div>

      {view === "board" ? (
        <div className="scrollbar-thin relative flex gap-3 overflow-x-auto pb-3">
          {visibleStages.map((st) => {
            const items = list.filter((o) => o.stage === st.id);
            return (
              <section
                key={st.id}
                aria-label={`${st.name} — ${items.length} opportunities`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragId) move(dragId, st.id);
                  setDragId(null);
                }}
                className="flex w-72 shrink-0 flex-col rounded-2xl border border-line bg-softer/70"
              >
                <header className="flex items-center justify-between rounded-t-2xl px-3 py-2.5" style={{ borderTop: `4px solid ${st.color}` }}>
                  <h2 className="font-semibold">{st.name}</h2>
                  <span className="rounded-full bg-white px-2 text-sm font-semibold tabular-nums">{items.length}</span>
                </header>
                <ul className="flex min-h-24 flex-col gap-2 p-2">
                  {items.map((o) => (
                    <li key={o.id} draggable onDragStart={() => setDragId(o.id)} className="cursor-grab rounded-xl border border-line bg-white p-3 shadow-sm active:cursor-grabbing">
                      <button type="button" className="text-left font-semibold leading-snug text-ink hover:text-primary-deep" onClick={() => setEditing(o.id)}>
                        {o.name}
                      </button>
                      <p className="text-sm text-muted">{COMPANY_BY_ID[o.companyId]?.name}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className={cx("rounded-full border px-2 py-0.5 font-medium", PRIORITY_TONE[o.priority])}>{o.priority}</span>
                        <span className="text-muted">{o.owner}</span>
                        {o.evidence.length > 0 && <span className="text-muted">· {o.evidence.length} evidence</span>}
                      </div>
                      {o.nextAction && <p className="mt-1.5 text-sm">→ {o.nextAction}</p>}
                      <label className="mt-2 block">
                        <span className="sr-only">Move {o.name} to stage</span>
                        <select value={o.stage} onChange={(e) => move(o.id, e.target.value)} className="w-full rounded-lg border border-line bg-white px-2 py-1 text-sm">
                          {stages.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </li>
                  ))}
                  {items.length === 0 && <li className="px-2 py-4 text-center text-sm text-muted">Drop here</li>}
                </ul>
              </section>
            );
          })}
        </div>
      ) : list.length === 0 ? (
        <Empty title="No opportunities match" />
      ) : (
        <div className="card relative overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[15px]">
            <thead className="bg-softer text-sm text-muted">
              <tr>
                {["Opportunity", "Company", "Stage", "Owner", "Priority", "Next action", "Value", "Updated"].map((h) => (
                  <th key={h} className="px-3 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.id} className="border-t border-line">
                  <td className="px-3 py-2">
                    <button type="button" className="font-medium text-primary-deep hover:underline" onClick={() => setEditing(o.id)}>
                      {o.name}
                    </button>
                  </td>
                  <td className="px-3 py-2">{COMPANY_BY_ID[o.companyId]?.name}</td>
                  <td className="px-3 py-2">{stages.find((s) => s.id === o.stage)?.name}</td>
                  <td className="px-3 py-2">{o.owner}</td>
                  <td className="px-3 py-2">
                    <span className={cx("rounded-full border px-2 py-0.5 text-xs font-medium", PRIORITY_TONE[o.priority])}>{o.priority}</span>
                  </td>
                  <td className="px-3 py-2 text-sm">{o.nextAction || "—"}</td>
                  <td className="px-3 py-2 tabular-nums">{o.value != null ? `$${o.value.toLocaleString()}` : "—"}</td>
                  <td className="px-3 py-2 text-sm text-muted">{o.updatedAt.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <OpportunityEditor id={editing} onClose={() => setEditing(null)} />}
      <NewOpportunity open={creating} onClose={() => setCreating(false)} onCreated={(id) => setEditing(id)} />
      <StageEditor open={stageEditor} onClose={() => setStageEditor(false)} />
    </div>
  );
}

function OpportunityEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const signalById = useSignalById();
  const o = useStore((s) => s.opportunities.find((x) => x.id === id));
  const stages = useStore((s) => s.stages);
  const update = useStore((s) => s.updateOpportunity);
  const move = useStore((s) => s.moveOpportunity);
  const del = useStore((s) => s.deleteOpportunity);
  const select = useStore((s) => s.select);
  const [note, setNote] = useState("");
  if (!o) return null;
  const set = (patch: Partial<Opportunity>, act?: string) => update(o.id, patch, act);
  return (
    <Drawer
      open
      onClose={onClose}
      title="Edit opportunity"
      footer={
        <div className="flex justify-between">
          <Button
            variant="danger"
            onClick={() => {
              if (confirm(`Delete “${o.name}”?`)) {
                del(o.id);
                onClose();
              }
            }}
          >
            <Trash2 size={15} /> Delete
          </Button>
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Field label="Opportunity name">
          <input className={inputCls} value={o.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <p className="text-sm">
          Company:{" "}
          <button type="button" className="font-medium text-primary-deep hover:underline" onClick={() => select({ type: "company", id: o.companyId })}>
            {COMPANY_BY_ID[o.companyId]?.name}
          </button>
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Stage">
            <select className={inputCls} value={o.stage} onChange={(e) => move(o.id, e.target.value)}>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Priority">
            <select className={inputCls} value={o.priority} onChange={(e) => set({ priority: e.target.value as Opportunity["priority"] }, `Priority set to ${e.target.value}`)}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </Field>
          <Field label="Owner">
            <input className={inputCls} value={o.owner} onChange={(e) => set({ owner: e.target.value })} />
          </Field>
          <Field label="Estimated value (USD, optional)">
            <input
              className={inputCls}
              inputMode="numeric"
              value={o.value ?? ""}
              placeholder="Leave blank if unknown"
              onChange={(e) => {
                const v = e.target.value.replace(/[^0-9]/g, "");
                set({ value: v ? +v : undefined });
              }}
            />
          </Field>
        </div>
        <Field label="Next action">
          <input className={inputCls} value={o.nextAction} onChange={(e) => set({ nextAction: e.target.value })} />
        </Field>
        <Field label="Notes">
          <textarea rows={4} className={inputCls} value={o.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
        <div>
          <p className="mb-1 text-sm font-medium">Evidence</p>
          {o.evidence.length === 0 && <p className="text-sm text-muted">No linked signals. Use “Add to pipeline” from a signal to attach one.</p>}
          <ul className="space-y-1">
            {o.evidence.map((e) =>
              signalById[e] ? (
                <li key={e}>
                  <button type="button" className="text-left text-[15px] text-primary-deep hover:underline" onClick={() => select({ type: "signal", id: e })}>
                    {signalById[e].title}
                  </button>
                </li>
              ) : null,
            )}
          </ul>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">Activity</p>
          <form
            className="mb-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (note.trim()) set({}, note.trim());
              setNote("");
            }}
          >
            <input aria-label="Log activity" className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Log a call, email or meeting" />
            <Button type="submit" disabled={!note.trim()}>
              Log
            </Button>
          </form>
          <ol className="space-y-1 border-l-2 border-line pl-3">
            {[...o.activity].reverse().map((a, i) => (
              <li key={i} className="text-sm">
                <span className="text-muted">{a.at.slice(0, 16).replace("T", " ")}</span> — {a.text}
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-muted">
            Created {o.createdAt.slice(0, 10)} · Updated {o.updatedAt.slice(0, 10)}
          </p>
        </div>
      </div>
    </Drawer>
  );
}

function NewOpportunity({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const add = useStore((s) => s.addOpportunity);
  const [name, setName] = useState("");
  const [companyId, setCompanyId] = useState(COMPANIES[0].id);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New opportunity"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!name.trim()}
            onClick={() => {
              const id = add({ name: name.trim(), companyId });
              setName("");
              onClose();
              onCreated(id);
            }}
          >
            Create
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Name">
          <input autoFocus className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. EU ring distribution" />
        </Field>
        <Field label="Company">
          <select className={inputCls} value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
            {COMPANIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </Modal>
  );
}

function StageEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const stages = useStore((s) => s.stages);
  const setStages = useStore((s) => s.setStages);
  const [draft, setDraft] = useState<PipelineStage[] | null>(null);
  const cur = draft ?? stages;
  const update = (i: number, patch: Partial<PipelineStage>) => setDraft(cur.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const swap = (i: number, j: number) => {
    if (j < 0 || j >= cur.length) return;
    const n = [...cur];
    [n[i], n[j]] = [n[j], n[i]];
    setDraft(n);
  };
  const close = () => {
    setDraft(null);
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      title="Edit pipeline stages"
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!cur.length || cur.some((s) => !s.name.trim())}
            onClick={() => {
              setStages(cur);
              close();
            }}
          >
            Save stages
          </Button>
        </>
      }
    >
      <p className="mb-3 text-sm text-muted">Rename, recolour, reorder, add or remove stages. Opportunities in a removed stage move to the first stage.</p>
      <ul className="space-y-2">
        {cur.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2">
            <input type="color" aria-label={`Colour for ${s.name}`} value={s.color} onChange={(e) => update(i, { color: e.target.value })} className="h-9 w-10 rounded-lg border border-line" />
            <input aria-label={`Stage ${i + 1} name`} className={inputCls} value={s.name} onChange={(e) => update(i, { name: e.target.value })} />
            <button type="button" aria-label="Move up" onClick={() => swap(i, i - 1)} className="rounded-lg p-1.5 hover:bg-soft">
              <ArrowUp size={15} />
            </button>
            <button type="button" aria-label="Move down" onClick={() => swap(i, i + 1)} className="rounded-lg p-1.5 hover:bg-soft">
              <ArrowDown size={15} />
            </button>
            <button type="button" aria-label={`Remove ${s.name}`} onClick={() => setDraft(cur.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-50">
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
      <Button size="sm" className="mt-3" onClick={() => setDraft([...cur, { id: `stage-${Date.now().toString(36)}`, name: "New stage", color: "#168DE2" }])}>
        <Plus size={14} /> Add stage
      </Button>
    </Modal>
  );
}
