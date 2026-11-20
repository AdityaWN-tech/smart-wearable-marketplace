"use client";

import {
  Bell,
  Briefcase,
  Building2,
  CircleHelp,
  ClipboardList,
  FileText,
  Filter,
  Home,
  LineChart,
  PencilRuler,
  Search,
  Settings,
  Target,
  Watch,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { COMPANY_BY_ID, DATASET_AS_OF, SIGNALS, relativeTime } from "@/lib/data";
import { search } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { Button, DemoBadge, Modal, cx } from "../ui";
import { EntityDrawer } from "./EntityDrawer";
import { FiltersDrawer } from "../dashboard/Sidebar";

const NAV = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/market-intelligence", label: "Market Intelligence", icon: LineChart },
  { href: "/products", label: "Products", icon: Watch },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/opportunities", label: "Opportunities", icon: Target },
  { href: "/whiteboard", label: "Whiteboard", icon: PencilRuler },
  { href: "/pipeline", label: "Pipeline", icon: Briefcase },
  { href: "/reports", label: "Reports", icon: FileText },
];

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    void useStore.persist.rehydrate();
  }, []);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <Header />
      <NavTabs />
      <main id="main" className="mx-auto w-full max-w-[1760px] flex-1 px-3 pb-10 pt-4 sm:px-5">
        {children}
      </main>
      <footer className="no-print border-t border-line bg-white/60 px-5 py-4 text-center text-sm text-muted">
        All companies, products, signals and figures in this workspace are <strong>fictional demo data</strong> (snapshot {new Date(DATASET_AS_OF).toUTCString().slice(5, 16)}). No live market facts are shown.{" "}
        <Link className="text-primary-deep underline" href="/market-intelligence?tab=sources">
          Source register
        </Link>
      </footer>
      <EntityDrawer />
      <FiltersDrawer />
      <Toast />
    </div>
  );
}

function Header() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1760px] items-center gap-3 px-3 py-3 sm:px-5">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="Smart Wearable Technology Marketplace — home">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-deep text-white shadow-md">
            <Watch size={24} aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-lg font-bold leading-tight text-ink md:text-xl">Smart Wearable Technology Marketplace</span>
            <span className="hidden truncate text-sm text-muted sm:block">Market Intelligence • Companies • Products • Opportunities</span>
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <GlobalSearch />
          <Notifications />
          <HelpButton />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}

