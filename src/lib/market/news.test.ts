import { afterEach, describe, expect, it, vi } from "vitest";
import { COMPANY_BY_ID } from "@/lib/data";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
const { classify, getNewsSnapshot, isRelevant, toSignals } = await import("./news");
type RawArticle = import("./news").RawArticle;

const NOW = Date.parse("2026-12-05T12:00:00Z");
let id = 0;
const art = (over: Partial<RawArticle>): RawArticle => ({
  id: ++id,
  headline: "Garmin launches a new smartwatch",
  summary: "",
  source: "Yahoo",
  url: `https://news.example/${id}`,
  datetime: NOW / 1000 - 3600,
  related: "GRMN",
  ...over,
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("isRelevant", () => {
  it("drops articles that do not name the company (Finnhub tags unrelated stories)", () => {
    expect(isRelevant({ headline: "Why is Timken up 10% since earnings?", summary: "" }, "garmin")).toBe(false);
  });
  it("keeps any article naming a wearable pure-play company", () => {
    expect(isRelevant({ headline: "Dexcom stock falls after Medicare draft", summary: "" }, "dexcom")).toBe(true);
  });
  it("needs a wearable word for diversified companies", () => {
    expect(isRelevant({ headline: "Apple raises iPhone prices in India", summary: "" }, "apple")).toBe(false);
    expect(isRelevant({ headline: "Apple Watch gets hypertension alerts", summary: "" }, "apple")).toBe(true);
  });
  it("matches whole words only", () => {
    expect(isRelevant({ headline: "Metadata firm launches smart glasses", summary: "" }, "meta")).toBe(false);
  });
});

describe("classify", () => {
  it.each([
    ["FDA clears new CGM sensor", "standards"],
    ["Qualcomm to acquire wearable chip startup", "money"],
    ["Garmin unveils Forerunner 975", "product-lifecycle"],
    ["Tariffs threaten smartwatch supply", "supply"],
    ["Dexcom shares slide after earnings", "money"],
    ["Wearables are changing healthcare", "market"],
  ])("%s → %s", (headline, cat) => {
    expect(classify(headline).category).toBe(cat);
  });
});

describe("toSignals", () => {
  const garmin = COMPANY_BY_ID.garmin;

  it("maps an article to a pinned, sourced signal", () => {
    const [s] = toSignals([art({ source: "Reuters", url: "https://reuters.com/x" })], garmin, NOW);
    expect(s).toMatchObject({ companyId: "garmin", publisher: "Reuters", sourceUrl: "https://reuters.com/x", verification: "unverified", confidence: 65, demo: false });
    expect(s.lat).not.toBe(0);
  });

  it("treats newswire press releases as confirmed", () => {
    expect(toSignals([art({ source: "Business Wire" })], garmin, NOW)[0].verification).toBe("confirmed");
  });

  it("marks a story covered by two different outlets as corroborated", () => {
    const out = toSignals(
      [art({ headline: "Garmin unveils Forerunner smartwatch with solar charging", source: "Reuters" }), art({ headline: "Garmin Forerunner smartwatch adds solar charging", source: "CNBC" })],
      garmin,
      NOW,
    );
    expect(out.map((s) => s.verification)).toEqual(["corroborated", "corroborated"]);
  });

  it("marks old items stale and opinion pieces as low-confidence inference", () => {
    const [old] = toSignals([art({ datetime: NOW / 1000 - 40 * 86400 })], garmin, NOW);
    expect(old.verification).toBe("stale");
    const [op] = toSignals([art({ source: "SeekingAlpha" })], garmin, NOW);
    expect(op).toMatchObject({ confidence: 40, kind: "inference" });
  });

  it("drops duplicates and irrelevant articles", () => {
    const out = toSignals([art({}), art({}), art({ headline: "Timken beats estimates" })], garmin, NOW);
    expect(out).toHaveLength(1);
  });
});

describe("getNewsSnapshot", () => {
  it("reports 'not configured' and makes no request when the key is missing", async () => {
    vi.stubEnv("FINNHUB_API_KEY", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const snap = await getNewsSnapshot();
    expect(snap).toMatchObject({ configured: false, signals: [] });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends the key as a header, merges companies newest first, and lists failures", async () => {
    vi.stubEnv("FINNHUB_API_KEY", "test-key");
    const fetchSpy = vi.fn(async (url: string) => {
      if (url.includes("symbol=AAPL")) return new Response("rate limited", { status: 429 });
      if (url.includes("symbol=GRMN")) return Response.json([art({ datetime: Date.now() / 1000 - 7200 })]);
      if (url.includes("symbol=DXCM")) return Response.json([art({ headline: "Dexcom wins FDA clearance", datetime: Date.now() / 1000 - 60 })]);
      return Response.json([]);
    });
    vi.stubGlobal("fetch", fetchSpy);

    const snap = await getNewsSnapshot();
    expect(snap.configured).toBe(true);
    expect(snap.failed).toEqual(["AAPL"]);
    expect(snap.signals.map((s) => s.companyId)).toEqual(["dexcom", "garmin"]);
    for (const [url, init] of fetchSpy.mock.calls as unknown as [string, RequestInit][]) {
      expect(url).not.toContain("test-key");
      expect((init.headers as Record<string, string>)["X-Finnhub-Token"]).toBe("test-key");
    }
  });
});
