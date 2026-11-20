"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_STAGES } from "./taxonomy";
import { DATASET_AS_OF, SEED_OPPORTUNITIES } from "./data";
import type {
  EntityRef,
  Filters,
  MapLayer,
  Opportunity,
  PipelineStage,
  Report,
  SavedView,
  WhiteboardItem,
} from "./types";

export const ALL_LAYERS: MapLayer[] = ["brands", "manufacturers", "suppliers", "rnd", "buyers", "facilities", "hotspots", "logistics", "risk"];
export const DEFAULT_LAYERS: MapLayer[] = ["brands", "manufacturers", "suppliers", "rnd", "buyers", "hotspots", "risk"];

export const EMPTY_FILTERS: Filters = {
  timeWindow: "30d",
  region: "global",
  country: "all",
  categories: [],
  roles: [],
  technologies: [],
  productStages: [],
  businessStages: [],
};

export const BUILT_IN_VIEWS: SavedView[] = [
  { id: "my-view", name: "My View (Default)", builtIn: true, filters: EMPTY_FILTERS, layers: DEFAULT_LAYERS },
  { id: "manufacturer", name: "Manufacturer", builtIn: true, filters: { ...EMPTY_FILTERS, roles: ["manufacturer", "oem", "odm", "contract-manufacturer"] }, layers: ["manufacturers", "facilities", "suppliers", "risk"] },
  { id: "supplier", name: "Supplier", builtIn: true, filters: { ...EMPTY_FILTERS, roles: ["component-supplier"] }, layers: ["suppliers", "manufacturers", "facilities", "risk"] },
  { id: "retail", name: "Retailer / Distributor", builtIn: true, filters: { ...EMPTY_FILTERS, roles: ["retailer", "distributor", "brand"] }, layers: ["buyers", "brands", "logistics", "hotspots"] },
  { id: "investor", name: "Investor", builtIn: true, filters: { ...EMPTY_FILTERS, timeWindow: "90d", roles: ["brand", "investor", "research-centre"] }, layers: ["brands", "rnd", "hotspots"] },
  { id: "healthcare", name: "Healthcare Buyer", builtIn: true, filters: { ...EMPTY_FILTERS, categories: ["health-monitor", "smartwatch", "smart-ring"] }, layers: ["brands", "manufacturers", "buyers", "hotspots"] },
  { id: "enterprise", name: "Enterprise Buyer", builtIn: true, filters: { ...EMPTY_FILTERS, categories: ["industrial", "safety-security", "smart-glasses", "gps-tracker"] }, layers: ["brands", "manufacturers", "buyers", "risk"] },
];

