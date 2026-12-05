"use client";

// Overview panel system: open panels render in a grid; every other panel sits
// as a chip in the sticky "Minimised" dock (click to open, minimise to dock).
import { Briefcase, ChevronUp, Info, Maximize2, Minus, PencilRuler, Radio, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";
import { buildBrief } from "@/lib/brief";
import { FORECASTS, relativeTime } from "@/lib/data";
import { useFiltered } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { TILES, type TileDef } from "@/lib/tiles";
import { IconButton, cx } from "../ui";
import { PipelineBody, SignalsBody, WhiteboardBody } from "./PanelBodies";
import { TILE_ICONS, TileBody, useTileItems } from "./Tiles";

interface PanelDef {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  href?: string; // "open full view" target for built-in panels
  tile?: TileDef;
}

const BUILT_IN: PanelDef[] = [
  { id: "signals", title: "Market Signals", description: "Latest signals matching the current filters.", icon: Radio, color: "#168DE2", href: "/market-intelligence" },
  { id: "pipeline", title: "Opportunity Pipeline", description: "Opportunities by stage. Click a stage to open the Pipeline.", icon: Briefcase, color: "#7A5AF8", href: "/pipeline" },
  { id: "whiteboard", title: "Whiteboard", description: "Capture a quick note onto a board.", icon: PencilRuler, color: "#16A879", href: "/whiteboard" },
];

function usePanels() {
  const hidden = useStore((s) => s.hiddenTiles);
  return useMemo<PanelDef[]>(
    () => [
      ...BUILT_IN,
      ...TILES.filter((t) => !hidden.includes(t.id)).map((t) => ({ id: t.id, title: t.title, description: t.description, icon: TILE_ICONS[t.icon], color: t.color, tile: t })),
    ],
    [hidden],
  );
}

/* Short freshness/count badge shown on chips and panel headers. */
function shortAge(iso: string) {
  return relativeTime(iso).replace(" ago", "").replace(/(\d+)([a-z]+)/, "$1 $2");
}

function SignalBadgeFor({ tile }: { tile: TileDef }) {
  const items = useTileItems(tile);
  if (!items.length) return <span className="tabular-nums">0</span>;
  const newest = items.reduce((a, b) => (a.publishedAt > b.publishedAt ? a : b));
  return (
    <span className="tabular-nums" title={`${items.length} signals · newest ${relativeTime(newest.publishedAt)}`}>
      {shortAge(newest.publishedAt)}
    </span>
  );
}

function PanelBadge({ p }: { p: PanelDef }) {
  const { signals, products, opps } = useFiltered();
  const notes = useStore((s) => s.whiteboard.length);
  if (p.id === "signals") return signals.length ? <span className="tabular-nums">{shortAge(signals[0].publishedAt)}</span> : <span>0</span>;
  if (p.id === "pipeline") return <span className="tabular-nums">{opps.length}</span>;
  if (p.id === "whiteboard") return <span className="tabular-nums" title={`${notes} whiteboard items`}>{notes}</span>;
  const t = p.tile!;
  if (t.kind === "signals") return <SignalBadgeFor tile={t} />;
  if (t.kind === "brief") return <span className="tabular-nums">{buildBrief(signals).reduce((n, s) => n + s.lines.length, 0)}</span>;
  if (t.kind === "pricing") return <span className="tabular-nums">{products.filter((x) => x.price).length}</span>;
  return <span className="tabular-nums">{Object.keys(FORECASTS).length}</span>;
}

function PanelBody({ p }: { p: PanelDef }) {
  if (p.id === "signals") return <SignalsBody />;
  if (p.id === "pipeline") return <PipelineBody />;
  if (p.id === "whiteboard") return <WhiteboardBody />;
  return <TileBody t={p.tile!} />;
}

function Panel({ p }: { p: PanelDef }) {
  const togglePanel = useStore((s) => s.togglePanel);
  const openTile = useStore((s) => s.openTile);
  const [info, setInfo] = useState(false);
  const Icon = p.icon;
  const badge = <PanelBadge p={p} />;
  return (
    <section aria-label={p.title} className="card flex min-w-0 flex-col">
      <header className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: p.color }} aria-hidden>
          <Icon size={15} />
        </span>
        <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink" title={p.title}>
          {p.title}
        </h2>
        <span className="rounded-full border border-line px-2 py-px text-[11px] text-muted">{badge}</span>
        <IconButton label={`About ${p.title}`} aria-pressed={info} onClick={() => setInfo((v) => !v)} className="h-8 w-8 border-0 shadow-none">
          <Info size={15} />
        </IconButton>
        <IconButton label={`Minimise ${p.title}`} onClick={() => togglePanel(p.id)} className="h-8 w-8 border-0 shadow-none">
          <Minus size={15} />
        </IconButton>
        {p.href ? (
          <Link href={p.href} aria-label={`Open full view of ${p.title}`} className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-primary-deep hover:bg-soft">
            <Maximize2 size={15} />
          </Link>
        ) : (
          <IconButton label={`Open full view of ${p.title}`} onClick={() => openTile(p.id)} className="h-8 w-8 border-0 shadow-none">
            <Maximize2 size={15} />
          </IconButton>
        )}
      </header>
      {info && <p className="border-b border-line bg-softer px-4 py-2 text-sm text-muted">{p.description}</p>}
      <div className="scrollbar-thin max-h-[440px] overflow-y-auto p-4">
        <PanelBody p={p} />
      </div>
    </section>
  );
}

