// Server-only: live wearable news from Finnhub's company-news endpoint, turned
// into Signals. The key stays on the server (sent as a header). Results are
// shared by all visitors and refreshed about every 10 minutes: 16 companies =
// 16 calls per refresh, well inside the free tier next to the quote polling.
import { cacheLife } from "next/cache";
import { COMPANY_BY_TICKER, LOCATIONS } from "@/lib/data/companies";
import type { Company, ContentKind, Signal, SignalCategory, Technology, Verification, WearableCategory } from "@/lib/types";
import { TICKERS } from "./tickers";

export interface NewsSnapshot {
  configured: boolean;
  fetchedAt: string;
  signals: Signal[];
  failed: string[]; // tickers whose news could not be fetched
}

export interface RawArticle {
  id: number;
  headline: string;
  summary: string;
  source: string;
  url: string;
  datetime: number; // unix seconds
  related: string;
}

const DAYS = 14;
// Pins go on the company's HQ (news items carry no location of their own).
const LOCATION_OF: Record<string, { lat: number; lng: number }> = Object.fromEntries(LOCATIONS.map((l) => [l.companyId, { lat: l.lat, lng: l.lng }]));
const STALE_DAYS = 30;

// Name variants used to check that an article is really about the company.
const ALIASES: Record<string, string[]> = {
  apple: ["apple", "airpods", "vision pro"],
  garmin: ["garmin"],
  alphabet: ["google", "alphabet", "fitbit", "pixel watch"],
  meta: ["meta", "ray-ban", "quest"],
  sony: ["sony"],
  zepp: ["zepp", "amazfit"],
  dexcom: ["dexcom"],
  abbott: ["abbott", "libre"],
  insulet: ["insulet", "omnipod"],
  irhythm: ["irhythm", "zio"],
  tandem: ["tandem"],
  qualcomm: ["qualcomm", "snapdragon"],
  nxp: ["nxp"],
  stmicro: ["stmicroelectronics", "stmicro"],
  adi: ["analog devices"],
  skyworks: ["skyworks"],
};
// Companies whose whole business is wearable devices: any article naming them counts.
const WEARABLE_PURE_PLAY = new Set(["garmin", "zepp", "dexcom", "insulet", "irhythm", "tandem"]);
const WEARABLE_WORDS =
  /\b(wearables?|smart ?watch(es)?|watch(es)?|smart ?rings?|ring|smart ?glasses|glasses|headsets?|earbuds?|airpods|headphones?|fitness (tracker|band)s?|cgm|glucose|insulin|ecg|heart[- ]rate|health (sensor|tracking|monitoring)|vision pro|fitbit|pixel watch|quest|libre|omnipod|zio|amazfit|biosens\w*)\b/i;

const has = (text: string, word: string) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text);

/** True when the article is about this company and about wearables. */
export function isRelevant(a: Pick<RawArticle, "headline" | "summary">, companyId: string): boolean {
  const text = `${a.headline} ${a.summary}`;
  const named = (ALIASES[companyId] ?? []).some((w) => has(text, w));
  if (!named) return false;
  return WEARABLE_PURE_PLAY.has(companyId) || WEARABLE_WORDS.test(text);
}

// First matching rule wins, so the more specific rules come first.
const CATEGORY_RULES: [SignalCategory, string, RegExp][] = [
  ["standards", "regulatory", /\b(fda|clearance|cleared|approv\w*|recall\w*|regulat\w*|medicare|reimburse\w*|lawsuit|sued|patent\w*|itc|ban(s|ned)?)\b/i],
  ["money", "acquisition", /\b(acquir\w*|acquisition|merger|buyout|takeover)\b/i],
  ["money", "funding", /\b(funding|raises?|investment round|series [a-f])\b/i],
  ["product-lifecycle", "launch", /\b(launch\w*|unveil\w*|introduc\w*|debut\w*|releas\w*|rolls? out|new (watch|ring|glasses|earbuds|sensor|model|device))\b/i],
  ["supply", "supply chain", /\b(supply|shortage|tariff\w*|lead[- ]times?|export|import)\b/i],
  ["manufacturing", "production", /\b(factory|plant|production|manufactur\w*|capacity)\b/i],
  ["corporate", "partnership", /\b(partner\w*|collaborat\w*|agreement|alliance|teams? up)\b/i],
  ["talent", "people", /\b(ceo|cfo|appoint\w*|hires?|layoffs?|job cuts|executive)\b/i],
  ["technology", "technology", /\b(ai|chips?|sensors?|algorithm\w*|software|platform|soc|processor)\b/i],
  ["money", "earnings & stock", /\b(earnings|revenue|guidance|quarter|dividend|stock|shares|price target|analysts?|downgrade\w*|upgrade\w*|valuation)\b/i],
];

export function classify(text: string): { category: SignalCategory; subtype: string } {
  for (const [category, subtype, re] of CATEGORY_RULES) if (re.test(text)) return { category, subtype };
  return { category: "market", subtype: "market news" };
}

