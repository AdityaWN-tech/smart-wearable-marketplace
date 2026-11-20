// Data-access layer. Today every accessor returns demo records; a real
// adapter (API / database) can replace these exports without touching UI code.
import type { ForecastPoint, Opportunity, WearableCategory } from "../types";
import { COMPANIES, COUNTRIES_BY_REGION, LOCATIONS } from "./companies";
import { PRODUCTS } from "./products";
import { DATASET_AS_OF, SIGNALS, SIGNAL_BY_ID, relativeTime, hoursBeforeAsOf } from "./signals";
import { SOURCES, SOURCE_BY_ID } from "./sources";

export { COMPANIES, COUNTRIES_BY_REGION, LOCATIONS, PRODUCTS, SIGNALS, SIGNAL_BY_ID, SOURCES, SOURCE_BY_ID, DATASET_AS_OF, relativeTime, hoursBeforeAsOf };

export const COMPANY_BY_ID = Object.fromEntries(COMPANIES.map((c) => [c.id, c]));
export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
export const LOCATION_BY_ID = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));

// DEMO forecast: an illustrative index (not a market size) with ranges.
// No backtest has been performed — the UI states this explicitly.
export const FORECASTS: Partial<Record<WearableCategory, ForecastPoint[]>> = {
  "smart-ring": [
    { period: "Q1 26", low: 100, mid: 100, high: 100, actual: 100 },
    { period: "Q2 26", low: 104, mid: 108, high: 112, actual: 109 },
    { period: "Q3 26", low: 108, mid: 115, high: 121, actual: 117 },
    { period: "Q4 26", low: 112, mid: 122, high: 133 },
    { period: "Q1 27", low: 113, mid: 128, high: 144 },
    { period: "Q2 27", low: 115, mid: 134, high: 156 },
  ],
  smartwatch: [
    { period: "Q1 26", low: 100, mid: 100, high: 100, actual: 100 },
    { period: "Q2 26", low: 98, mid: 101, high: 104, actual: 102 },
    { period: "Q3 26", low: 99, mid: 103, high: 107, actual: 103 },
    { period: "Q4 26", low: 100, mid: 106, high: 112 },
    { period: "Q1 27", low: 99, mid: 106, high: 114 },
    { period: "Q2 27", low: 99, mid: 108, high: 118 },
  ],
  "smart-glasses": [
    { period: "Q1 26", low: 100, mid: 100, high: 100, actual: 100 },
    { period: "Q2 26", low: 103, mid: 111, high: 118, actual: 113 },
    { period: "Q3 26", low: 108, mid: 121, high: 133, actual: 119 },
    { period: "Q4 26", low: 110, mid: 130, high: 152 },
    { period: "Q1 27", low: 111, mid: 139, high: 170 },
    { period: "Q2 27", low: 112, mid: 148, high: 190 },
  ],
};

const d = (h: number) => new Date(Date.parse(DATASET_AS_OF) - h * 3600_000).toISOString();

export const SEED_OPPORTUNITIES: Opportunity[] = [
  { id: "opp-1", name: "CareWell RPM wearable RFQ", companyId: "carewell", owner: "You", stage: "rfq", priority: "high", nextAction: "Submit clinical validation pack", evidence: ["sig-006"], createdAt: d(5), updatedAt: d(4), activity: [{ at: d(5), text: "Created from RFQ signal" }], notes: "" },
  { id: "opp-2", name: "Harbour Mining proximity pilot", companyId: "harbourmine", owner: "Priya", stage: "negotiation", priority: "high", nextAction: "Confirm UWB anchor pricing", evidence: ["sig-007", "sig-031"], createdAt: d(340), updatedAt: d(7), activity: [{ at: d(340), text: "Created" }, { at: d(7), text: "Moved to Negotiation" }], notes: "" },
  { id: "opp-3", name: "Meridian private-label band", companyId: "meridian-retail", owner: "You", stage: "interested", priority: "medium", nextAction: "Send ODM shortlist", evidence: ["sig-021"], createdAt: d(96), updatedAt: d(50), activity: [{ at: d(96), text: "Created" }], notes: "" },
  { id: "opp-4", name: "Lumacore PPG supply agreement", companyId: "lumacore", productId: "aurelia-one-pro", owner: "Marco", stage: "partnership", priority: "high", nextAction: "Lock Q2 allocation", evidence: ["sig-003", "sig-030"], createdAt: d(900), updatedAt: d(1), activity: [{ at: d(900), text: "Created" }, { at: d(1), text: "Lead-time risk flagged" }], notes: "" },
  { id: "opp-5", name: "Nordpulse EU distribution", companyId: "atlas-distribution", owner: "Priya", stage: "contacted", priority: "medium", nextAction: "Schedule intro call", evidence: ["sig-015"], createdAt: d(40), updatedAt: d(30), activity: [{ at: d(40), text: "Created" }], notes: "" },
  { id: "opp-6", name: "Savanna maternal SpO2 bands", companyId: "savanna-health", owner: "You", stage: "qualified", priority: "medium", nextAction: "Confirm offline sync requirement", evidence: ["sig-018"], createdAt: d(60), updatedAt: d(55), activity: [{ at: d(60), text: "Created" }], notes: "" },
  { id: "opp-7", name: "Gulf Sports band range", companyId: "gulfsports", owner: "Marco", stage: "lead", priority: "low", nextAction: "Qualify volumes", evidence: ["sig-036"], createdAt: d(560), updatedAt: d(560), activity: [{ at: d(560), text: "Created" }], notes: "" },
  { id: "opp-8", name: "VoltCell solid-state samples", companyId: "voltcell", owner: "You", stage: "negotiation", priority: "high", nextAction: "Agree sample NDA", evidence: ["sig-009"], createdAt: d(12), updatedAt: d(10), activity: [{ at: d(12), text: "Created" }], notes: "" },
  { id: "opp-9", name: "Jade Assembly ring line", companyId: "jadeassembly", owner: "Priya", stage: "interested", priority: "medium", nextAction: "Plan site audit", evidence: ["sig-022"], createdAt: d(110), updatedAt: d(100), activity: [{ at: d(110), text: "Created" }], notes: "" },
  { id: "opp-10", name: "Southern Cross enterprise channel", companyId: "southern-cross", owner: "Marco", stage: "closed", priority: "low", nextAction: "Quarterly review", evidence: ["sig-039"], createdAt: d(800), updatedAt: d(400), activity: [{ at: d(800), text: "Created" }, { at: d(400), text: "Closed — delivered" }], notes: "" },
];

export const OWNERS = ["You", "Priya", "Marco"];