export function PanelArea() {
  const panels = usePanels();
  const open = useStore((s) => s.openPanels);
  // Keep the order in which panels were opened.
  const shown = open.map((id) => panels.find((p) => p.id === id)).filter((p): p is PanelDef => !!p);
  if (!shown.length) return null;
  return (
    <div className="mt-4 grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Open panels">
      {shown.map((p) => (
        <Panel key={p.id} p={p} />
      ))}
    </div>
  );
}

export function MinimisedDock() {
  const panels = usePanels();
  const open = useStore((s) => s.openPanels);
  const togglePanel = useStore((s) => s.togglePanel);
  const setOpenPanels = useStore((s) => s.setOpenPanels);
  const docked = panels.filter((p) => !open.includes(p.id));
  return (
    <div className="no-print sticky bottom-0 z-30 -mx-3 mt-6 border-t border-line bg-white/95 px-3 py-2 shadow-[0_-6px_20px_rgba(20,90,156,0.06)] backdrop-blur sm:-mx-5 sm:px-5">
      <div className="flex items-start gap-2">
        <span className="shrink-0 py-1.5 text-xs font-medium text-muted">Minimised:</span>
        {/* Wrap onto new rows so no chip is cut off; cap at ~2 rows and scroll vertically beyond that. */}
        <ul className="scrollbar-thin flex max-h-[4.75rem] min-w-0 flex-1 flex-wrap gap-1.5 overflow-y-auto py-0.5" aria-label="Minimised panels">
          {docked.map((p) => (
            <li key={p.id} className="shrink-0">
              <DockChip p={p} onOpen={() => togglePanel(p.id)} />
            </li>
          ))}
          {docked.length === 0 && <li className="text-xs text-muted">All panels are open.</li>}
        </ul>
        <div className="flex shrink-0 gap-1 border-l border-line pl-2 text-xs">
          <button type="button" className="rounded-lg px-2 py-1 font-medium text-primary-deep hover:bg-soft" onClick={() => setOpenPanels(panels.map((p) => p.id))}>
            Open all
          </button>
          <button type="button" className="rounded-lg px-2 py-1 font-medium text-primary-deep hover:bg-soft" onClick={() => setOpenPanels([])}>
            Minimise all
          </button>
        </div>
      </div>
    </div>
  );
}

function DockChip({ p, onOpen }: { p: PanelDef; onOpen: () => void }): ReactNode {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${p.title}`}
      className={cx("flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-[13px] text-ink shadow-sm transition-colors hover:border-primary hover:bg-softer")}
    >
      <ChevronUp size={13} className="text-muted" aria-hidden />
      <span className="h-2 w-2 rounded-full" style={{ background: p.color }} aria-hidden />
      {p.title}
      <span className="rounded-full border border-line px-1.5 text-[11px] text-muted">
        <PanelBadge p={p} />
      </span>
    </button>
  );
}
