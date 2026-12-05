import { COMPANIES, hoursAgo } from "./data";
import { CATEGORY_LABELS, REGION_LABELS, TECH_LABELS } from "./taxonomy";
import type { Company, CompanyRole, Signal } from "./types";

const MAKERS: CompanyRole[] = ["manufacturer", "oem", "odm", "contract-manufacturer"];
const BUYERS: CompanyRole[] = ["retailer", "distributor", "enterprise-buyer", "healthcare-buyer"];

function complementary(a: Company, b: Company): string | null {
  const has = (c: Company, rs: CompanyRole[]) => c.roles.some((r) => rs.includes(r));
  if (has(a, ["brand"]) && has(b, MAKERS)) return "Manufacturer for your products";
  if (has(a, ["brand"]) && has(b, ["component-supplier"])) return "Component supplier";
  if (has(a, ["brand"]) && has(b, BUYERS)) return "Buyer / channel for your products";
  if (has(a, ["brand"]) && has(b, ["investor"])) return "Potential investor";
  if (has(a, MAKERS) && has(b, ["brand"])) return "Brand that may need manufacturing";
  if (has(a, MAKERS) && has(b, ["component-supplier"])) return "Component supplier for your lines";
  if (has(a, ["component-supplier"]) && has(b, [...MAKERS, "brand"])) return "Customer for your components";
  if (has(a, BUYERS) && has(b, ["brand", ...MAKERS])) return "Supplier of products you buy";
  if (has(a, ["investor"]) && has(b, ["brand", "component-supplier", "research-centre"])) return "Investment target";
  if (has(a, ["research-centre"]) && has(b, ["brand", "component-supplier"])) return "Commercialisation partner";
  return null;
}

export interface Match {
  company: Company;
  score: number;
  relation: string;
  reasons: string[];
  caveats: string[];
}

// Transparent heuristic: every point awarded is explained in `reasons`.
export function findMatches(me: Company, signals: Signal[]): Match[] {
  return COMPANIES.filter((c) => c.id !== me.id)
    .map((c): Match | null => {
      const relation = complementary(me, c);
      if (!relation) return null;
      let score = 0;
      const reasons: string[] = [];
      const caveats: string[] = [];
      const cats = c.categories.filter((x) => me.categories.includes(x));
      if (cats.length) {
        score += Math.min(40, cats.length * 20);
        reasons.push(`Shared categories: ${cats.map((x) => CATEGORY_LABELS[x]).join(", ")}`);
      }
      const techs = c.technologies.filter((x) => me.technologies.includes(x));
      if (techs.length) {
        score += Math.min(20, techs.length * 7);
        reasons.push(`Technology overlap: ${techs.map((x) => TECH_LABELS[x]).join(", ")}`);
      }
      const regions = c.distributionRegions.filter((r) => me.distributionRegions.includes(r));
      if (regions.length) {
        score += 15;
        reasons.push(`Operates in shared regions: ${regions.map((r) => REGION_LABELS[r]).join(", ")}`);
      }
      const needs = me.sourcingNeeds ?? [];
      const hay = `${c.description} ${c.capabilities.join(" ")}`.toLowerCase();
      const met = needs.filter((n) => n.toLowerCase().split(/\s+/).some((w) => w.length > 3 && hay.includes(w)));
      if (met.length) {
        score += 15;
        reasons.push(`May address stated need: ${met.join("; ")}`);
      }
      const recent = signals.filter((s) => s.companyId === c.id && ["procurement", "market", "manufacturing", "product-lifecycle"].includes(s.category) && hoursAgo(s.publishedAt) < 24 * 90);
      if (recent.length) {
        score += 10;
        reasons.push(`Recent news: “${recent[0].title}”`);
      }
      if (!c.capabilities.length && !c.sourcingNeeds) caveats.push("Profile has no recorded capabilities or needs — compatibility unconfirmed.");
      if (!c.certifications.length && (c.roles.some((r) => MAKERS.includes(r)))) caveats.push("No certifications recorded.");
      caveats.push("Matched on public product categories only — verify fit before outreach.");
      return { company: c, score: Math.min(100, score), relation, reasons, caveats };
    })
    .filter((m): m is Match => !!m && m.score > 0)
    .sort((a, b) => b.score - a.score);
}
