// Real, publicly listed companies with a wearable-technology business line
// (the same list as the stock widget, src/lib/market/tickers.ts). HQ cities are
// public facts; roles, categories and technologies describe their known
// wearable products. Capabilities, certifications and sourcing needs are left
// empty rather than guessed. Live news for each company comes from Finnhub.
import type { Company, CompanyLocation, CompanyRole, MapLayer, RegionId, Technology, WearableCategory } from "../types";

interface Place {
  city: string;
  country: string;
  region: RegionId;
  lat: number;
  lng: number;
}

const P = {
  cupertino: { city: "Cupertino", country: "United States", region: "north-america", lat: 37.32, lng: -122.03 },
  mountainView: { city: "Mountain View", country: "United States", region: "north-america", lat: 37.42, lng: -122.08 },
  menloPark: { city: "Menlo Park", country: "United States", region: "north-america", lat: 37.48, lng: -122.15 },
  sanFrancisco: { city: "San Francisco", country: "United States", region: "north-america", lat: 37.77, lng: -122.42 },
  sanDiego: { city: "San Diego", country: "United States", region: "north-america", lat: 32.72, lng: -117.16 },
  irvine: { city: "Irvine", country: "United States", region: "north-america", lat: 33.68, lng: -117.83 },
  olathe: { city: "Olathe", country: "United States", region: "north-america", lat: 38.88, lng: -94.82 },
  abbottPark: { city: "Abbott Park", country: "United States", region: "north-america", lat: 42.3, lng: -87.89 },
  acton: { city: "Acton", country: "United States", region: "north-america", lat: 42.49, lng: -71.43 },
  wilmington: { city: "Wilmington", country: "United States", region: "north-america", lat: 42.55, lng: -71.17 },
  eindhoven: { city: "Eindhoven", country: "Netherlands", region: "europe", lat: 51.44, lng: 5.47 },
  geneva: { city: "Geneva", country: "Switzerland", region: "europe", lat: 46.2, lng: 6.14 },
  tokyo: { city: "Tokyo", country: "Japan", region: "east-asia", lat: 35.68, lng: 139.69 },
  hefei: { city: "Hefei", country: "China", region: "east-asia", lat: 31.82, lng: 117.23 },
} satisfies Record<string, Place>;

export const PLACES: Record<string, Place> = P;

function hqLayer(roles: CompanyRole[]): MapLayer | null {
  if (roles.includes("brand")) return "brands";
  if (roles.some((r) => r === "manufacturer" || r === "oem" || r === "odm" || r === "contract-manufacturer")) return "manufacturers";
  if (roles.includes("component-supplier")) return "suppliers";
  if (roles.includes("research-centre")) return "rnd";
  if (roles.some((r) => r === "retailer" || r === "distributor" || r === "enterprise-buyer" || r === "healthcare-buyer")) return "buyers";
  return null; // investors are listed but not plotted as a facility layer
}

interface Seed {
  id: string;
  ticker: string;
  name: string;
  roles: CompanyRole[];
  categories: WearableCategory[];
  technologies: Technology[];
  description: string;
  website: string;
  hq: Place;
  hqNote?: string;
}

