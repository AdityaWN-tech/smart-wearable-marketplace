import type { Company, Product, Signal } from "./types";

export interface TileData {
  signals: Signal[];
  products: Product[];
  companies: Company[];
  watchlist: string[];
  lastVisit: string;
}

export interface TileDef {
  id: string;
  title: string;
  description: string;
  icon: string; // lucide icon name key in TileIcon map
  color: string;
  kind: "signals" | "brief" | "pricing" | "forecast";
  pick?: (d: TileData) => Signal[];
}

const byCat = (...cats: Signal["category"][]) => (d: TileData) => d.signals.filter((s) => cats.includes(s.category));

export const TILES: TileDef[] = [
  {
    id: "since-last-visit", title: "Since Your Last Visit", icon: "bell", color: "#7A5AF8", kind: "signals",
    description: "New changes on watched brands, products, suppliers, buyers and competitors.",
    pick: (d) => d.signals.filter((s) => s.publishedAt > d.lastVisit && d.watchlist.includes(s.companyId)),
  },
  {
    id: "ai-brief", title: "Wearable Market Brief (Cited)", icon: "sparkles", color: "#168DE2", kind: "brief",
    description: "Key developments with source links, dates and confidence labels. Template brief generated from the demo records — no AI is used.",
  },
  {
    id: "news", title: "Wearable Technology News", icon: "newspaper", color: "#3B6FD8", kind: "signals",
    description: "Headlines matched to companies, products and technologies.",
    pick: (d) => d.signals.filter((s) => s.kind === "reported-fact"),
  },
  {
    id: "launch-watch", title: "Product Launch Watch", icon: "rocket", color: "#168DE2", kind: "signals",
    description: "Announcements, launch dates, specifications and launch stage.",
    pick: byCat("product-lifecycle"),
  },
  {
    id: "demand", title: "Market Demand & Category Signals", icon: "chart", color: "#E5487A", kind: "signals",
    description: "Category and regional demand indicators with source and date.",
    pick: byCat("market"),
  },
  {
    id: "manufacturer", title: "Manufacturer & Factory Watch", icon: "factory", color: "#6C5CE7", kind: "signals",
    description: "Manufacturers, production expansions and manufacturing signals.",
    pick: byCat("manufacturing"),
  },
  {
    id: "procurement", title: "Buyers, Tenders & Procurement", icon: "cart", color: "#16A879", kind: "signals",
    description: "RFQs, tenders, bulk purchase notices and enterprise buying signals.",
    pick: byCat("procurement"),
  },
  {
    id: "funding", title: "Funding & Startup Watch", icon: "sprout", color: "#2E9E5B", kind: "signals",
    description: "Funding, grants, acquisitions, partnerships and startups.",
    pick: (d) => d.signals.filter((s) => s.category === "money" || (s.category === "corporate" && /partner|M&A|joint/i.test(s.subtype))),
  },
  {
    id: "standards", title: "Standards & Compliance Watch", icon: "shield", color: "#C2410C", kind: "signals",
    description: "Product, radio, battery, privacy and health-device regulatory updates.",
    pick: byCat("standards"),
  },
  {
    id: "technology", title: "Technology & Component Watch", icon: "cpu", color: "#0FA3B1", kind: "signals",
    description: "Sensors, chipsets, batteries, displays, optics, audio and connectivity.",
    pick: byCat("technology"),
  },
  {
    id: "supply", title: "Supply Chain & Lead Times", icon: "package", color: "#D9822B", kind: "signals",
    description: "Component availability, supplier changes, lead times and disruptions.",
    pick: byCat("supply"),
  },
  {
    id: "pricing", title: "Pricing & Product Comparison", icon: "scale", color: "#7A5AF8", kind: "pricing",
    description: "Compare features and illustrative list prices from the demo catalogue.",
  },
  {
    id: "competitor", title: "Competitor & Company Intelligence", icon: "users", color: "#9B4DCA", kind: "signals",
    description: "Competitor launches, partnerships, hiring, product changes and market entry.",
    pick: (d) => d.signals.filter((s) => d.companies.find((c) => c.id === s.companyId)?.roles.includes("brand") && ["corporate", "product-lifecycle", "talent", "market"].includes(s.category)),
  },
  {
    id: "forecast", title: "Trends & Forecasts", icon: "trend", color: "#145A9C", kind: "forecast",
    description: "Illustrative index ranges by category with horizon and stated limitations.",
  },
  {
    id: "hiring", title: "Hiring & Capability Signals", icon: "briefcase", color: "#7A5AF8", kind: "signals",
    description: "Job and capability signals for brands, factories and suppliers.",
    pick: byCat("talent"),
  },
];