function NavTabs() {
  const pathname = usePathname();
  const opps = useStore((s) => s.opportunities.length);
  const setFiltersOpen = useStore((s) => s.setFiltersOpen);
  return (
    <nav aria-label="Primary" className="no-print border-b border-line bg-softer/80">
      <div className="mx-auto flex max-w-[1760px] items-center gap-1 px-3 sm:px-5">
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          className={cx("mr-1 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-medium text-primary-deep hover:bg-soft", pathname === "/" && "xl:hidden")}
          aria-label="Open saved views and filters"
        >
          <Filter size={18} /> <span className="hidden sm:inline">Filters</span>
        </button>
        <ul className="scrollbar-thin flex min-w-0 flex-1 gap-1 relative overflow-x-auto py-2">
          {NAV.map((n) => {
            const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
            const Icon = n.icon;
            return (
              <li key={n.href} className="shrink-0">
                <Link
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[15px] transition-colors",
                    active ? "bg-soft font-semibold text-primary-deep shadow-[inset_0_0_0_1px_var(--color-line-strong)]" : "text-ink/80 hover:bg-white hover:text-ink",
                  )}
                >
                  <Icon size={18} aria-hidden />
                  {n.label}
                  {n.href === "/pipeline" && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white" aria-label={`${opps} opportunities`}>
                      {opps}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const opps = useStore((s) => s.opportunities);
  const select = useStore((s) => s.select);
  const results = useMemo(() => search(q, opps), [q, opps]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "/" && !(e.target as HTMLElement).closest("input,textarea,select,[contenteditable]")) {
        e.preventDefault();
        setMobileOpen(true);
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  return (
    <div className={cx("relative", mobileOpen ? "fixed inset-x-3 top-3 z-50 md:static" : "")}>
      <button
        type="button"
        className={cx("inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-primary-deep md:hidden", mobileOpen && "hidden")}
        aria-label="Search"
        onClick={() => {
          setMobileOpen(true);
          setTimeout(() => inputRef.current?.focus(), 0);
        }}
      >
        <Search size={18} />
      </button>
      <div className={cx("relative md:block", mobileOpen ? "block" : "hidden")}>
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls="global-search-results"
          aria-label="Search companies, products, buyers, suppliers and signals"
          placeholder="Search companies, products, buyers, suppliers…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() =>
            setTimeout(() => {
              setOpen(false);
              setMobileOpen(false);
            }, 150)
          }
          className="h-10 w-full rounded-xl border border-line bg-white pl-10 pr-10 text-[15px] shadow-sm placeholder:text-muted/80 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 md:w-[300px] lg:w-[380px]"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-xs text-muted lg:block">/</kbd>
        {open && q.trim().length >= 2 && (
          <div id="global-search-results" role="listbox" className="absolute right-0 top-12 z-50 w-full min-w-[300px] overflow-hidden rounded-2xl border border-line bg-white shadow-[var(--shadow-pop)]">
            {results.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted">No matches in the demo dataset.</p>
            ) : (
              <ul className="max-h-[60vh] overflow-y-auto py-1">
                {results.map((r) => (
                  <li key={`${r.type}-${r.id}`}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      className="flex w-full flex-col items-start px-4 py-2 text-left hover:bg-softer focus:bg-softer"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        select({ type: r.type, id: r.id });
                        setOpen(false);
                        setMobileOpen(false);
                        setQ("");
                      }}
                    >
                      <span className="font-medium text-ink">{r.title}</span>
                      <span className="text-xs text-muted">{r.sub}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const watchlist = useStore((s) => s.watchlist);
  const lastVisit = useStore((s) => s.lastVisit);
  const read = useStore((s) => s.readNotifications);
  const markRead = useStore((s) => s.markNotificationsRead);
  const select = useStore((s) => s.select);
  const items = useMemo(
    () => SIGNALS.filter((s) => watchlist.includes(s.companyId) && s.publishedAt > lastVisit).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    [watchlist, lastVisit],
  );
  const unread = items.filter((i) => !read.includes(i.id)).length;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Notifications, ${unread} unread`}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-primary-deep hover:bg-soft"
      >
        <Bell size={19} />
        {unread > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-500 px-1 text-xs font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-24px))] rounded-2xl border border-line bg-white p-2 shadow-[var(--shadow-pop)]">
            <div className="flex items-center justify-between px-2 py-1">
              <p className="font-semibold">Watchlist updates</p>
              <button type="button" className="text-sm text-primary-deep hover:underline" onClick={() => markRead(items.map((i) => i.id))}>
                Mark all read
              </button>
            </div>
            {items.length === 0 && <p className="px-2 py-3 text-sm text-muted">Nothing new on watched companies since your last visit.</p>}
            <ul className="max-h-80 overflow-y-auto">
              {items.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    className={cx("w-full rounded-xl px-2 py-2 text-left hover:bg-softer", !read.includes(i.id) && "bg-soft/60")}
                    onClick={() => {
                      markRead([i.id]);
                      select({ type: "signal", id: i.id });
                      setOpen(false);
                    }}
                  >
                    <span className="block text-sm font-medium">{i.title}</span>
                    <span className="text-xs text-muted">
                      {COMPANY_BY_ID[i.companyId].name} · {relativeTime(i.publishedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="px-2 pt-1 text-xs text-muted">Demo notifications derived from the demo signal set.</p>
          </div>
        </>
      )}
    </div>
  );
}

function HelpButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Help and shortcuts" className="hidden h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-primary-deep hover:bg-soft sm:inline-flex">
        <CircleHelp size={19} />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Help & shortcuts" footer={<Button onClick={() => setOpen(false)}>Close</Button>}>
        <div className="space-y-4 text-[15px]">
          <section>
            <h3 className="font-semibold">Globe</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
              <li>Drag to rotate · scroll or pinch to zoom · right-drag / two-finger drag to pan.</li>
              <li>Focus the globe and use arrow keys to rotate, + / − to zoom, 0 to reset.</li>
              <li>Click a marker to focus it and open details. Clusters zoom in.</li>
            </ul>
          </section>
          <section>
            <h3 className="font-semibold">Keyboard</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
              <li>
                <kbd>/</kbd> focuses search · <kbd>Esc</kbd> closes panels.
              </li>
            </ul>
          </section>
          <section>
            <h3 className="font-semibold">Data</h3>
            <p className="mt-1 text-muted">
              This workspace runs on a fictional demo dataset. Every record is tagged <DemoBadge className="mx-1" /> and links to a demo source in the source register. No real-world market figures are shown.
            </p>
          </section>
        </div>
      </Modal>
    </>
  );
}

function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const resetDemo = useStore((s) => s.resetDemo);
  const markVisited = useStore((s) => s.markVisited);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Account menu"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-cyan text-base font-bold text-white shadow"
      >
        D
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-line bg-white p-2 shadow-[var(--shadow-pop)]">
            <div className="px-3 py-2">
              <p className="font-semibold">Demo user</p>
              <p className="text-sm text-muted">Local workspace (browser storage)</p>
            </div>
            <MenuItem icon={<Settings size={16} />} onClick={() => { setOpen(false); router.push("/settings"); }}>Settings</MenuItem>
            <MenuItem icon={<ClipboardList size={16} />} onClick={() => { markVisited(); setOpen(false); }}>Mark everything as seen</MenuItem>
            <MenuItem icon={<FileText size={16} />} onClick={() => { setOpen(false); router.push("/reports"); }}>My reports</MenuItem>
            <MenuItem
              icon={<Target size={16} />}
              onClick={() => {
                if (confirm("Reset the demo workspace? Your local pipeline, whiteboard, views and reports will be restored to the demo defaults.")) resetDemo();
                setOpen(false);
              }}
            >
              Reset demo workspace
            </MenuItem>
          </div>
        </>
      )}
    </div>
  );
}

function MenuItem({ children, icon, onClick }: { children: ReactNode; icon: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[15px] hover:bg-softer">
      <span className="text-primary-deep">{icon}</span>
      {children}
    </button>
  );
}

function Toast() {
  const toast = useStore((s) => s.toast);
  const notify = useStore((s) => s.notify);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => notify(null), 2800);
    return () => clearTimeout(t);
  }, [toast, notify]);
  if (!toast) return null;
  return (
    <div role="status" aria-live="polite" className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-white shadow-lg">
      {toast}
    </div>
  );
}
