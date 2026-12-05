// Core domain model for the Smart Wearable Technology Marketplace.
// Reference records (companies, products, events) live in src/lib/data; news
// signals are fetched live from Finnhub (src/lib/market/news.ts).

export type WearableCategory =
  | "smartwatch"
  | "fitness-band"
  | "smart-ring"
  | "smart-glasses"
  | "smart-clothing"
  | "health-monitor"
  | "smart-audio"
  | "industrial"
  | "gps-tracker"
  | "safety-security";

export type CompanyRole =
  | "brand"
  | "manufacturer"
  | "contract-manufacturer"
  | "oem"
  | "odm"
  | "component-supplier"
  | "distributor"
  | "retailer"
  | "enterprise-buyer"
  | "healthcare-buyer"
  | "investor"
  | "research-centre";

export type Technology =
  | "health-sensors"
  | "ecg"
  | "ppg"
  | "spo2"
  | "gps"
  | "nfc"
  | "bluetooth"
  | "uwb"
  | "cellular"
  | "ar"
  | "ai"
  | "flexible-electronics"
  | "battery"
  | "optical-modules"
  | "connectivity";

export type ProductStage =
  | "concept"
  | "prototype"
  | "announced"
  | "launched"
  | "shipping"
  | "updated"
  | "recalled-delayed"
  | "discontinued";

export type MapLayer =
  | "brands"
  | "manufacturers"
  | "suppliers"
  | "rnd"
  | "buyers"
  | "facilities"
  | "hotspots"
  | "logistics"
  | "risk";

export type RegionId =
  | "north-america"
  | "latin-america"
  | "europe"
  | "middle-east-africa"
  | "south-asia"
  | "east-asia"
  | "southeast-asia"
  | "oceania";

export type Verification = "unverified" | "corroborated" | "confirmed" | "disputed" | "stale";
export type ContentKind = "reported-fact" | "inference" | "ai-interpretation";

export type SignalCategory =
  | "product-lifecycle"
  | "procurement"
  | "manufacturing"
  | "money"
  | "technology"
  | "market"
  | "corporate"
  | "supply"
  | "standards"
  | "talent";

export interface CompanyLocation {
  id: string;
  companyId: string;
  layer: MapLayer;
  label: string; // e.g. "Headquarters", "Assembly plant"
  city: string;
  country: string; // ISO-ish display name
  region: RegionId;
  lat: number;
  lng: number;
}

export interface Company {
  id: string;
  name: string;
  roles: CompanyRole[];
  categories: WearableCategory[];
  technologies: Technology[];
  description: string;
  website: string;
  ticker?: string; // stock symbol, used to fetch live news and profile
  hqCountry: string;
  region: RegionId;
  capabilities: string[];
  distributionRegions: RegionId[];
  certifications: string[];
  sourcingNeeds?: string[]; // stated requirements (buyers / brands)
  businessStage: string; // pipeline stage id if tracked, else "untracked"
  updatedAt: string;
  demo: boolean;
}

export interface Product {
  id: string;
  name: string;
  brandId: string;
  category: WearableCategory;
  stage: ProductStage;
  releaseDate?: string;
  technologies: Technology[];
  specs: Record<string, string>;
  price?: { amount: number; currency: string; sourceId: string; observedAt: string };
  relationships: { companyId: string; kind: "oem" | "odm" | "contract-manufacturer" | "component-supplier" }[];
  regions: RegionId[];
  useCase: string;
  updatedAt: string;
  demo: boolean;
}

export interface Source {
  id: string;
  name: string;
  url: string;
  type: string;
  coverage: string;
  categories: string;
  fields: string;
  access: "official-api" | "rss" | "permitted-page" | "uploaded-file" | "manual-entry";
  licence: string;
  frequency: string;
  lastRetrieved?: string;
  tier: "A" | "B" | "C";
  notes: string;
  status: "proposed" | "approved" | "active" | "paused" | "rejected";
  demo: boolean;
}

export interface Signal {
  id: string;
  title: string;
  summary: string;
  category: SignalCategory;
  subtype: string;
  wearableCategory: WearableCategory;
  technologies: Technology[];
  companyId: string;
  productId?: string;
  country: string;
  region: RegionId;
  lat: number;
  lng: number;
  sourceId: string;
  publisher?: string; // outlet that published the item (e.g. "Reuters"), when known
  sourceUrl: string;
  publishedAt: string;
  retrievedAt: string;
  verification: Verification;
  confidence: number; // 0-100
  confidenceReason: string;
  kind: ContentKind;
  demo: boolean;
}

export interface PipelineStage {
  id: string;
  name: string;
  color: string;
}

export interface Activity {
  at: string;
  text: string;
}

export interface Opportunity {
  id: string;
  name: string;
  companyId: string;
  productId?: string;
  owner: string;
  stage: string;
  priority: "high" | "medium" | "low";
  nextAction: string;
  evidence: string[]; // signal ids
  value?: number; // only when user-entered
  createdAt: string;
  updatedAt: string;
  activity: Activity[];
  notes: string;
}

export type WhiteboardKind = "company" | "product" | "signal" | "note";

export interface WhiteboardItem {
  id: string;
  board: string;
  kind: WhiteboardKind;
  refId?: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface Report {
  id: string;
  title: string;
  body: string;
  citations: string[]; // signal ids
  // Snapshot of each cited item, so citations survive after the item leaves the live feed.
  sources?: { id: string; title: string; publisher: string; url: string; publishedAt: string; verification: Verification }[];
  createdAt: string;
}

export interface Filters {
  timeWindow: "24h" | "7d" | "30d" | "90d" | "365d" | "all";
  region: RegionId | "global";
  country: string | "all";
  categories: WearableCategory[];
  roles: CompanyRole[];
  technologies: Technology[];
  productStages: ProductStage[];
  businessStages: string[];
}

export interface SavedView {
  id: string;
  name: string;
  builtIn: boolean;
  filters: Filters;
  layers: MapLayer[];
}

export interface ForecastPoint {
  period: string;
  low: number;
  mid: number;
  high: number;
  actual?: number;
}

export type EntityRef =
  | { type: "company"; id: string }
  | { type: "product"; id: string }
  | { type: "signal"; id: string }
  | { type: "location"; id: string }
  | { type: "opportunity"; id: string };
