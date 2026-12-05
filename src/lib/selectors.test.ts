import { describe, expect, it } from "vitest";
import { relativeTime } from "./data";
import { activeFilterCount, matchSignal, signalLayer } from "./selectors";
import { EMPTY_FILTERS } from "./store";
import { makeSignal } from "./testing";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

describe("matchSignal", () => {
  it("respects the time window (measured from now)", () => {
    const old = makeSignal({ publishedAt: hoursAgo(24 * 40) });
    expect(matchSignal(old, { ...EMPTY_FILTERS, timeWindow: "30d" }, {})).toBe(false);
    expect(matchSignal(old, { ...EMPTY_FILTERS, timeWindow: "90d" }, {})).toBe(true);
  });

  it("filters by region and country", () => {
    const s = makeSignal({ region: "europe", country: "Netherlands", companyId: "nxp" });
    expect(matchSignal(s, { ...EMPTY_FILTERS, region: "europe" }, {})).toBe(true);
    expect(matchSignal(s, { ...EMPTY_FILTERS, region: "east-asia" }, {})).toBe(false);
    expect(matchSignal(s, { ...EMPTY_FILTERS, region: "europe", country: "Germany" }, {})).toBe(false);
  });

  it("filters by wearable category", () => {
    const s = makeSignal({ wearableCategory: "smart-ring" });
    expect(matchSignal(s, { ...EMPTY_FILTERS, categories: ["smart-ring"] }, {})).toBe(true);
    expect(matchSignal(s, { ...EMPTY_FILTERS, categories: ["smartwatch"] }, {})).toBe(false);
  });
});

describe("signalLayer (which news gets a map pin)", () => {
  it.each([
    [{ category: "supply" as const, title: "Lead times grow" }, "risk"],
    [{ category: "standards" as const, title: "FDA issues recall of pump" }, "risk"],
    [{ category: "product-lifecycle" as const, title: "New watch launched" }, "hotspots"],
    [{ category: "money" as const, title: "Shares rise 3%" }, null],
  ])("%o → %s", (over, layer) => {
    expect(signalLayer(makeSignal(over))).toBe(layer);
  });
});

describe("activeFilterCount", () => {
  it("is 0 for the default filters", () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
  });
});

describe("relativeTime", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  const ago = (h: number) => new Date(now - h * 3600_000).toISOString();
  it.each([
    [0, "just now"],
    [0.25, "15m ago"],
    [5, "5h ago"],
    [24 * 3, "3d ago"],
    [24 * 90, "3mo ago"],
  ])("%s hours ago → %s", (h, out) => {
    expect(relativeTime(ago(h), now)).toBe(out);
  });
});
