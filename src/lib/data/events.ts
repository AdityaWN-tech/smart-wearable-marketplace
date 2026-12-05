// Real industry events and compliance dates relevant to wearables, each with
// its source. Dates were checked against the organisers' published listings on
// 5 Dec 2026; organisers can change them, so the source link is the authority.

export type CalendarEventType = "trade-show" | "standard" | "regulation" | "launch-window" | "procurement";

export interface CalendarEvent {
  id: string;
  type: CalendarEventType;
  title: string;
  start: string; // ISO date
  end: string; // ISO date
  location: string;
  note: string;
  url: string; // organiser or official source
  checkedAt: string; // when the date was last verified
}

export const EVENT_TYPE_META: Record<CalendarEventType, { label: string; color: string }> = {
  "trade-show": { label: "Trade show", color: "#168DE2" },
  standard: { label: "Standard", color: "#7A5AF8" },
  regulation: { label: "Regulation", color: "#D9822B" },
  "launch-window": { label: "Launch window", color: "#16A879" },
  procurement: { label: "Procurement", color: "#0E7490" },
};

const E = (id: string, type: CalendarEventType, title: string, start: string, end: string, location: string, note: string, url: string): CalendarEvent => ({
  id, type, title, start, end, location, note, url, checkedAt: "2026-12-05",
});

export const CALENDAR_EVENTS: CalendarEvent[] = [
  E("ces-2027", "trade-show", "CES 2027", "2027-01-06", "2027-01-09", "Las Vegas, US", "Largest consumer-electronics show; big wearables, health-tech and smart-glasses presence.", "https://www.ces.tech/"),
  E("eu-batteries-art11", "regulation", "EU Batteries Regulation: portable batteries must be user-removable (Article 11)", "2027-02-18", "2027-02-18", "European Union", "Products placed on the EU market must let users remove and replace portable batteries. Some devices, including certain smartwatches and medical devices, are exempt under Delegated Regulation (EU) 2026/1770; check the exact scope.", "https://eur-lex.europa.eu/eli/C/2025/214/oj/eng"),
  E("mwc-2027", "trade-show", "MWC Barcelona 2027", "2027-03-01", "2027-03-04", "Barcelona, ES", "Mobile and connected-device show; chipsets, connectivity and wearables.", "https://www.mwcbarcelona.com/"),
  E("attd-2027", "trade-show", "ATTD 2027 (diabetes technology conference)", "2027-03-03", "2027-03-06", "Paris, FR", "Main conference for CGMs, insulin pumps and automated insulin delivery.", "https://attd.kenes.com/"),
  E("computex-2027", "trade-show", "COMPUTEX 2027", "2027-06-01", "2027-06-04", "Taipei, TW", "Asia's main computing and components show; supply-chain and ODM meetings.", "https://www.computextaipei.com.tw/"),
  E("ifa-2027", "trade-show", "IFA Berlin 2027", "2027-09-03", "2027-09-07", "Berlin, DE", "Consumer-electronics show; strong European retail and wearables presence.", "https://www.ifa-berlin.com/"),
];