const seeds: Seed[] = [
  { id: "apple", ticker: "AAPL", name: "Apple", roles: ["brand"], categories: ["smartwatch", "smart-audio", "smart-glasses"], technologies: ["ecg", "ppg", "gps", "nfc", "bluetooth", "cellular", "ar"], website: "https://www.apple.com", hq: P.cupertino, description: "Makes Apple Watch, AirPods and the Vision Pro headset." },
  { id: "garmin", ticker: "GRMN", name: "Garmin", roles: ["brand"], categories: ["smartwatch", "gps-tracker", "fitness-band"], technologies: ["gps", "ppg", "spo2", "bluetooth"], website: "https://www.garmin.com", hq: P.olathe, hqNote: "Operational HQ; the company is registered in Switzerland.", description: "GPS sports, fitness and outdoor smartwatches." },
  { id: "alphabet", ticker: "GOOGL", name: "Alphabet (Google)", roles: ["brand"], categories: ["smartwatch", "fitness-band"], technologies: ["ppg", "ecg", "gps", "bluetooth", "ai"], website: "https://store.google.com", hq: P.mountainView, description: "Google Pixel Watch and Fitbit trackers." },
  { id: "meta", ticker: "META", name: "Meta Platforms", roles: ["brand"], categories: ["smart-glasses"], technologies: ["ar", "ai", "bluetooth", "optical-modules"], website: "https://www.meta.com", hq: P.menloPark, description: "Smart glasses (with EssilorLuxottica) and Quest mixed-reality headsets." },
  { id: "sony", ticker: "SONY", name: "Sony Group", roles: ["brand"], categories: ["smart-audio"], technologies: ["bluetooth"], website: "https://www.sony.com", hq: P.tokyo, description: "Wireless headphones and earbuds." },
  { id: "zepp", ticker: "ZEPP", name: "Zepp Health", roles: ["brand"], categories: ["smartwatch", "fitness-band", "smart-ring"], technologies: ["ppg", "spo2", "gps", "bluetooth"], website: "https://www.zepp.com", hq: P.hefei, description: "Amazfit smartwatches, bands and smart ring." },
  { id: "dexcom", ticker: "DXCM", name: "Dexcom", roles: ["brand"], categories: ["health-monitor"], technologies: ["health-sensors", "bluetooth"], website: "https://www.dexcom.com", hq: P.sanDiego, description: "Continuous glucose monitors (CGM)." },
  { id: "abbott", ticker: "ABT", name: "Abbott", roles: ["brand"], categories: ["health-monitor"], technologies: ["health-sensors", "bluetooth", "nfc"], website: "https://www.abbott.com", hq: P.abbottPark, description: "FreeStyle Libre continuous glucose monitoring." },
  { id: "insulet", ticker: "PODD", name: "Insulet", roles: ["brand"], categories: ["health-monitor"], technologies: ["health-sensors", "bluetooth"], website: "https://www.insulet.com", hq: P.acton, description: "Omnipod tubeless wearable insulin pump." },
  { id: "irhythm", ticker: "IRTC", name: "iRhythm Technologies", roles: ["brand"], categories: ["health-monitor"], technologies: ["ecg", "health-sensors", "ai"], website: "https://www.irhythmtech.com", hq: P.sanFrancisco, description: "Zio wearable ECG monitoring patches." },
  { id: "tandem", ticker: "TNDM", name: "Tandem Diabetes Care", roles: ["brand"], categories: ["health-monitor"], technologies: ["health-sensors", "bluetooth"], website: "https://www.tandemdiabetes.com", hq: P.sanDiego, description: "Wearable insulin pumps." },
  { id: "qualcomm", ticker: "QCOM", name: "Qualcomm", roles: ["component-supplier"], categories: ["smartwatch", "smart-glasses", "smart-audio"], technologies: ["connectivity", "bluetooth", "cellular", "ai"], website: "https://www.qualcomm.com", hq: P.sanDiego, description: "Snapdragon wearable and AR chips, connectivity." },
  { id: "nxp", ticker: "NXPI", name: "NXP Semiconductors", roles: ["component-supplier"], categories: ["smartwatch", "fitness-band"], technologies: ["nfc", "uwb", "connectivity"], website: "https://www.nxp.com", hq: P.eindhoven, description: "Low-power microcontrollers, NFC and UWB chips." },
  { id: "stmicro", ticker: "STM", name: "STMicroelectronics", roles: ["component-supplier"], categories: ["smartwatch", "fitness-band", "health-monitor"], technologies: ["health-sensors", "connectivity", "bluetooth"], website: "https://www.st.com", hq: P.geneva, description: "MEMS motion sensors, microcontrollers and Bluetooth chips." },
  { id: "adi", ticker: "ADI", name: "Analog Devices", roles: ["component-supplier"], categories: ["health-monitor", "smartwatch"], technologies: ["health-sensors", "ecg", "ppg"], website: "https://www.analog.com", hq: P.wilmington, description: "Biosensing front-ends for heart-rate, ECG and SpO2." },
  { id: "skyworks", ticker: "SWKS", name: "Skyworks Solutions", roles: ["component-supplier"], categories: ["smartwatch", "smart-audio"], technologies: ["connectivity", "cellular", "bluetooth"], website: "https://www.skyworksinc.com", hq: P.irvine, description: "RF front-end modules for connected devices." },
];

export const COMPANIES: Company[] = seeds.map((s) => ({
  id: s.id,
  name: s.name,
  roles: s.roles,
  categories: s.categories,
  technologies: s.technologies,
  description: s.description,
  website: s.website,
  ticker: s.ticker,
  hqCountry: s.hq.country,
  region: s.hq.region,
  capabilities: [],
  distributionRegions: [s.hq.region],
  certifications: [],
  businessStage: "untracked",
  updatedAt: "2026-12-05T00:00:00Z",
  demo: false,
}));

export const LOCATIONS: CompanyLocation[] = seeds.flatMap((s) => {
  const out: CompanyLocation[] = [];
  const layer = hqLayer(s.roles);
  const hqBase = { companyId: s.id, city: s.hq.city, country: s.hq.country, region: s.hq.region, lat: s.hq.lat, lng: s.hq.lng };
  if (layer) out.push({ id: `${s.id}-hq`, layer, label: s.hqNote ? `Headquarters (${s.hqNote})` : "Headquarters", ...hqBase });
  return out;
});

export const COUNTRIES_BY_REGION: Record<RegionId, string[]> = (() => {
  const map = {} as Record<RegionId, Set<string>>;
  for (const p of Object.values(PLACES)) {
    (map[p.region] ??= new Set()).add(p.country);
  }
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, [...v].sort()])) as Record<RegionId, string[]>;
})();

export const COMPANY_BY_TICKER: Record<string, Company> = Object.fromEntries(COMPANIES.filter((c) => c.ticker).map((c) => [c.ticker!, c]));
