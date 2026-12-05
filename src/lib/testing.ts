// Test helper: builds a valid Signal with sensible defaults (used by *.test.ts only).
import type { Signal } from "./types";

let n = 0;
export function makeSignal(over: Partial<Signal> = {}): Signal {
  n += 1;
  return {
    id: `t-${n}`,
    title: `Test headline ${n}`,
    summary: "Test summary.",
    category: "product-lifecycle",
    subtype: "launch",
    wearableCategory: "smartwatch",
    technologies: [],
    companyId: "garmin",
    country: "United States",
    region: "north-america",
    lat: 38.88,
    lng: -94.82,
    sourceId: "finnhub-news",
    publisher: "Reuters",
    sourceUrl: "https://example.com/a",
    publishedAt: new Date(Date.now() - 3600_000).toISOString(),
    retrievedAt: new Date().toISOString(),
    verification: "unverified",
    confidence: 60,
    confidenceReason: "test",
    kind: "reported-fact",
    demo: false,
    ...over,
  };
}
