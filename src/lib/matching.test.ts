import { describe, expect, it } from "vitest";
import { COMPANIES, COMPANY_BY_ID } from "./data";
import { findMatches } from "./matching";
import { makeSignal } from "./testing";

describe("findMatches", () => {
  const all = COMPANIES.map((c) => ({ me: c, matches: findMatches(c, []) }));

  it("pairs brands with component suppliers", () => {
    const garmin = findMatches(COMPANY_BY_ID.garmin, []);
    expect(garmin.map((m) => m.company.id)).toContain("qualcomm");
    expect(garmin.every((m) => m.company.roles.includes("component-supplier"))).toBe(true);
  });

  it.each(all.filter((x) => x.matches.length).map((x) => [x.me.id, x] as const))("%s: valid, explained, sorted", (_, { me, matches }) => {
    expect(matches.every((m) => m.company.id !== me.id)).toBe(true);
    expect(matches.every((m) => m.score > 0 && m.score <= 100)).toBe(true);
    expect(matches.every((m) => m.reasons.length > 0)).toBe(true); // every point is explained
    expect(matches.every((m) => m.caveats.length > 0)).toBe(true);
    const scores = matches.map((m) => m.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("adds points and a reason for recent news about the partner", () => {
    const base = findMatches(COMPANY_BY_ID.garmin, []).find((m) => m.company.id === "qualcomm")!;
    const withNews = findMatches(COMPANY_BY_ID.garmin, [makeSignal({ companyId: "qualcomm", category: "product-lifecycle", title: "Qualcomm unveils wearable chip" })]).find((m) => m.company.id === "qualcomm")!;
    expect(withNews.score).toBe(Math.min(100, base.score + 10));
    expect(withNews.reasons.some((r) => r.includes("Qualcomm unveils wearable chip"))).toBe(true);
  });
});
