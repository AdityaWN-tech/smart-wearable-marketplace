// DEMO DATA — every signal is a FICTIONAL sample event about a fictional
// company, timed relative to DATASET_AS_OF. Source URLs point at reserved
// example.org demo publishers. Nothing here is real news.
import type { ContentKind, Signal, SignalCategory, Technology, Verification, WearableCategory } from "../types";
import { COMPANIES, LOCATIONS, PLACES } from "./companies";
import { PRODUCTS } from "./products";
import { SOURCE_BY_ID } from "./sources";

export const DATASET_AS_OF = "2026-11-20T09:00:00Z";
const AS_OF_MS = Date.parse(DATASET_AS_OF);

interface SeedOpts {
  product?: string;
  place?: keyof typeof PLACES;
  verification?: Verification;
  confidence?: number;
  reason?: string;
  kind?: ContentKind;
  source?: string;
  category?: WearableCategory;
  tech?: Technology[];
}

const DEFAULT_SOURCE: Record<SignalCategory, string> = {
  "product-lifecycle": "demo-newsroom",
  procurement: "demo-procurement",
  manufacturing: "demo-tradepress",
  money: "demo-newsroom",
  technology: "demo-tradepress",
  market: "demo-tradepress",
  corporate: "demo-newsroom",
  supply: "demo-tradepress",
  standards: "demo-regulator",
  talent: "demo-jobs",
};

let counter = 0;
function s(
  hoursAgo: number,
  category: SignalCategory,
  subtype: string,
  companyId: string,
  title: string,
  summary: string,
  o: SeedOpts = {},
): Signal {
  counter += 1;
  const id = `sig-${String(counter).padStart(3, "0")}`;
  const company = COMPANIES.find((c) => c.id === companyId)!;
  const product = o.product ? PRODUCTS.find((p) => p.id === o.product) : undefined;
  const hq = LOCATIONS.find((l) => l.companyId === companyId && l.id.endsWith("-hq"));
  const place = o.place ? PLACES[o.place] : undefined;
  const loc = place ?? hq ?? { country: company.hqCountry, region: company.region, lat: 0, lng: 0 };
  const sourceId = o.source ?? DEFAULT_SOURCE[category];
  const source = SOURCE_BY_ID[sourceId];
  const published = AS_OF_MS - hoursAgo * 3600_000;
  const verification = o.verification ?? (source.tier === "A" ? "confirmed" : source.tier === "B" ? "corroborated" : "unverified");
  return {
    id,
    title,
    summary,
    category,
    subtype,
    wearableCategory: o.category ?? product?.category ?? company.categories[0],
    technologies: o.tech ?? product?.technologies ?? company.technologies.slice(0, 3),
    companyId,
    productId: o.product,
    country: loc.country,
    region: loc.region,
    lat: loc.lat,
    lng: loc.lng,
    sourceId,
    sourceUrl: `${source.url}/items/${id}`,
    publishedAt: new Date(published).toISOString(),
    retrievedAt: new Date(published + 45 * 60_000).toISOString(),
    verification,
    confidence: o.confidence ?? (verification === "confirmed" ? 92 : verification === "corroborated" ? 74 : 48),
    confidenceReason:
      o.reason ??
      (verification === "confirmed"
        ? "Primary-source record (tier A) matched to company by exact name."
        : verification === "corroborated"
          ? "Company newsroom item corroborated by a second demo publisher."
          : "Single tier-C report; company match by name only."),
    kind: o.kind ?? "reported-fact",
    demo: true,
  };
}

