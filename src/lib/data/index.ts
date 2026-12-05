// Data-access layer: reference records (companies, products, sources). Live
// news signals are not here — they come from /api/signals into the store.
import { COMPANIES, COUNTRIES_BY_REGION, LOCATIONS } from "./companies";
import { PRODUCTS } from "./products";
import { hoursAgo, relativeTime } from "./signals";
import { SOURCES, SOURCE_BY_ID } from "./sources";

export { COMPANIES, COUNTRIES_BY_REGION, LOCATIONS, PRODUCTS, SOURCES, SOURCE_BY_ID, hoursAgo, relativeTime };

export const COMPANY_BY_ID = Object.fromEntries(COMPANIES.map((c) => [c.id, c]));
export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
export const LOCATION_BY_ID = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));

export const OWNERS = ["You"];

/** Display name of where a signal came from: the outlet if known, else the source register entry. */
export const sourceLabel = (s: { publisher?: string; sourceId: string }) => s.publisher ?? SOURCE_BY_ID[s.sourceId]?.name ?? s.sourceId;
