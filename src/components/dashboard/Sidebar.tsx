"use client";

import { Check, ChevronDown, Filter, LayoutGrid, Pencil, Plus, RotateCcw, Star, Trash2, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { COUNTRIES_BY_REGION } from "@/lib/data";
import { activeFilterCount, useFiltered } from "@/lib/selectors";
import { BUILT_IN_VIEWS, EMPTY_FILTERS, useStore } from "@/lib/store";
import { CATEGORY_LABELS, PRODUCT_STAGE_LABELS, REGION_LABELS, ROLE_LABELS, TECH_LABELS, TIME_WINDOWS } from "@/lib/taxonomy";
import type { Filters, RegionId } from "@/lib/types";
import { Button, IconButton, Modal, cx, inputCls } from "../ui";

export function SidebarPanels() {
  return (
    <div className="space-y-4">
      <SavedViews />
      <FiltersPanel />
    </div>
  );
}

/** Desktop overview column (xl+). */
export function Sidebar() {
  return (
    <aside className="hidden xl:block" aria-label="Saved views and filters">
      <SidebarPanels />
    </aside>
  );
}

/** Slide-in drawer, available on every page (opened from nav or filter bar). */
export function FiltersDrawer() {
  const open = useStore((s) => s.filtersOpen);
  const setOpen = useStore((s) => s.setFiltersOpen);
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, setOpen]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Saved views and filters">
      <div className="absolute inset-0 bg-ink/25" onClick={() => setOpen(false)} />
      <div className="absolute inset-y-0 left-0 w-[min(340px,92vw)] overflow-y-auto bg-app p-3 shadow-[var(--shadow-pop)]">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-lg font-semibold">Views & filters</p>
          <IconButton label="Close filters" onClick={() => setOpen(false)}>
            <X size={18} />
          </IconButton>
        </div>
        <SidebarPanels />
      </div>
    </div>
  );
}

