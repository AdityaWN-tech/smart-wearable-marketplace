// Server-only Finnhub adapter. Reads FINNHUB_API_KEY from the server
// environment; the key is sent as a header and never reaches the browser.
import { cacheLife } from "next/cache";
import { TICKERS, type MarketSnapshot, type Quote } from "./tickers";

const BASE = "https://finnhub.io/api/v1";

async function finnhub<T>(path: string, key: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { "X-Finnhub-Token": key } });
  if (!res.ok) throw new Error(`Finnhub ${res.status}`);
  return (await res.json()) as T;
}

type RawQuote = { c: number; d: number | null; dp: number | null; h: number; l: number; o: number; pc: number; t: number };

// Shared across all visitors: each symbol is fetched at most about once a
// minute (~17 calls/min), comfortably inside the free tier's 60 calls/min.
export async function getMarketSnapshot(): Promise<MarketSnapshot> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });

  const key = process.env.FINNHUB_API_KEY;
  const base = { provider: "Finnhub" as const, fetchedAt: new Date().toISOString() };
  if (!key) return { ...base, configured: false, market: { isOpen: null, session: null }, quotes: [], failed: [] };

  const [status, ...results] = await Promise.allSettled([
    finnhub<{ isOpen: boolean; session: string | null }>("/stock/market-status?exchange=US", key),
    ...TICKERS.map((t) => finnhub<RawQuote>(`/quote?symbol=${encodeURIComponent(t.symbol)}`, key)),
  ]);

  const quotes: Quote[] = [];
  const failed: string[] = [];
  results.forEach((r, i) => {
    const symbol = TICKERS[i].symbol;
    // Finnhub returns c=0 for unknown symbols or when data is unavailable.
    if (r.status !== "fulfilled" || !r.value.c) {
      failed.push(symbol);
      return;
    }
    const q = r.value;
    quotes.push({
      symbol,
      price: q.c,
      change: q.d ?? q.c - q.pc,
      changePct: q.dp ?? (q.pc ? ((q.c - q.pc) / q.pc) * 100 : 0),
      open: q.o,
      high: q.h,
      low: q.l,
      prevClose: q.pc,
      time: q.t,
    });
  });

  return {
    ...base,
    configured: true,
    market: status.status === "fulfilled" ? { isOpen: status.value.isOpen, session: status.value.session } : { isOpen: null, session: null },
    quotes,
    failed,
  };
}
