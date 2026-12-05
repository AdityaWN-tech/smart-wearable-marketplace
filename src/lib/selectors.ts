"use client";

import { useMemo, useSyncExternalStore } from "react";
import { COMPANIES, COMPANY_BY_ID, LOCATIONS, PRODUCTS, PRODUCT_BY_ID } from "./data";
import { useStore } from "./store";
import { LAYER_BY_ID, TIME_WINDOWS } from "./taxonomy";
import type { Company, CompanyLocation, Filters, MapLayer, Opportunity, Product, Signal } from "./types";

// Current time for rendering, ticking once a minute. Prerender and hydration see 0
// (no clock on the server), then the client switches to the real time.
let nowCache = 0;
function subscribeNow(cb: () => void) {
  const t = setInterval(() => ((nowCache = Date.now()), cb()), 60_000);
  return () => clearInterval(t);
}
export const useNow = () => useSyncExternalStore(subscribeNow, () => (nowCache ||= Date.now()), () => 0);

export interface Marker {
  id: string;
  layer: MapLayer;
  lat: number;
  lng: number;
  name: string;
  subtitle: string;
  color: string;
  companyId?: string;
  locationId?: string;
  signalId?: string;
}

export interface Arc {
  id: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  label: string;
}

const intersects = <T,>(a: T[], b: T[]) => a.some((x) => b.includes(x));

export function companyStageMap(opps: Opportunity[], stageOrder: string[]) {
  const map: Record<string, string> = {};
  for (const o of opps) {
    const cur = map[o.companyId];
    if (!cur || stageOrder.indexOf(o.stage) > stageOrder.indexOf(cur)) map[o.companyId] = o.stage;
  }
  return map;
}

function productsOfCompany(id: string) {
  return PRODUCTS.filter((p) => p.brandId === id || p.relationships.some((r) => r.companyId === id));
}

function inWindow(iso: string, tw: Filters["timeWindow"], now = Date.now()) {
  const days = TIME_WINDOWS.find((t) => t.id === tw)?.days ?? 30;
  return now - Date.parse(iso) <= days * 86400_000;
}

function geoMatch(region: string, country: string, f: Filters) {
  if (f.region !== "global" && region !== f.region) return false;
  if (f.country !== "all" && country !== f.country) return false;
  return true;
}

export function matchCompany(c: Company, f: Filters, stageOf: Record<string, string>) {
  if (f.region !== "global" || f.country !== "all") {
    const locs = LOCATIONS.filter((l) => l.companyId === c.id);
    const places = locs.length ? locs : [{ region: c.region, country: c.hqCountry }];
    if (!places.some((l) => geoMatch(l.region, l.country, f))) return false;
  }
  if (f.categories.length && !intersects(c.categories, f.categories)) return false;
  if (f.roles.length && !intersects(c.roles, f.roles)) return false;
  if (f.technologies.length && !intersects(c.technologies, f.technologies)) return false;
  if (f.productStages.length && !productsOfCompany(c.id).some((p) => f.productStages.includes(p.stage))) return false;
  if (f.businessStages.length && !f.businessStages.includes(stageOf[c.id] ?? "untracked")) return false;
  return true;
}

export function matchProduct(p: Product, f: Filters, companyOk: Set<string>) {
  if (f.categories.length && !f.categories.includes(p.category)) return false;
  if (f.technologies.length && !intersects(p.technologies, f.technologies)) return false;
  if (f.productStages.length && !f.productStages.includes(p.stage)) return false;
  if (f.region !== "global" && !p.regions.includes(f.region)) return false;
  const related = [p.brandId, ...p.relationships.map((r) => r.companyId)];
  if ((f.roles.length || f.businessStages.length || f.country !== "all") && !related.some((id) => companyOk.has(id))) return false;
  return true;
}

export function matchSignal(s: Signal, f: Filters, stageOf: Record<string, string>) {
  if (!inWindow(s.publishedAt, f.timeWindow)) return false;
  if (!geoMatch(s.region, s.country, f)) return false;
  if (f.categories.length && !f.categories.includes(s.wearableCategory)) return false;
  if (f.technologies.length && !intersects(s.technologies, f.technologies)) return false;
  const c = COMPANY_BY_ID[s.companyId];
  if (f.roles.length && !intersects(c.roles, f.roles)) return false;
  if (f.productStages.length) {
    const stages = s.productId ? [PRODUCT_BY_ID[s.productId].stage] : productsOfCompany(c.id).map((p) => p.stage);
    if (!intersects(stages, f.productStages)) return false;
  }
  if (f.businessStages.length && !f.businessStages.includes(stageOf[c.id] ?? "untracked")) return false;
  return true;
}

// Which news items get their own pin (at the company HQ). Other news stays in the panels.
const RISK_WORDS = /\b(recall\w*|shortage|tariff\w*|ban(s|ned)?|lawsuit|sued|delay\w*|warning letter)\b/i;
export function signalLayer(s: Signal): MapLayer | null {
  if (s.category === "supply" || RISK_WORDS.test(s.title)) return "risk";
  if (s.category === "product-lifecycle") return "hotspots";
  return null;
}