function SavedViews() {
  const custom = useStore((s) => s.customViews);
  const active = useStore((s) => s.activeViewId);
  const applyView = useStore((s) => s.applyView);
  const createView = useStore((s) => s.createView);
  const renameView = useStore((s) => s.renameView);
  const deleteView = useStore((s) => s.deleteView);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  return (
    <section className="card p-3" aria-labelledby="views-title">
      <h2 id="views-title" className="flex items-center gap-2 px-1 pb-2 text-lg font-semibold">
        <Star size={18} className="text-primary" aria-hidden /> Saved Views
      </h2>
      <ul className="space-y-0.5">
        {[...BUILT_IN_VIEWS, ...custom].map((v) => (
          <li key={v.id} className="group flex items-center gap-1">
            {editing === v.id ? (
              <form
                className="flex flex-1 gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (editName.trim()) renameView(v.id, editName.trim());
                  setEditing(null);
                }}
              >
                <input autoFocus aria-label="View name" value={editName} onChange={(e) => setEditName(e.target.value)} className={cx(inputCls, "py-1")} />
                <IconButton label="Save name" type="submit" className="h-8 w-8">
                  <Check size={15} />
                </IconButton>
              </form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => applyView(v.id)}
                  aria-current={active === v.id ? "true" : undefined}
                  className={cx(
                    "flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-left text-[15px] transition-colors",
                    active === v.id ? "bg-soft font-semibold text-primary-deep" : "text-ink hover:bg-softer",
                  )}
                >
                  <LayoutGrid size={16} className={active === v.id ? "text-primary" : "text-muted"} aria-hidden />
                  {v.name}
                </button>
                {!v.builtIn && (
                  <span className="flex opacity-70 group-hover:opacity-100">
                    <button type="button" aria-label={`Rename ${v.name}`} className="rounded-lg p-1.5 text-muted hover:bg-soft" onClick={() => { setEditing(v.id); setEditName(v.name); }}>
                      <Pencil size={14} />
                    </button>
                    <button type="button" aria-label={`Delete ${v.name}`} className="rounded-lg p-1.5 text-muted hover:bg-rose-50 hover:text-rose-700" onClick={() => deleteView(v.id)}>
                      <Trash2 size={14} />
                    </button>
                  </span>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setCreating(true)} className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[15px] font-medium text-primary hover:bg-soft">
        <Plus size={16} /> Create View
      </button>
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Create view"
        footer={
          <>
            <Button onClick={() => setCreating(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!name.trim()}
              onClick={() => {
                createView(name.trim());
                setName("");
                setCreating(false);
              }}
            >
              Save view
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-muted">Saves the current filters and map layers so you can return to them in one click.</p>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">View name</span>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. EU smart-ring suppliers" className={inputCls} />
        </label>
      </Modal>
    </section>
  );
}

function Collapsible({ title, count, children, defaultOpen }: { title: string; count: number; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="border-t border-line pt-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between py-1.5 text-left text-[15px] font-semibold text-ink">
        <span>
          {title}
          {count > 0 && <span className="ml-2 rounded-full bg-primary px-1.5 py-0.5 text-xs text-white">{count}</span>}
        </span>
        <ChevronDown size={18} className={cx("text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="pb-2">{children}</div>}
    </div>
  );
}

function CheckList<T extends string>({ options, labels, value, onChange }: { options: T[]; labels: Record<T, string>; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <ul className="space-y-0.5">
      {options.map((o) => (
        <li key={o}>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-[15px] hover:bg-softer">
            <input type="checkbox" className="h-4 w-4 accent-[var(--color-primary)]" checked={value.includes(o)} onChange={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])} />
            {labels[o]}
          </label>
        </li>
      ))}
    </ul>
  );
}

function FiltersPanel() {
  const applied = useStore((s) => s.filters);
  const setFilters = useStore((s) => s.setFilters);
  const resetFilters = useStore((s) => s.resetFilters);
  const stages = useStore((s) => s.stages);
  const setOpen = useStore((s) => s.setFiltersOpen);
  const { companies, signals, products } = useFiltered();
  // Draft is keyed to the applied filters: a new applied value (e.g. from a
  // saved view or the globe selects) replaces any stale draft.
  const [draftState, setDraftState] = useState<{ base: Filters; draft: Filters }>({ base: applied, draft: applied });
  const draft = draftState.base === applied ? draftState.draft : applied;
  const setDraft = (f: Filters) => setDraftState({ base: applied, draft: f });
  const patch = (p: Partial<Filters>) => setDraft({ ...draft, ...p });
  const dirty = JSON.stringify(draft) !== JSON.stringify(applied);
  const [showAllCats, setShowAllCats] = useState(false);
  const cats = Object.keys(CATEGORY_LABELS) as (keyof typeof CATEGORY_LABELS)[];
  const countries = draft.region === "global" ? [] : COUNTRIES_BY_REGION[draft.region] ?? [];
  const stageLabels = Object.fromEntries([...stages.map((s) => [s.id, s.name]), ["untracked", "Not in pipeline"]]) as Record<string, string>;

  return (
    <section className="card p-3" aria-labelledby="filters-title">
      <div className="flex items-center justify-between px-1 pb-2">
        <h2 id="filters-title" className="flex items-center gap-2 text-lg font-semibold">
          <Filter size={18} className="text-primary" aria-hidden /> Filters
        </h2>
        {activeFilterCount(applied) > 0 && <span className="rounded-full bg-soft px-2 py-0.5 text-xs font-semibold text-primary-deep">{activeFilterCount(applied)} active</span>}
      </div>
      <div className="space-y-3 px-1">
        <label className="block">
          <span className="mb-1 block text-[15px] font-semibold">Time Window</span>
          <select className={inputCls} value={draft.timeWindow} onChange={(e) => patch({ timeWindow: e.target.value as Filters["timeWindow"] })}>
            {TIME_WINDOWS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[15px] font-semibold">Country / Region</span>
          <select className={inputCls} value={draft.region} onChange={(e) => patch({ region: e.target.value as Filters["region"], country: "all" })}>
            <option value="global">Global</option>
            {(Object.keys(REGION_LABELS) as RegionId[]).map((r) => (
              <option key={r} value={r}>
                {REGION_LABELS[r]}
              </option>
            ))}
          </select>
          {countries.length > 0 && (
            <select aria-label="Country" className={cx(inputCls, "mt-2")} value={draft.country} onChange={(e) => patch({ country: e.target.value })}>
              <option value="all">All countries in region</option>
              {countries.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </label>
        <div>
          <p className="mb-1 text-[15px] font-semibold">Wearable Category</p>
          <CheckList options={showAllCats ? cats : cats.slice(0, 6)} labels={CATEGORY_LABELS} value={draft.categories} onChange={(categories) => patch({ categories })} />
          <button type="button" className="mt-1 flex items-center gap-1 px-1 text-sm font-medium text-primary-deep hover:underline" onClick={() => setShowAllCats((v) => !v)}>
            {showAllCats ? "Show fewer" : <><Plus size={14} /> More ({cats.length - 6})</>}
          </button>
        </div>
        <Collapsible title="Company Role" count={draft.roles.length}>
          <CheckList options={Object.keys(ROLE_LABELS) as (keyof typeof ROLE_LABELS)[]} labels={ROLE_LABELS} value={draft.roles} onChange={(roles) => patch({ roles })} />
        </Collapsible>
        <Collapsible title="Technology" count={draft.technologies.length}>
          <CheckList options={Object.keys(TECH_LABELS) as (keyof typeof TECH_LABELS)[]} labels={TECH_LABELS} value={draft.technologies} onChange={(technologies) => patch({ technologies })} />
        </Collapsible>
        <Collapsible title="Product Stage" count={draft.productStages.length}>
          <CheckList options={Object.keys(PRODUCT_STAGE_LABELS) as (keyof typeof PRODUCT_STAGE_LABELS)[]} labels={PRODUCT_STAGE_LABELS} value={draft.productStages} onChange={(productStages) => patch({ productStages })} />
        </Collapsible>
        <Collapsible title="Business Stage" count={draft.businessStages.length}>
          <CheckList options={Object.keys(stageLabels)} labels={stageLabels} value={draft.businessStages} onChange={(businessStages) => patch({ businessStages })} />
        </Collapsible>
      </div>
      <div className="mt-3 space-y-2 px-1">
        <Button
          variant="primary"
          className="w-full"
          disabled={!dirty}
          onClick={() => {
            setFilters(draft);
            setOpen(false);
          }}
        >
          {dirty ? "Apply Filters" : "Filters applied"}
        </Button>
        <div className="flex gap-2">
          {dirty && (
            <Button size="sm" className="flex-1" onClick={() => setDraft(applied)}>
              Discard changes
            </Button>
          )}
          <Button
            size="sm"
            className="flex-1"
            onClick={() => {
              resetFilters();
              setDraft(EMPTY_FILTERS);
            }}
          >
            <RotateCcw size={14} /> Reset all
          </Button>
        </div>
        <p className="text-center text-xs text-muted" aria-live="polite">
          Showing {companies.length} companies · {products.length} products · {signals.length} signals
        </p>
      </div>
    </section>
  );
}
