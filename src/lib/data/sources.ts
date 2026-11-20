import type { Source } from "../types";

// Source register. Entries with demo: true are FICTIONAL placeholder publishers
// (reserved example.org domains) that back the demo signals. Entries with
// demo: false are real public sources PROPOSED for future integration; none are
// connected yet, so nothing in the app is retrieved from them.
export const SOURCES: Source[] = [
  {
    id: "demo-newsroom", name: "Demo Company Newsrooms", url: "https://newsroom.example.org", type: "Company newsroom (demo)",
    coverage: "Global", categories: "All", fields: "Headline, date, company, product", access: "manual-entry",
    licence: "Demo content authored for this prototype", frequency: "Static demo snapshot", lastRetrieved: "2026-11-20T09:00:00Z",
    tier: "B", notes: "Fictional sample press releases for fictional companies.", status: "active", demo: true,
  },
  {
    id: "demo-tradepress", name: "Demo Wearables Trade Press", url: "https://tradepress.example.org", type: "News feed (demo)",
    coverage: "Global", categories: "All", fields: "Headline, summary link, date", access: "manual-entry",
    licence: "Demo content authored for this prototype", frequency: "Static demo snapshot", lastRetrieved: "2026-11-20T09:00:00Z",
    tier: "C", notes: "Fictional trade-press items; treat as unverified unless corroborated.", status: "active", demo: true,
  },
  {
    id: "demo-procurement", name: "Demo Procurement Portal", url: "https://tenders.example.org", type: "Procurement portal (demo)",
    coverage: "Global", categories: "Enterprise, healthcare, safety", fields: "Tender id, buyer, deadline, lots", access: "manual-entry",
    licence: "Demo content authored for this prototype", frequency: "Static demo snapshot", lastRetrieved: "2026-11-20T09:00:00Z",
    tier: "A", notes: "Fictional tender notices.", status: "active", demo: true,
  },
  {
    id: "demo-regulator", name: "Demo Regulator Bulletin", url: "https://regulator.example.org", type: "Regulator (demo)",
    coverage: "Global", categories: "Health, radio, battery, privacy", fields: "Notice, effective date", access: "manual-entry",
    licence: "Demo content authored for this prototype", frequency: "Static demo snapshot", lastRetrieved: "2026-11-20T09:00:00Z",
    tier: "A", notes: "Fictional regulatory notices — not real regulations.", status: "active", demo: true,
  },
  {
    id: "demo-jobs", name: "Demo Job Board", url: "https://jobs.example.org", type: "Job board (demo)",
    coverage: "Global", categories: "All", fields: "Role, location, count", access: "manual-entry",
    licence: "Demo content authored for this prototype", frequency: "Static demo snapshot", lastRetrieved: "2026-11-20T09:00:00Z",
    tier: "C", notes: "Fictional hiring signals.", status: "active", demo: true,
  },
  {
    id: "demo-catalogue", name: "Demo Product Catalogue", url: "https://catalogue.example.org", type: "Product catalogue (demo)",
    coverage: "Global", categories: "All", fields: "Product, specs, list price", access: "manual-entry",
    licence: "Demo content authored for this prototype", frequency: "Static demo snapshot", lastRetrieved: "2026-11-20T09:00:00Z",
    tier: "B", notes: "Illustrative list prices for fictional products.", status: "active", demo: true,
  },
  // Real, proposed sources (not connected).
  {
    id: "fcc-ea", name: "FCC Equipment Authorization", url: "https://www.fcc.gov/oet/ea", type: "Regulator database",
    coverage: "United States", categories: "All radio-equipped wearables", fields: "Grantee code, FCC ID, grant date", access: "permitted-page",
    licence: "US government public information — verify terms before storing", frequency: "Daily (proposed)", tier: "A",
    notes: "Early indicator of upcoming launches via new FCC IDs.", status: "proposed", demo: false,
  },
  {
    id: "openfda-510k", name: "openFDA — Device 510(k)", url: "https://open.fda.gov/apis/device/510k/", type: "Official API",
    coverage: "United States", categories: "Health-monitoring wearables", fields: "Applicant, device name, decision date", access: "official-api",
    licence: "openFDA terms of service", frequency: "Weekly (proposed)", tier: "A",
    notes: "Clearances for ECG/SpO2 features.", status: "proposed", demo: false,
  },
  {
    id: "ted", name: "TED — Tenders Electronic Daily", url: "https://ted.europa.eu/", type: "Procurement portal",
    coverage: "European Union", categories: "Healthcare, enterprise, safety", fields: "Notice, buyer, CPV, deadline", access: "official-api",
    licence: "EU open data — reuse permitted with attribution (verify)", frequency: "Daily (proposed)", tier: "A",
    notes: "Public procurement of wearables and monitoring devices.", status: "proposed", demo: false,
  },
  {
    id: "edgar", name: "SEC EDGAR full-text search", url: "https://www.sec.gov/edgar/search/", type: "Public filings",
    coverage: "United States-listed companies", categories: "All", fields: "Filing type, date, company", access: "official-api",
    licence: "Public filings; respect SEC fair-access rate limits", frequency: "Daily (proposed)", tier: "A",
    notes: "Funding, M&A and revenue disclosures.", status: "proposed", demo: false,
  },
  {
    id: "safety-gate", name: "EU Safety Gate alerts", url: "https://ec.europa.eu/safety-gate-alerts/", type: "Regulator",
    coverage: "European Union", categories: "Consumer wearables, batteries", fields: "Alert, product, risk, date", access: "permitted-page",
    licence: "European Commission reuse policy (verify)", frequency: "Weekly (proposed)", tier: "A",
    notes: "Recalls and safety notices.", status: "proposed", demo: false,
  },
];

export const SOURCE_BY_ID: Record<string, Source> = Object.fromEntries(SOURCES.map((s) => [s.id, s]));
