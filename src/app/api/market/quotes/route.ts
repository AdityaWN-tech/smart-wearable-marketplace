import { getMarketSnapshot } from "@/lib/market/finnhub";

// Live quotes for the wearable-industry ticker list. Data access is cached in
// getMarketSnapshot ("use cache", ~60s), so polling clients never multiply
// upstream API calls.
export async function GET() {
  try {
    return Response.json(await getMarketSnapshot());
  } catch {
    return Response.json({ error: "Market data is temporarily unavailable." }, { status: 502 });
  }
}
