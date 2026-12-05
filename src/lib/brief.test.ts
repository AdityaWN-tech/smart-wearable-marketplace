import { describe, expect, it } from "vitest";
import { answerFromEvidence, buildBrief, numberBrief } from "./brief";
import { makeSignal } from "./testing";

const pool = [
  makeSignal({ category: "product-lifecycle", title: "Garmin launches new Forerunner watch", confidence: 70 }),
  makeSignal({ category: "money", title: "Dexcom revenue beats estimates", companyId: "dexcom", confidence: 60 }),
  makeSignal({ category: "procurement", title: "Hospital orders 10k Zio patches", companyId: "irhythm", confidence: 55 }),
  makeSignal({ category: "supply", title: "Chip shortage hits wearable makers", companyId: "qualcomm", confidence: 65 }),
  // Excluded items get top confidence so only the verification rule can keep them out.
  makeSignal({ category: "product-lifecycle", title: "Disputed launch rumour", verification: "disputed", confidence: 100 }),
  makeSignal({ category: "supply", title: "Stale supply story", verification: "stale", confidence: 100 }),
];

describe("buildBrief", () => {
  const sections = buildBrief(pool);
  const cited = sections.flatMap((s) => s.lines.flatMap((l) => l.cites));

  it("never cites disputed or stale signals, even when they rank highest", () => {
    expect(cited.length).toBeGreaterThan(0);
    expect(cited.some((s) => s.verification === "disputed" || s.verification === "stale")).toBe(false);
  });

  it("labels confidence from the signal's score", () => {
    for (const l of sections.flatMap((s) => s.lines)) {
      const c = l.cites[0].confidence;
      expect(l.confidence).toBe(c >= 85 ? "High" : c >= 65 ? "Medium" : "Low");
    }
  });

  it("returns nothing for an empty feed", () => {
    expect(buildBrief([])).toEqual([]);
  });
});

describe("numberBrief", () => {
  it("numbers citations 1..n in reading order", () => {
    const { sections, cited } = numberBrief(buildBrief(pool));
    const refs = sections.flatMap((s) => s.lines.flatMap((l) => l.refs.map((r) => r.n)));
    expect(refs).toEqual(refs.map((_, i) => i + 1));
    expect(cited).toHaveLength(refs.length);
  });
});

describe("answerFromEvidence", () => {
  it("declines when the question has only stop words or short words", () => {
    expect(answerFromEvidence("what is the", pool)).toBeNull();
  });

  it("answers from a matching signal and cites it", () => {
    const answer = answerFromEvidence("any news about forerunner?", pool)!;
    expect(answer).not.toBeNull();
    expect(answer[0].cites[0].title).toContain("Forerunner");
  });

  it("returns null when nothing in the evidence matches", () => {
    expect(answerFromEvidence("zzqxv flurbotron", pool)).toBeNull();
  });
});