export function useFiltered() {
  const filters = useStore((s) => s.filters);
  const layers = useStore((s) => s.layers);
  const opportunities = useStore((s) => s.opportunities);
  const stages = useStore((s) => s.stages);
  const allSignals = useStore((s) => s.signals);

  return useMemo(() => {
    const stageOf = companyStageMap(opportunities, stages.map((x) => x.id));
    const companies = COMPANIES.filter((c) => matchCompany(c, filters, stageOf));
    const companyOk = new Set(companies.map((c) => c.id));
    const products = PRODUCTS.filter((p) => matchProduct(p, filters, companyOk));
    const signals = allSignals.filter((s) => matchSignal(s, filters, stageOf)).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    const opps = opportunities.filter((o) => companyOk.has(o.companyId));

    const locMarkers: Marker[] = LOCATIONS.filter(
      (l: CompanyLocation) => companyOk.has(l.companyId) && geoMatch(l.region, l.country, filters),
    ).map((l) => ({
      id: l.id,
      layer: l.layer,
      lat: l.lat,
      lng: l.lng,
      name: COMPANY_BY_ID[l.companyId].name,
      subtitle: `${l.label} · ${l.city}, ${l.country}`,
      color: LAYER_BY_ID[l.layer].color,
      companyId: l.companyId,
      locationId: l.id,
    }));
    const sigMarkers: Marker[] = signals.flatMap((s): Marker[] => {
      const layer = signalLayer(s);
      if (!layer) return [];
      return [{
        id: `m-${s.id}`,
        layer,
        lat: s.lat,
        lng: s.lng,
        name: s.title,
        subtitle: `${LAYER_BY_ID[layer].label} · ${s.country}`,
        color: LAYER_BY_ID[layer].color,
        companyId: s.companyId,
        signalId: s.id,
      }];
    });
    const allMarkers = [...locMarkers, ...sigMarkers];
    const markers = allMarkers.filter((m) => layers.includes(m.layer));

    const layerCounts = Object.fromEntries(
      (Object.keys(LAYER_BY_ID) as MapLayer[]).map((l) => [l, allMarkers.filter((m) => m.layer === l).length]),
    ) as Record<MapLayer, number>;

    const hqOf = (id: string) => LOCATIONS.find((l) => l.companyId === id && l.id.endsWith("-hq"));
    const arcs: Arc[] = products.flatMap((p) =>
      p.relationships.flatMap((r) => {
        const a = hqOf(r.companyId);
        const b = hqOf(p.brandId);
        if (!a || !b || !companyOk.has(r.companyId) || !companyOk.has(p.brandId)) return [];
        return [{
          id: `${p.id}-${r.companyId}`,
          startLat: a.lat,
          startLng: a.lng,
          endLat: b.lat,
          endLng: b.lng,
          label: `${COMPANY_BY_ID[r.companyId].name} → ${COMPANY_BY_ID[p.brandId].name} (${r.kind}, ${p.name}) · publicly announced`,
        }];
      }),
    );

    return { companies, products, signals, opps, markers, layerCounts, arcs, stageOf };
  }, [filters, layers, opportunities, stages, allSignals]);
}

export function activeFilterCount(f: Filters) {
  return (
    (f.timeWindow !== "30d" ? 1 : 0) +
    (f.region !== "global" ? 1 : 0) +
    (f.country !== "all" ? 1 : 0) +
    f.categories.length +
    f.roles.length +
    f.technologies.length +
    f.productStages.length +
    f.businessStages.length
  );
}

// Local search across companies, products, live signals and opportunities.
export function search(q: string, opps: Opportunity[], signals: Signal[]) {
  const t = q.trim().toLowerCase();
  if (t.length < 2) return [];
  const hit = (...xs: (string | undefined)[]) => xs.some((x) => x?.toLowerCase().includes(t));
  const out: { type: "company" | "product" | "signal" | "opportunity"; id: string; title: string; sub: string }[] = [];
  for (const c of COMPANIES) if (hit(c.name, c.description, c.hqCountry, ...c.roles, ...c.categories)) out.push({ type: "company", id: c.id, title: c.name, sub: `Company · ${c.hqCountry}` });
  for (const p of PRODUCTS) if (hit(p.name, p.category, p.useCase)) out.push({ type: "product", id: p.id, title: p.name, sub: `Product · ${COMPANY_BY_ID[p.brandId].name}` });
  for (const s of signals) if (hit(s.title, s.summary, s.subtype)) out.push({ type: "signal", id: s.id, title: s.title, sub: `Signal · ${s.country}` });
  for (const o of opps) if (hit(o.name, o.nextAction)) out.push({ type: "opportunity", id: o.id, title: o.name, sub: "Opportunity" });
  return out.slice(0, 12);
}

/** Live news signals (loaded by AppShell from /api/signals). */
export const useSignals = () => useStore((s) => s.signals);

/** Signals indexed by id, for resolving citations and evidence lists. */
export function useSignalById(): Record<string, Signal | undefined> {
  const signals = useSignals();
  return useMemo(() => Object.fromEntries(signals.map((s) => [s.id, s])), [signals]);
}
