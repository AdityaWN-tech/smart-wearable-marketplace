import type { Source } from "../types";

// Source register: what the site reads today (active) and public sources that
// could be added later (proposed, not connected).
export const SOURCES: Source[] = [
  {
    id: "finnhub-news", name: "Finnhub — company news", url: "https://finnhub.io/docs/api/company-news", type: "Official API (news aggregator)",
    coverage: "News on the 16 listed wearable companies, last 14 days", categories: "All", fields: "Headline, summary, outlet, URL, time", access: "official-api",
    licence: "Finnhub terms of use; links go to the original publisher", frequency: "About every 10 minutes",
    tier: "B", notes: "Live. Relevance, category and confidence are assigned automatically from the headline and outlet.", status: "active", demo: false,
  },
  {
    id: "finnhub-quotes", name: "Finnhub — stock quotes", url: "https://finnhub.io/docs/api/quote", type: "Official API",
    coverage: "16 listed wearable companies", categories: "Market data", fields: "Price, change, day range", access: "official-api",
    licence: "Finnhub terms of use; may be delayed, not investment advice", frequency: "About every minute",
    tier: "A", notes: "Live.", status: "active", demo: false,
  },
  {
    id: "company-sites", name: "Company websites and investor pages", url: "https://www.apple.com", type: "Company publications",
    coverage: "Companies and product lines on this site", categories: "Companies, products", fields: "HQ city, product lines, supplier announcements", access: "manual-entry",
    licence: "Public information; facts recorded, no content copied", frequency: "Reviewed manually (last 5 Dec 2026)",
    tier: "A", notes: "Model numbers, prices and release dates are not tracked.", status: "active", demo: false,
  },
  {
    id: "event-organisers", name: "Event organisers and EUR-Lex", url: "https://eur-lex.europa.eu/", type: "Official listings",
    coverage: "Trade shows and compliance dates in the calendar", categories: "Events, regulation", fields: "Dates, location", access: "manual-entry",
    licence: "Public information", frequency: "Checked manually (last 5 Dec 2026)",
    tier: "A", notes: "Each calendar entry links to its own source.", status: "active", demo: false,
  },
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