const CATEGORY_WORDS: [WearableCategory, RegExp][] = [
  ["smart-glasses", /\b(glasses|headsets?|vision pro|quest|ar|xr|vr)\b/i],
  ["smart-ring", /\b(smart ?rings?)\b/i],
  ["smart-audio", /\b(earbuds?|airpods|headphones?|hearing)\b/i],
  ["health-monitor", /\b(cgm|glucose|insulin|ecg|patch|diabet\w*|cardiac|libre|omnipod|zio)\b/i],
  ["smartwatch", /\b(smart ?watch(es)?|watch(es)?)\b/i],
  ["fitness-band", /\b(fitness (tracker|band)s?|fitbit)\b/i],
];
const TECH_WORDS: [Technology, RegExp][] = [
  ["ai", /\b(ai|artificial intelligence|machine learning)\b/i],
  ["ecg", /\b(ecg|ekg)\b/i],
  ["health-sensors", /\b(sensors?|glucose|biosens\w*)\b/i],
  ["gps", /\b(gps|gnss)\b/i],
  ["ar", /\b(ar|augmented reality|mixed reality|xr)\b/i],
  ["cellular", /\b(lte|5g|cellular)\b/i],
  ["bluetooth", /\bbluetooth\b/i],
  ["battery", /\bbatter(y|ies)\b/i],
];

const PRESS_WIRES = /business wire|pr newswire|globenewswire|accesswire|businesswire|prnewswire/i;
const MAJOR_OUTLETS = /reuters|bloomberg|cnbc|wsj|wall street journal|financial times|associated press|\bap\b/i;
const OPINION = /seekingalpha|seeking alpha|motley fool|fool|zacks|investorplace|benzinga|tipranks|simplywall|insidermonkey/i;

/** Content words of a headline, for spotting two outlets covering the same story. */
const keywords = (h: string) => new Set(h.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 4));

export function toSignals(articles: RawArticle[], company: Company, now: number): Signal[] {
  const hq = { country: company.hqCountry, region: company.region };
  const loc = LOCATION_OF[company.id];
  const relevant = articles.filter((a) => a.headline && a.url && isRelevant(a, company.id));
  // Deduplicate identical headlines (the same wire story is often listed twice).
  const unique = [...new Map(relevant.map((a) => [a.headline.trim().toLowerCase(), a])).values()];
  return unique.map((a) => {
    const text = `${a.headline} ${a.summary}`;
    const { category, subtype } = classify(text);
    const ageDays = (now - a.datetime * 1000) / 86400_000;
    const kw = keywords(a.headline);
    const corroborated = unique.some((b) => b !== a && b.source !== a.source && Math.abs(b.datetime - a.datetime) < 2 * 86400 && [...keywords(b.headline)].filter((w) => kw.has(w)).length >= 3);
    const opinion = OPINION.test(a.source) || OPINION.test(a.url);
    let verification: Verification;
    let confidence: number;
    let reason: string;
    if (ageDays > STALE_DAYS) [verification, confidence, reason] = ["stale", 30, `Older than ${STALE_DAYS} days.`];
    else if (PRESS_WIRES.test(a.source)) [verification, confidence, reason] = ["confirmed", 90, "Company press release distributed by a newswire."];
    else if (corroborated) [verification, confidence, reason] = ["corroborated", 75, "Same story reported by at least two different outlets."];
    else if (MAJOR_OUTLETS.test(a.source)) [verification, confidence, reason] = ["unverified", 65, `Single report from ${a.source}.`];
    else if (opinion) [verification, confidence, reason] = ["unverified", 40, `Opinion or analysis piece (${a.source}).`];
    else [verification, confidence, reason] = ["unverified", 50, `Single report from ${a.source || "an unnamed outlet"}.`];
    const kind: ContentKind = opinion ? "inference" : "reported-fact";
    return {
      id: `fh-${a.id}`,
      title: a.headline.trim(),
      summary: a.summary.length > 400 ? `${a.summary.slice(0, 397)}…` : a.summary,
      category,
      subtype,
      wearableCategory: CATEGORY_WORDS.find(([, re]) => re.test(text))?.[0] ?? company.categories[0],
      technologies: TECH_WORDS.filter(([, re]) => re.test(text)).map(([t]) => t),
      companyId: company.id,
      ...hq,
      lat: loc?.lat ?? 0,
      lng: loc?.lng ?? 0,
      sourceId: "finnhub-news",
      publisher: a.source || undefined,
      sourceUrl: a.url,
      publishedAt: new Date(a.datetime * 1000).toISOString(),
      retrievedAt: new Date(now).toISOString(),
      verification,
      confidence,
      confidenceReason: `${reason} Category assigned automatically from the headline. Pinned at the company's headquarters.`,
      kind,
      demo: false,
    };
  });
}

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export async function getNewsSnapshot(): Promise<NewsSnapshot> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });

  const key = process.env.FINNHUB_API_KEY;
  const now = Date.now();
  const base = { fetchedAt: new Date(now).toISOString() };
  if (!key) return { ...base, configured: false, signals: [], failed: [] };

  const range = `from=${day(now - DAYS * 86400_000)}&to=${day(now)}`;
  const results = await Promise.allSettled(
    TICKERS.map(async (t) => {
      const res = await fetch(`https://finnhub.io/api/v1/company-news?symbol=${encodeURIComponent(t.symbol)}&${range}`, { headers: { "X-Finnhub-Token": key } });
      if (!res.ok) throw new Error(`Finnhub ${res.status}`);
      const json: unknown = await res.json();
      if (!Array.isArray(json)) throw new Error("Unexpected response");
      return json as RawArticle[];
    }),
  );

  const signals: Signal[] = [];
  const failed: string[] = [];
  results.forEach((r, i) => {
    const symbol = TICKERS[i].symbol;
    const company = COMPANY_BY_TICKER[symbol];
    if (r.status !== "fulfilled" || !company) return void failed.push(symbol);
    signals.push(...toSignals(r.value, company, now));
  });
  signals.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { ...base, configured: true, signals, failed };
}
