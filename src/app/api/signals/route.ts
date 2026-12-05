import { getNewsSnapshot } from "@/lib/market/news";

// Live wearable news signals. Cached in getNewsSnapshot (~10 min), so polling
// clients never multiply upstream API calls.
export async function GET() {
  try {
    return Response.json(await getNewsSnapshot());
  } catch {
    return Response.json({ error: "News is temporarily unavailable." }, { status: 502 });
  }
}