const now = () => new Date().toISOString();
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`;

interface PersistedState {
  filters: Filters;
  layers: MapLayer[];
  showArcs: boolean;
  activeViewId: string | null;
  customViews: SavedView[];
  stages: PipelineStage[];
  opportunities: Opportunity[];
  whiteboard: WhiteboardItem[];
  boards: string[];
  reports: Report[];
  watchlist: string[];
  lastVisit: string;
  readNotifications: string[];
  hiddenTiles: string[];
  openPanels: string[]; // overview panels shown in the grid; the rest sit in the Minimised dock
  autoRotate: boolean | null; // null = follow prefers-reduced-motion
}

interface UiState {
  hydrated: boolean;
  selected: EntityRef | null;
  focus: { lat: number; lng: number; altitude?: number; nonce: number } | null;
  filtersOpen: boolean;
  tileOpen: string | null;
  toast: string | null;
}

interface Actions {
  setFilters: (f: Partial<Filters>) => void;
  resetFilters: () => void;
  toggleLayer: (l: MapLayer) => void;
  setLayers: (l: MapLayer[]) => void;
  setShowArcs: (v: boolean) => void;
  applyView: (id: string) => void;
  createView: (name: string) => void;
  renameView: (id: string, name: string) => void;
  deleteView: (id: string) => void;
  select: (e: EntityRef | null) => void;
  focusOn: (lat: number, lng: number, altitude?: number) => void;
  setFiltersOpen: (v: boolean) => void;
  openTile: (id: string | null) => void;
  notify: (msg: string | null) => void;
  // pipeline
  addOpportunity: (o: Partial<Opportunity> & { name: string; companyId: string }) => string;
  updateOpportunity: (id: string, patch: Partial<Opportunity>, activity?: string) => void;
  moveOpportunity: (id: string, stage: string) => void;
  deleteOpportunity: (id: string) => void;
  setStages: (s: PipelineStage[]) => void;
  // whiteboard
  addWhiteboardItem: (i: Omit<WhiteboardItem, "id" | "createdAt">) => void;
  updateWhiteboardItem: (id: string, patch: Partial<WhiteboardItem>) => void;
  removeWhiteboardItem: (id: string) => void;
  addBoard: (name: string) => void;
  saveReport: (r: Omit<Report, "id" | "createdAt">) => string;
  updateReport: (id: string, patch: Partial<Report>) => void;
  deleteReport: (id: string) => void;
  toggleWatch: (companyId: string) => void;
  markVisited: () => void;
  markNotificationsRead: (ids: string[]) => void;
  toggleTileHidden: (id: string) => void;
  togglePanel: (id: string) => void;
  setOpenPanels: (ids: string[]) => void;
  setAutoRotate: (v: boolean | null) => void;
  resetDemo: () => void;
}

const initialPersisted: PersistedState = {
  filters: EMPTY_FILTERS,
  layers: DEFAULT_LAYERS,
  showArcs: true,
  activeViewId: "my-view",
  customViews: [],
  stages: DEFAULT_STAGES,
  opportunities: SEED_OPPORTUNITIES,
  whiteboard: [
    { id: "wb-seed-1", board: "Research", kind: "note", title: "Ring battery risk", body: "Track VoltCell solid-state samples vs Lumacore PPG lead times before committing to Q2 build.", createdAt: DATASET_AS_OF },
    { id: "wb-seed-2", board: "Supplier shortlist", kind: "company", refId: "jadeassembly", title: "Jade Assembly Group", body: "Clean-room ring line (demo).", createdAt: DATASET_AS_OF },
    { id: "wb-seed-3", board: "Supplier shortlist", kind: "company", refId: "pearlriver", title: "Pearl River Precision", body: "ODM — smartwatch reference designs.", createdAt: DATASET_AS_OF },
  ],
  boards: ["Research", "Competitor comparison", "Product-to-buyer fit", "Supplier shortlist", "Account plans"],
  reports: [],
  watchlist: ["nordpulse", "lumacore", "carewell", "kestrel", "voltcell"],
  // Demo: the "last visit" is 48h before the dataset snapshot.
  lastVisit: new Date(Date.parse(DATASET_AS_OF) - 48 * 3600_000).toISOString(),
  readNotifications: [],
  hiddenTiles: [],
  openPanels: ["signals", "since-last-visit", "pipeline"],
  autoRotate: null,
};

export const useStore = create<PersistedState & UiState & Actions>()(
  persist(
    (set, get) => ({
      ...initialPersisted,
      hydrated: false,
      selected: null,
      focus: null,
      filtersOpen: false,
      tileOpen: null,
      toast: null,

      setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f }, activeViewId: null })),
      resetFilters: () => set({ filters: EMPTY_FILTERS, layers: DEFAULT_LAYERS, activeViewId: "my-view" }),
      toggleLayer: (l) => set((s) => ({ layers: s.layers.includes(l) ? s.layers.filter((x) => x !== l) : [...s.layers, l] })),
      setLayers: (layers) => set({ layers }),
      setShowArcs: (showArcs) => set({ showArcs }),
      applyView: (id) => {
        const v = [...BUILT_IN_VIEWS, ...get().customViews].find((x) => x.id === id);
        if (v) set({ filters: v.filters, layers: v.layers, activeViewId: id });
      },
      createView: (name) => {
        const id = uid("view");
        set((s) => ({ customViews: [...s.customViews, { id, name, builtIn: false, filters: s.filters, layers: s.layers }], activeViewId: id, toast: `Saved view “${name}”` }));
      },
      renameView: (id, name) => set((s) => ({ customViews: s.customViews.map((v) => (v.id === id ? { ...v, name } : v)) })),
      deleteView: (id) => set((s) => ({ customViews: s.customViews.filter((v) => v.id !== id), activeViewId: s.activeViewId === id ? null : s.activeViewId })),
      select: (selected) => set({ selected }),
      focusOn: (lat, lng, altitude) => set({ focus: { lat, lng, altitude, nonce: Math.random() } }),
      setFiltersOpen: (filtersOpen) => set({ filtersOpen }),
      openTile: (tileOpen) => set({ tileOpen }),
      notify: (toast) => set({ toast }),

      addOpportunity: (o) => {
        const id = uid("opp");
        const t = now();
        const opp: Opportunity = {
          id,
          stage: get().stages[0]?.id ?? "lead",
          owner: "You",
          priority: "medium",
          nextAction: "",
          evidence: [],
          activity: [{ at: t, text: "Created" }],
          notes: "",
          createdAt: t,
          updatedAt: t,
          ...o,
        };
        set((s) => ({ opportunities: [opp, ...s.opportunities], toast: `Added “${o.name}” to pipeline` }));
        return id;
      },
      updateOpportunity: (id, patch, activity) =>
        set((s) => ({
          opportunities: s.opportunities.map((o) =>
            o.id === id ? { ...o, ...patch, updatedAt: now(), activity: activity ? [...o.activity, { at: now(), text: activity }] : o.activity } : o,
          ),
        })),
      moveOpportunity: (id, stage) => {
        const name = get().stages.find((x) => x.id === stage)?.name ?? stage;
        get().updateOpportunity(id, { stage }, `Moved to ${name}`);
      },
      deleteOpportunity: (id) => set((s) => ({ opportunities: s.opportunities.filter((o) => o.id !== id) })),
      setStages: (stages) =>
        set((s) => {
          const ids = new Set(stages.map((x) => x.id));
          const fallback = stages[0]?.id ?? "lead";
          return { stages, opportunities: s.opportunities.map((o) => (ids.has(o.stage) ? o : { ...o, stage: fallback })) };
        }),

      addWhiteboardItem: (i) => set((s) => ({ whiteboard: [{ ...i, id: uid("wb"), createdAt: now() }, ...s.whiteboard], toast: `Saved to Whiteboard · ${i.board}` })),
      updateWhiteboardItem: (id, patch) => set((s) => ({ whiteboard: s.whiteboard.map((w) => (w.id === id ? { ...w, ...patch } : w)) })),
      removeWhiteboardItem: (id) => set((s) => ({ whiteboard: s.whiteboard.filter((w) => w.id !== id) })),
      addBoard: (name) => set((s) => ({ boards: s.boards.includes(name) ? s.boards : [...s.boards, name] })),
      saveReport: (r) => {
        const id = uid("rep");
        set((s) => ({ reports: [{ ...r, id, createdAt: now() }, ...s.reports], toast: "Brief saved to Reports" }));
        return id;
      },
      updateReport: (id, patch) => set((s) => ({ reports: s.reports.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      deleteReport: (id) => set((s) => ({ reports: s.reports.filter((r) => r.id !== id) })),
      toggleWatch: (companyId) =>
        set((s) => ({ watchlist: s.watchlist.includes(companyId) ? s.watchlist.filter((x) => x !== companyId) : [...s.watchlist, companyId] })),
      markVisited: () => set({ lastVisit: DATASET_AS_OF }),
      markNotificationsRead: (ids) => set((s) => ({ readNotifications: [...new Set([...s.readNotifications, ...ids])] })),
      toggleTileHidden: (id) => set((s) => ({ hiddenTiles: s.hiddenTiles.includes(id) ? s.hiddenTiles.filter((x) => x !== id) : [...s.hiddenTiles, id] })),
      togglePanel: (id) => set((s) => ({ openPanels: s.openPanels.includes(id) ? s.openPanels.filter((x) => x !== id) : [...s.openPanels, id] })),
      setOpenPanels: (openPanels) => set({ openPanels }),
      setAutoRotate: (autoRotate) => set({ autoRotate }),
      resetDemo: () => set({ ...initialPersisted, toast: "Demo workspace reset" }),
    }),
    {
      name: "swm-workspace-v1",
      storage: createJSONStorage(() => (typeof window === "undefined" ? (undefined as unknown as Storage) : window.localStorage)),
      skipHydration: true,
      partialize: (s) => {
        const out: Record<string, unknown> = {};
        for (const k of Object.keys(initialPersisted)) out[k] = s[k as keyof PersistedState];
        return out as unknown as PersistedState;
      },
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

export const allViews = (custom: SavedView[]) => [...BUILT_IN_VIEWS, ...custom];
