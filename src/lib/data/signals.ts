// Signals are live news items fetched from Finnhub (src/lib/market/news.ts) and
// held in the client store (useStore().signals). This module only has helpers.

export function hoursAgo(iso: string, now = Date.now()) {
  return (now - Date.parse(iso)) / 3600_000;
}

export function relativeTime(iso: string, now = Date.now()) {
  const h = hoursAgo(iso, now);
  if (h < 1 / 60) return "just now";
  if (h < 1) return `${Math.round(h * 60)}m ago`;
  if (h < 24) return `${Math.round(h)}h ago`;
  const d = Math.round(h / 24);
  if (d < 60) return `${d}d ago`;
  return `${Math.round(d / 30)}mo ago`;
}
