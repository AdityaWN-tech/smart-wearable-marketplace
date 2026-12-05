import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
const { getMarketSnapshot } = await import("./finnhub");
const { TICKERS } = await import("./tickers");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("getMarketSnapshot", () => {
  it("reports 'not configured' and makes no request when the key is missing", async () => {
    vi.stubEnv("FINNHUB_API_KEY", "");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const snap = await getMarketSnapshot();
    expect(snap.configured).toBe(false);
    expect(snap.quotes).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends the key as a header (never in the URL) and lists failed tickers", async () => {
    vi.stubEnv("FINNHUB_API_KEY", "test-key");
    const bad = TICKERS[0].symbol;
    const fetchSpy = vi.fn(async (url: string) => {
      if (url.includes("market-status")) return Response.json({ isOpen: true, session: "regular" });
      const sym = decodeURIComponent(url.split("symbol=")[1]);
      return Response.json(sym === bad ? { c: 0 } : { c: 100, d: 2, dp: 2, h: 101, l: 98, o: 99, pc: 98, t: 1 });
    });
    vi.stubGlobal("fetch", fetchSpy);

    const snap = await getMarketSnapshot();
    expect(snap.configured).toBe(true);
    expect(snap.market.isOpen).toBe(true);
    expect(snap.failed).toEqual([bad]);
    expect(snap.quotes).toHaveLength(TICKERS.length - 1);
    for (const [url, init] of fetchSpy.mock.calls as unknown as [string, RequestInit][]) {
      expect(url).not.toContain("test-key");
      expect((init.headers as Record<string, string>)["X-Finnhub-Token"]).toBe("test-key");
    }
  });
});
