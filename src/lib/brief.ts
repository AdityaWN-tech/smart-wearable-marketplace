import { COMPANY_BY_ID, SIGNALS } from "./data";
import type { Signal } from "./types";

export interface BriefLine {
  text: string;
  cites: Signal[];
  confidence: "High" | "Medium" | "Low";
}

const conf = (s: Signal): BriefLine["confidence"] => (s.confidence >= 85 ? "High" : s.confidence >= 65 ? "Medium" : "Low");

// Deterministic, template-based brief built only from loaded signal records.
// It never adds facts beyond what the cited records say.
export function buildBrief(signals: Signal[]) {
  const usable = signals.filter((s) => s.verification !== "disputed" && s.verification !== "stale");
  const pick = (pred: (s: Signal) => boolean, n: number) =>
    usable.filter(pred).sort((a, b) => b.confidence - a.confidence || b.publishedAt.localeCompare(a.publishedAt)).slice(0, n);

  const sections: { heading: string; lines: BriefLine[] }[] = [
    {
      heading: "Key developments",
      lines: pick((s) => ["product-lifecycle", "corporate", "money"].includes(s.category), 3).map((s) => ({
        text: `${COMPANY_BY_ID[s.companyId].name}: ${s.title.replace(/\s*\(demo\)\s*/i, "")}.`,
        cites: [s],
        confidence: conf(s),
      })),
    },
    {
      heading: "Demand & buying signals",
      lines: pick((s) => ["procurement", "market"].includes(s.category), 3).map((s) => ({
        text: `${s.title.replace(/\s*\(demo\)\s*/i, "")} (${s.country}).`,
        cites: [s],
        confidence: conf(s),
      })),
    },
    {
      heading: "Risks to watch",
      lines: pick((s) => ["supply", "standards"].includes(s.category), 3).map((s) => ({
        text: `${s.title.replace(/\s*\(demo\)\s*/i, "")}.`,
        cites: [s],
        confidence: conf(s),
      })),
    },
  ].filter((x) => x.lines.length);
  return sections;
}

export function numberBrief(sections: ReturnType<typeof buildBrief>) {
  let n = 0;
  const cited: string[] = [];
  const numbered = sections.map((sec) => ({
    ...sec,
    lines: sec.lines.map((l) => ({
      ...l,
      refs: l.cites.map((c) => {
        n += 1;
        cited.push(c.id);
        return { n, c };
      }),
    })),
  }));
  return { sections: numbered, cited };
}

// "Ask" — answers only from loaded evidence; declines when nothing matches.
export function answerFromEvidence(question: string, pool: Signal[] = SIGNALS) {
  const words = question
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3 && !["what", "which", "about", "there", "their", "with", "from", "that", "have", "does", "show"].includes(w));
  if (!words.length) return null;
  const scored = pool
    .map((s) => {
      const hay = `${s.title} ${s.summary} ${s.subtype} ${COMPANY_BY_ID[s.companyId].name} ${s.country} ${s.wearableCategory}`.toLowerCase();
      return { s, score: words.filter((w) => hay.includes(w)).length };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.s.publishedAt.localeCompare(a.s.publishedAt))
    .slice(0, 4);
  if (!scored.length) return null;
  return scored.map(({ s }) => ({ text: `${s.title} — ${s.summary}`, cites: [s], confidence: conf(s) }));
}
