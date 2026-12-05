import type {
  CompanyRole,
  ContentKind,
  MapLayer,
  PipelineStage,
  ProductStage,
  RegionId,
  SignalCategory,
  Technology,
  Verification,
  WearableCategory,
} from "./types";

export const CATEGORY_LABELS: Record<WearableCategory, string> = {
  smartwatch: "Smartwatches",
  "fitness-band": "Fitness bands & trackers",
  "smart-ring": "Smart rings",
  "smart-glasses": "Smart glasses / AR",
  "smart-clothing": "Smart clothing & e-textiles",
  "health-monitor": "Health-monitoring wearables",
  "smart-audio": "Smart audio / earbuds",
  industrial: "Industrial & enterprise",
  "gps-tracker": "GPS & location trackers",
  "safety-security": "Safety & security wearables",
};

export const ROLE_LABELS: Record<CompanyRole, string> = {
  brand: "Brand",
  manufacturer: "Manufacturer",
  "contract-manufacturer": "Contract manufacturer",
  oem: "OEM",
  odm: "ODM",
  "component-supplier": "Component supplier",
  distributor: "Distributor",
  retailer: "Retailer",
  "enterprise-buyer": "Enterprise buyer",
  "healthcare-buyer": "Healthcare / fitness buyer",
  investor: "Investor",
  "research-centre": "Research / innovation centre",
};

export const TECH_LABELS: Record<Technology, string> = {
  "health-sensors": "Health sensors",
  ecg: "ECG",
  ppg: "PPG",
  spo2: "SpO2",
  gps: "GPS",
  nfc: "NFC",
  bluetooth: "Bluetooth",
  uwb: "UWB",
  cellular: "Cellular",
  ar: "AR",
  ai: "AI",
  "flexible-electronics": "Flexible electronics",
  battery: "Battery technology",
  "optical-modules": "Optical modules",
  connectivity: "Connectivity",
};

export const PRODUCT_STAGE_LABELS: Record<ProductStage, string> = {
  concept: "Concept",
  prototype: "Prototype",
  announced: "Announced",
  launched: "Launched",
  shipping: "Shipping",
  updated: "Updated",
  "recalled-delayed": "Recalled / Delayed",
  discontinued: "Discontinued",
};

export const REGION_LABELS: Record<RegionId, string> = {
  "north-america": "North America",
  "latin-america": "Latin America",
  europe: "Europe",
  "middle-east-africa": "Middle East & Africa",
  "south-asia": "South Asia",
  "east-asia": "East Asia",
  "southeast-asia": "Southeast Asia",
  oceania: "Oceania",
};

export const REGION_VIEW: Record<RegionId | "global", { lat: number; lng: number; altitude: number }> = {
  global: { lat: 22, lng: 30, altitude: 1.55 },
  "north-america": { lat: 40, lng: -98, altitude: 1.4 },
  "latin-america": { lat: -12, lng: -60, altitude: 1.5 },
  europe: { lat: 50, lng: 10, altitude: 1.1 },
  "middle-east-africa": { lat: 10, lng: 30, altitude: 1.6 },
  "south-asia": { lat: 20, lng: 78, altitude: 1.2 },
  "east-asia": { lat: 32, lng: 120, altitude: 1.2 },
  "southeast-asia": { lat: 5, lng: 110, altitude: 1.2 },
  oceania: { lat: -28, lng: 140, altitude: 1.4 },
};

export interface LayerMeta {
  id: MapLayer;
  label: string;
  color: string;
  glyph: string; // short text glyph so status is not colour-only
  description: string;
}