export const SIGNALS: Signal[] = [
  s(0.25, "product-lifecycle", "announced", "nordpulse", "Nordpulse announces Ring 4 with added EDA sensor", "Fictional launch: next-generation ring adds electrodermal activity sensing; shipping planned for January.", { product: "nordpulse-ring4" }),
  s(0.5, "money", "funding round", "nordpulse", "Nordpulse closes demo Series C led by Northstar Wearable Ventures", "Sample funding event used to illustrate the money signal type. Amount intentionally omitted in demo.", { verification: "corroborated" }),
  s(1, "supply", "lead-time change", "lumacore", "PPG module lead times extend to 18–20 weeks (demo)", "Demo trade-press report of longer lead times on multi-wavelength optical modules.", { place: "penang", kind: "reported-fact" }),
  s(3, "corporate", "partnership", "kestrel", "Kestrel Optics and Formosa Wearable OEM expand optics partnership", "Fictional agreement to move waveguide bonding to a second line in Taipei.", { place: "taipei" }),
  s(3.2, "standards", "regulatory notice", "carewell", "Demo regulator issues draft guidance on wearable health-data privacy", "Fictional notice requesting comment on consent flows for continuous health data.", { category: "health-monitor", tech: ["health-sensors"] }),
  s(5, "procurement", "RFQ published", "carewell", "CareWell publishes RFQ for 12k remote-monitoring wearables", "Fictional RFQ: SpO2 + ECG wrist devices with clinical validation; bids due in 30 days.", { category: "health-monitor", tech: ["ecg", "spo2"] }),
  s(7, "procurement", "tender opened", "harbourmine", "Harbour Mining opens tender for UWB proximity wearables", "Fictional tender for 3,000 connected-worker devices with proximity alerting.", { category: "industrial", tech: ["uwb", "cellular"] }),
  s(9, "manufacturing", "production expanded", "pearlriver", "Pearl River Precision adds smartwatch assembly line in Bac Ninh", "Demo report of a new final-assembly line; capacity figures unconfirmed.", { place: "bacNinh", verification: "unverified" }),
  s(12, "technology", "battery", "voltcell", "VoltCell samples curved solid-state cell for rings", "Fictional engineering samples shipped to two ring brands.", { tech: ["battery"], category: "smart-ring" }),
  s(16, "market", "demand increase", "meridian-retail", "Meridian Retail expands smart-ring shelf space to 400 stores", "Fictional retail expansion indicating ring demand in North America.", { category: "smart-ring" }),
  s(20, "product-lifecycle", "delayed", "tidal", "Tidal Pulse Buds 2 launch slips to Q1", "Fictional delay attributed to SoC firmware validation.", { product: "tidal-pulse2", verification: "unverified" }),
  s(26, "talent", "hiring surge", "deccan-ems", "Deccan EMS posts 140 wearable-line roles in Chennai", "Demo job-board count of open roles for wearable SMT and test.", { place: "chennai" }),
  s(30, "supply", "component shortage", "brightpane", "Micro-OLED allocation tightens for AR headsets (demo)", "Demo trade report; affects AR glasses brands sourcing micro-OLED.", { category: "smart-glasses", tech: ["optical-modules", "ar"] }),
  s(36, "product-lifecycle", "announced", "sentinel", "Sentinel announces S3 Proximity for heavy industry", "Fictional product with UWB proximity alerting and LTE-M.", { product: "sentinel-s3" }),
  s(40, "corporate", "partnership", "atlas-distribution", "Atlas Distribution adds Nordpulse rings to EU catalogue", "Fictional distribution agreement covering 9 EU markets.", { category: "smart-ring" }),
  s(48, "money", "acquisition", "harbour-capital", "Victoria Harbour Capital acquires stake in Mekong ODM", "Fictional minority investment in a white-label tracker ODM.", { place: "hcmc", verification: "unverified" }),
  s(55, "technology", "chipset", "siliconharbor", "Silicon Harbor tapes out wearable SoC with on-device ML block", "Fictional SoC targeting always-on health inference at sub-1 mW.", { tech: ["ai", "bluetooth", "gps"] }),
  s(60, "market", "new use case", "savanna-health", "Savanna Community Health extends maternal SpO2 pilot", "Fictional pilot extension to two additional counties.", { category: "health-monitor" }),
  s(72, "standards", "certification", "aurelia", "Aurelia One Pro receives demo radio certification", "Fictional certification record ahead of announced launch.", { product: "aurelia-one-pro", source: "demo-regulator" }),
  s(80, "supply", "logistics disruption", "atlas-distribution", "Port congestion delays wearable inbound at Rotterdam (demo)", "Demo logistics signal; 5–7 day delay reported by sample publisher.", { place: "rotterdam", verification: "unverified" }),
  s(96, "procurement", "supplier invited", "meridian-retail", "Meridian invites ODMs to bid on private-label fitness band", "Fictional supplier invitation: 200k units, North America.", { category: "fitness-band" }),
  s(110, "manufacturing", "facility opened", "jadeassembly", "Jade Assembly opens clean-room ring line in Penang", "Fictional facility opening for titanium and ceramic rings.", { place: "penang" }),
  s(130, "talent", "R&D team", "kestrel", "Kestrel Optics hiring 30 waveguide engineers", "Demo job-board signal for AR optics roles in Seattle and Taipei.", { tech: ["optical-modules", "ar"] }),
  s(150, "market", "enterprise deployment", "andes-logistics", "Andes Logistics trials pick-by-vision glasses in 3 DCs", "Fictional enterprise AR pilot.", { category: "smart-glasses" }),
  s(170, "corporate", "joint venture", "loomtex", "LoomTex and Flexion form e-textile electrode JV", "Fictional joint venture for washable printed electrodes.", { tech: ["flexible-electronics", "ecg"] }),
  s(190, "product-lifecycle", "launched", "kaizenfit", "Kaizen Loop ceramic ring goes on sale in Japan", "Fictional retail launch with Shinsei Electronics Mart.", { product: "kaizen-loop" }),
  s(210, "money", "grant", "alpine-institute", "Alpine Wearable Institute wins demo grant for textile ECG validation", "Fictional research grant.", { category: "smart-clothing" }),
  s(240, "standards", "compliance deadline", "vyomtrack", "Demo battery-labelling deadline approaches for tracker makers", "Fictional compliance deadline affecting GPS trackers sold in South Asia.", { category: "gps-tracker", tech: ["battery"] }),
  s(260, "supply", "new capacity", "voltcell", "VoltCell adds micro-cell capacity in Suzhou", "Fictional capacity expansion; may ease ring battery lead times.", { place: "suzhou" }),
  s(300, "technology", "sensor", "lumacore", "Lumacore releases 4-wavelength PPG reference design", "Fictional reference design aimed at improved SpO2 accuracy on darker skin tones.", { tech: ["ppg", "spo2", "optical-modules"] }),
  s(330, "procurement", "contract awarded", "harbourmine", "Harbour Mining shortlists Sentinel for connected-worker pilot", "Fictional shortlist decision (not final award).", { category: "industrial", verification: "corroborated", source: "demo-procurement", confidence: 80, reason: "Shortlist notice on demo procurement portal; award not yet published." }),
  s(360, "market", "regional entry", "hanalink", "Hana Link enters Indonesian market with LTE watch", "Fictional regional entry.", { product: "hana-watch5", place: "singapore" }),
  s(400, "product-lifecycle", "updated", "hanalink", "Hana Band 3 firmware adds sleep staging", "Fictional firmware update.", { product: "hana-band" }),
  s(450, "corporate", "leadership change", "stridewear", "StrideWear appoints new head of hardware", "Fictional leadership change.", { verification: "unverified" }),
  s(500, "talent", "engineering centre", "siliconharbor", "Silicon Harbor opens Bengaluru design centre (demo)", "Fictional engineering centre for firmware and RF.", { place: "bengaluru" }),
  s(560, "market", "demand increase", "gulfsports", "Gulf Sports reports strong fitness-band sell-through (demo)", "Fictional retailer commentary; no figures.", { category: "fitness-band", kind: "inference", reason: "Inferred from retailer commentary; no quantitative data." }),
  s(620, "supply", "supplier change", "stridewear", "StrideWear qualifies second GNSS supplier", "Fictional dual-sourcing decision.", { tech: ["gps"] }),
  s(700, "money", "revenue update", "pearlriver", "Pearl River Precision reports demo revenue growth in wearables segment", "Fictional figure omitted; illustrates revenue-update signals.", { verification: "corroborated" }),
  s(800, "procurement", "bulk order announced", "southern-cross", "Southern Cross places bulk order for lone-worker devices", "Fictional bulk order for ANZ enterprise customers.", { category: "safety-security" }),
  s(900, "manufacturing", "manufacturer selected", "aurelia", "Aurelia selects Pearl River as ODM for entry tier (demo)", "Fictional manufacturer selection.", { verification: "unverified" }),
  s(1000, "technology", "display", "brightpane", "BrightPane unveils 2,000-nit micro-OLED for AR", "Fictional component announcement.", { category: "smart-glasses" }),
  s(1200, "standards", "safety notice", "tidal", "Demo safety notice on earbud charging-case overheating", "Fictional notice for illustration; no real recall implied.", { category: "smart-audio", verification: "disputed", confidence: 35, reason: "Notice contested by the (fictional) company; awaiting regulator confirmation." }),
  s(1400, "market", "healthcare programme", "carewell", "CareWell expands cardiac remote-monitoring programme", "Fictional programme expansion.", { category: "health-monitor" }),
  s(1700, "corporate", "M&A", "northstar-ventures", "Northstar Wearable Ventures raises new demo fund", "Fictional fund announcement.", { verification: "stale", confidence: 40, reason: "Older than 60 days and not re-confirmed." }),
  s(2200, "manufacturing", "production paused", "mekong-odm", "Mekong ODM pauses one tracker line for retooling", "Fictional production pause.", { verification: "stale" }),
  s(3000, "talent", "job cuts", "kaizenfit", "Kaizen Fit trims band division after discontinuation", "Fictional restructuring signal.", { verification: "unverified" }),
  s(4500, "product-lifecycle", "discontinued", "kaizenfit", "Kaizen Band Mini discontinued", "Fictional end-of-life notice.", { product: "kaizen-band" }),
  s(6000, "technology", "material innovation", "paris-lab", "Atelier Capteurs demonstrates sweat-lactate patch", "Fictional research demonstration.", { tech: ["flexible-electronics", "health-sensors"] }),
  s(7000, "market", "retail expansion", "tokyo-mart", "Shinsei Electronics Mart opens wearables floor in Osaka", "Fictional retail expansion.", { place: "osaka" }),
];

export const SIGNAL_BY_ID: Record<string, Signal> = Object.fromEntries(SIGNALS.map((x) => [x.id, x]));

export function hoursBeforeAsOf(iso: string) {
  return (AS_OF_MS - Date.parse(iso)) / 3600_000;
}

export function relativeTime(iso: string) {
  const h = hoursBeforeAsOf(iso);
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m ago`;
  if (h < 24) return `${Math.round(h)}h ago`;
  const d = Math.round(h / 24);
  if (d < 60) return `${d}d ago`;
  return `${Math.round(d / 30)}mo ago`;
}
