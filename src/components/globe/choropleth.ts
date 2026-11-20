// Country shading by number of (filtered) signals. Shared by the WebGL globe
// and the legend, and kept free of three.js so it can be imported anywhere.
import type { Signal } from "@/lib/types";

export const CHORO_BUCKETS = [
  { min: 8, fill: "rgba(245,158,11,0.78)", swatch: "#F59E0B", label: "8+" },
  { min: 4, fill: "rgba(20,184,166,0.74)", swatch: "#14B8A6", label: "4+" },
  { min: 2, fill: "rgba(6,182,212,0.66)", swatch: "#06B6D4", label: "2+" },
  { min: 1, fill: "rgba(125,211,252,0.6)", swatch: "#7DD3FC", label: "1+" },
] as const;

export const fillFor = (n: number) => CHORO_BUCKETS.find((b) => n >= b.min)?.fill ?? "rgba(0,0,0,0)";

export function countSignalsByCountry(signals: Signal[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of signals) out[s.country] = (out[s.country] ?? 0) + 1;
  return out;
}