export const LAYERS: LayerMeta[] = [
  { id: "brands", label: "Wearable brands (HQ)", color: "#168DE2", glyph: "B", description: "Brand headquarters" },
  { id: "manufacturers", label: "Manufacturers (OEM / ODM / CM)", color: "#6C5CE7", glyph: "M", description: "OEM, ODM and contract manufacturers" },
  { id: "suppliers", label: "Component suppliers", color: "#0FA3B1", glyph: "C", description: "Sensors, batteries, chipsets, displays, optics" },
  { id: "rnd", label: "R&D / innovation centres", color: "#E08A00", glyph: "R", description: "Research labs and innovation centres" },
  { id: "buyers", label: "Major buyers / retailers", color: "#16A879", glyph: "$", description: "Retailers, distributors, enterprise & healthcare buyers" },
  { id: "facilities", label: "Production facilities", color: "#145A9C", glyph: "F", description: "Assembly and production plants" },
  { id: "hotspots", label: "Product launches", color: "#E5487A", glyph: "L", description: "Launch news in the time window, pinned at the company HQ" },
  { id: "logistics", label: "Distribution / logistics", color: "#7A8CA3", glyph: "L", description: "Distribution centres (where data exists)" },
  { id: "risk", label: "Risk news (supply, recalls, legal)", color: "#D64545", glyph: "!", description: "Supply, recall, tariff or legal news in the time window, pinned at the company HQ" },
];

export const LAYER_BY_ID = Object.fromEntries(LAYERS.map((l) => [l.id, l])) as Record<MapLayer, LayerMeta>;

export const SIGNAL_CATEGORY_LABELS: Record<SignalCategory, string> = {
  "product-lifecycle": "Product launch",
  procurement: "Procurement",
  manufacturing: "Manufacturing",
  money: "Funding & money",
  technology: "Technology",
  market: "Market & demand",
  corporate: "Partnership & corporate",
  supply: "Supply chain",
  standards: "Standards & regulation",
  talent: "Hiring & capability",
};

export const SIGNAL_CATEGORY_COLORS: Record<SignalCategory, string> = {
  "product-lifecycle": "#168DE2",
  procurement: "#16A879",
  manufacturing: "#6C5CE7",
  money: "#2E9E5B",
  technology: "#0FA3B1",
  market: "#E5487A",
  corporate: "#3B6FD8",
  supply: "#D9822B",
  standards: "#C2410C",
  talent: "#7A5AF8",
};

export const VERIFICATION_META: Record<Verification, { label: string; tone: string; icon: string }> = {
  confirmed: { label: "Confirmed", tone: "text-emerald-700 bg-emerald-50 border-emerald-200", icon: "✓" },
  corroborated: { label: "Corroborated", tone: "text-sky-700 bg-sky-50 border-sky-200", icon: "≈" },
  unverified: { label: "Unverified", tone: "text-amber-800 bg-amber-50 border-amber-200", icon: "?" },
  disputed: { label: "Disputed", tone: "text-rose-700 bg-rose-50 border-rose-200", icon: "✕" },
  stale: { label: "Stale", tone: "text-slate-600 bg-slate-100 border-slate-200", icon: "⧗" },
};

export const KIND_LABELS: Record<ContentKind, string> = {
  "reported-fact": "Reported fact",
  inference: "Inference",
  "ai-interpretation": "AI interpretation",
};

export const DEFAULT_STAGES: PipelineStage[] = [
  { id: "lead", name: "Lead Identified", color: "#168DE2" },
  { id: "qualified", name: "Qualified", color: "#2BA3D9" },
  { id: "contacted", name: "Contacted", color: "#43C5E8" },
  { id: "interested", name: "Interested", color: "#16A879" },
  { id: "rfq", name: "RFQ / Discussion", color: "#5B8DEF" },
  { id: "negotiation", name: "Negotiation", color: "#D9822B" },
  { id: "partnership", name: "Partnership Confirmed", color: "#7A5AF8" },
  { id: "closed", name: "Delivery / Closed", color: "#145A9C" },
];

export const TIME_WINDOWS = [
  { id: "24h", label: "Last 24 hours", days: 1, short: "24h" },
  { id: "7d", label: "Last 7 days", days: 7, short: "7d" },
  { id: "30d", label: "Last 30 days", days: 30, short: "30d" },
  { id: "90d", label: "Last 90 days", days: 90, short: "90d" },
  { id: "365d", label: "Last 12 months", days: 365, short: "1y" },
  { id: "all", label: "All time", days: 100000, short: "All" },
] as const;
