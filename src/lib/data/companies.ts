// DEMO DATA — every company below is FICTIONAL. Names, descriptions,
// capabilities and locations are illustrative sample records only and must
// not be read as facts about real organisations. Cities are real places used
// purely to position fictional markers on the globe.
import type { Company, CompanyLocation, CompanyRole, MapLayer, RegionId, Technology, WearableCategory } from "../types";

interface Place {
  city: string;
  country: string;
  region: RegionId;
  lat: number;
  lng: number;
}

const P = {
  sanJose: { city: "San Jose", country: "United States", region: "north-america", lat: 37.34, lng: -121.89 },
  austin: { city: "Austin", country: "United States", region: "north-america", lat: 30.27, lng: -97.74 },
  boston: { city: "Boston", country: "United States", region: "north-america", lat: 42.36, lng: -71.06 },
  seattle: { city: "Seattle", country: "United States", region: "north-america", lat: 47.61, lng: -122.33 },
  minneapolis: { city: "Minneapolis", country: "United States", region: "north-america", lat: 44.98, lng: -93.27 },
  chicago: { city: "Chicago", country: "United States", region: "north-america", lat: 41.88, lng: -87.63 },
  memphis: { city: "Memphis", country: "United States", region: "north-america", lat: 35.15, lng: -90.05 },
  newYork: { city: "New York", country: "United States", region: "north-america", lat: 40.71, lng: -74.0 },
  toronto: { city: "Toronto", country: "Canada", region: "north-america", lat: 43.65, lng: -79.38 },
  guadalajara: { city: "Guadalajara", country: "Mexico", region: "latin-america", lat: 20.67, lng: -103.35 },
  saoPaulo: { city: "São Paulo", country: "Brazil", region: "latin-america", lat: -23.55, lng: -46.63 },
  helsinki: { city: "Helsinki", country: "Finland", region: "europe", lat: 60.17, lng: 24.94 },
  munich: { city: "Munich", country: "Germany", region: "europe", lat: 48.14, lng: 11.58 },
  eindhoven: { city: "Eindhoven", country: "Netherlands", region: "europe", lat: 51.44, lng: 5.47 },
  rotterdam: { city: "Rotterdam", country: "Netherlands", region: "europe", lat: 51.92, lng: 4.48 },
  zurich: { city: "Zurich", country: "Switzerland", region: "europe", lat: 47.37, lng: 8.54 },
  london: { city: "London", country: "United Kingdom", region: "europe", lat: 51.51, lng: -0.13 },
  paris: { city: "Paris", country: "France", region: "europe", lat: 48.86, lng: 2.35 },
  copenhagen: { city: "Copenhagen", country: "Denmark", region: "europe", lat: 55.68, lng: 12.57 },
  stockholm: { city: "Stockholm", country: "Sweden", region: "europe", lat: 59.33, lng: 18.07 },
  telAviv: { city: "Tel Aviv", country: "Israel", region: "middle-east-africa", lat: 32.09, lng: 34.78 },
  dubai: { city: "Dubai", country: "United Arab Emirates", region: "middle-east-africa", lat: 25.2, lng: 55.27 },
  nairobi: { city: "Nairobi", country: "Kenya", region: "middle-east-africa", lat: -1.29, lng: 36.82 },
  bengaluru: { city: "Bengaluru", country: "India", region: "south-asia", lat: 12.97, lng: 77.59 },
  noida: { city: "Noida", country: "India", region: "south-asia", lat: 28.54, lng: 77.39 },
  chennai: { city: "Chennai", country: "India", region: "south-asia", lat: 13.08, lng: 80.27 },
  shenzhen: { city: "Shenzhen", country: "China", region: "east-asia", lat: 22.54, lng: 114.06 },
  dongguan: { city: "Dongguan", country: "China", region: "east-asia", lat: 23.02, lng: 113.75 },
  suzhou: { city: "Suzhou", country: "China", region: "east-asia", lat: 31.3, lng: 120.58 },
  hongKong: { city: "Hong Kong", country: "China", region: "east-asia", lat: 22.32, lng: 114.17 },
  taipei: { city: "Taipei", country: "Taiwan", region: "east-asia", lat: 25.03, lng: 121.56 },
  hsinchu: { city: "Hsinchu", country: "Taiwan", region: "east-asia", lat: 24.8, lng: 120.97 },
  seoul: { city: "Seoul", country: "South Korea", region: "east-asia", lat: 37.57, lng: 126.98 },
  tokyo: { city: "Tokyo", country: "Japan", region: "east-asia", lat: 35.68, lng: 139.69 },
  osaka: { city: "Osaka", country: "Japan", region: "east-asia", lat: 34.69, lng: 135.5 },
  singapore: { city: "Singapore", country: "Singapore", region: "southeast-asia", lat: 1.35, lng: 103.82 },
  penang: { city: "Penang", country: "Malaysia", region: "southeast-asia", lat: 5.41, lng: 100.33 },
  hcmc: { city: "Ho Chi Minh City", country: "Vietnam", region: "southeast-asia", lat: 10.82, lng: 106.63 },
  bacNinh: { city: "Bac Ninh", country: "Vietnam", region: "southeast-asia", lat: 21.19, lng: 106.08 },
  sydney: { city: "Sydney", country: "Australia", region: "oceania", lat: -33.87, lng: 151.21 },
  melbourne: { city: "Melbourne", country: "Australia", region: "oceania", lat: -37.81, lng: 144.96 },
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
  name: string;
  roles: CompanyRole[];
  categories: WearableCategory[];
  technologies: Technology[];
  description: string;
  hq: Place;
  sites?: { layer: MapLayer; label: string; place: Place }[];
  capabilities?: string[];
  distribution?: RegionId[];
  certifications?: string[];
  sourcingNeeds?: string[];
  businessStage?: string;
  updated: string;
}

const seeds: Seed[] = [
  {
    id: "aurelia", name: "Aurelia Wearables", roles: ["brand"], categories: ["smartwatch", "health-monitor"],
    technologies: ["ecg", "ppg", "spo2", "bluetooth", "ai"], hq: P.sanJose,
    description: "Fictional premium smartwatch brand focused on cardiac and sleep health features.",
    sites: [{ layer: "rnd", label: "Sensor lab", place: P.boston }],
    distribution: ["north-america", "europe", "east-asia"], certifications: ["FCC Part 15 (demo)", "CE RED (demo)"],
    sourcingNeeds: ["PPG optical modules", "Solid-state battery cells", "ODM for entry tier"], businessStage: "qualified", updated: "2026-11-18",
  },
  {
    id: "nordpulse", name: "Nordpulse Health", roles: ["brand", "research-centre"], categories: ["smart-ring", "health-monitor"],
    technologies: ["ppg", "spo2", "health-sensors", "nfc", "battery"], hq: P.helsinki,
    description: "Fictional smart-ring brand with in-house sleep and recovery algorithms.",
    sites: [{ layer: "rnd", label: "Algorithm centre", place: P.stockholm }],
    distribution: ["europe", "north-america"], certifications: ["CE RED (demo)"],
    sourcingNeeds: ["Flexible PCB assembly", "Titanium ring housings"], businessStage: "interested", updated: "2026-11-17",
  },
  {
    id: "kestrel", name: "Kestrel Optics", roles: ["brand", "manufacturer"], categories: ["smart-glasses"],
    technologies: ["ar", "optical-modules", "ai", "bluetooth"], hq: P.seattle,
    description: "Fictional AR glasses maker developing waveguide displays for field-service teams.",
    sites: [{ layer: "facilities", label: "Optics pilot line", place: P.taipei }],
    distribution: ["north-america", "europe"], sourcingNeeds: ["Micro-LED projectors", "Lightweight frames ODM"], businessStage: "rfq", updated: "2026-11-15",
  },
  {
    id: "tidal", name: "Tidal Audio Labs", roles: ["brand"], categories: ["smart-audio"],
    technologies: ["bluetooth", "ai", "health-sensors"], hq: P.copenhagen,
    description: "Fictional earbud brand adding in-ear heart-rate sensing.",
    distribution: ["europe", "north-america", "oceania"], businessStage: "lead", updated: "2026-11-10",
  },
  {
    id: "stridewear", name: "StrideWear", roles: ["brand"], categories: ["fitness-band", "gps-tracker"],
    technologies: ["gps", "ppg", "bluetooth", "battery"], hq: P.austin,
    description: "Fictional fitness-band brand targeting endurance athletes.",
    distribution: ["north-america", "latin-america"], sourcingNeeds: ["Low-power GNSS modules", "Band ODM"], businessStage: "contacted", updated: "2026-11-12",
  },
  {
    id: "loomtex", name: "LoomTex Smart Textiles", roles: ["brand", "manufacturer"], categories: ["smart-clothing"],
    technologies: ["flexible-electronics", "ecg", "bluetooth"], hq: P.munich,
    description: "Fictional e-textile company producing ECG-sensing compression garments.",
    sites: [{ layer: "facilities", label: "Knitting & lamination plant", place: P.hcmc }],
    distribution: ["europe"], businessStage: "untracked", updated: "2026-11-05",
  },
  {
    id: "sentinel", name: "Sentinel Shield", roles: ["brand"], categories: ["safety-security", "industrial", "gps-tracker"],
    technologies: ["gps", "cellular", "uwb", "battery"], hq: P.toronto,
    description: "Fictional lone-worker safety wearable with fall detection and SOS.",
    distribution: ["north-america", "europe", "oceania"], sourcingNeeds: ["LTE-M modules", "Rugged enclosure CM"], businessStage: "negotiation", updated: "2026-11-19",
  },
  {
    id: "hanalink", name: "Hana Link Devices", roles: ["brand"], categories: ["smartwatch", "fitness-band"],
    technologies: ["bluetooth", "ppg", "nfc", "cellular"], hq: P.seoul,
    description: "Fictional mass-market smartwatch brand with LTE models.",
    distribution: ["east-asia", "southeast-asia", "europe"], businessStage: "untracked", updated: "2026-11-08",
  },
  {
    id: "kaizenfit", name: "Kaizen Fit", roles: ["brand"], categories: ["fitness-band", "smart-ring"],
    technologies: ["ppg", "spo2", "bluetooth"], hq: P.tokyo,
    description: "Fictional minimalist activity-tracker brand.",
    distribution: ["east-asia"], businessStage: "untracked", updated: "2026-10-30",
  },
  {
    id: "vyomtrack", name: "Vyom Track", roles: ["brand"], categories: ["gps-tracker", "safety-security"],
    technologies: ["gps", "cellular", "bluetooth"], hq: P.bengaluru,
    description: "Fictional child and elder safety tracker brand.",
    distribution: ["south-asia", "middle-east-africa"], businessStage: "lead", updated: "2026-11-11",
  },
  // Manufacturers / OEM / ODM / CM
  {
    id: "pearlriver", name: "Pearl River Precision", roles: ["odm", "manufacturer"], categories: ["smartwatch", "fitness-band", "smart-audio"],
    technologies: ["bluetooth", "battery", "ppg"], hq: P.shenzhen,
    description: "Fictional ODM with smartwatch and earbud reference designs.",
    sites: [{ layer: "facilities", label: "SMT & final assembly", place: P.dongguan }, { layer: "facilities", label: "Assembly plant", place: P.bacNinh }],
    capabilities: ["Reference designs", "SMT", "Waterproof testing to 5 ATM", "~2M units/month (demo figure)"],
    distribution: ["east-asia", "southeast-asia"], certifications: ["ISO 9001 (demo)", "ISO 13485 (demo)"], businessStage: "rfq", updated: "2026-11-16",
  },
  {
    id: "jadeassembly", name: "Jade Assembly Group", roles: ["contract-manufacturer"], categories: ["smart-ring", "health-monitor"],
    technologies: ["flexible-electronics", "battery"], hq: P.suzhou,
    description: "Fictional contract manufacturer specialising in miniaturised assemblies.",
    sites: [{ layer: "facilities", label: "Clean-room line", place: P.penang }],
    capabilities: ["Micro-assembly", "Potting & encapsulation", "Ceramic & titanium housings"],
    distribution: ["east-asia", "southeast-asia", "europe"], certifications: ["ISO 13485 (demo)"], businessStage: "interested", updated: "2026-11-14",
  },
  {
    id: "formosa-oem", name: "Formosa Wearable OEM", roles: ["oem", "manufacturer"], categories: ["smart-glasses", "smartwatch"],
    technologies: ["optical-modules", "ar", "bluetooth"], hq: P.hsinchu,
    description: "Fictional OEM building AR glasses frames and optical assemblies.",
    sites: [{ layer: "facilities", label: "Optics assembly", place: P.taipei }],
    capabilities: ["Waveguide bonding", "Frame injection moulding"], distribution: ["east-asia", "north-america"], businessStage: "contacted", updated: "2026-11-13",
  },
  {
    id: "rioforge", name: "Rio Forge Manufacturing", roles: ["contract-manufacturer"], categories: ["fitness-band", "safety-security", "industrial"],
    technologies: ["battery", "cellular"], hq: P.guadalajara,
    description: "Fictional nearshore contract manufacturer for North American brands.",
    capabilities: ["Box build", "Rugged enclosures", "IP68 testing"], distribution: ["north-america", "latin-america"], businessStage: "qualified", updated: "2026-11-09",
  },
  {
    id: "deccan-ems", name: "Deccan EMS", roles: ["contract-manufacturer", "manufacturer"], categories: ["smartwatch", "smart-audio", "fitness-band"],
    technologies: ["bluetooth", "battery"], hq: P.noida,
    description: "Fictional electronics manufacturing services provider expanding wearable lines.",
    sites: [{ layer: "facilities", label: "Wearables line", place: P.chennai }],
    capabilities: ["SMT", "Final assembly", "Domestic-market compliance"], distribution: ["south-asia", "middle-east-africa"], businessStage: "lead", updated: "2026-11-18",
  },
  {
    id: "mekong-odm", name: "Mekong ODM", roles: ["odm"], categories: ["fitness-band", "gps-tracker"],
    technologies: ["gps", "bluetooth"], hq: P.hcmc,
    description: "Fictional ODM offering white-label trackers.",
    capabilities: ["White-label firmware", "Low-MOQ runs"], distribution: ["southeast-asia", "europe"], businessStage: "untracked", updated: "2026-10-28",
  },
  // Component suppliers
  {
    id: "lumacore", name: "Lumacore Sensors", roles: ["component-supplier"], categories: ["health-monitor", "smartwatch", "smart-ring"],
    technologies: ["ppg", "spo2", "optical-modules", "health-sensors"], hq: P.eindhoven,
    description: "Fictional supplier of PPG optical front-end modules.",
    sites: [{ layer: "facilities", label: "Wafer-level packaging", place: P.penang }],
    capabilities: ["Multi-wavelength PPG modules", "Reference algorithms"], distribution: ["europe", "east-asia", "north-america"], businessStage: "partnership", updated: "2026-11-19",
  },
  {
    id: "voltcell", name: "VoltCell Micro", roles: ["component-supplier"], categories: ["smart-ring", "smartwatch", "smart-audio"],
    technologies: ["battery"], hq: P.osaka,
    description: "Fictional maker of curved and micro lithium cells.",
    sites: [{ layer: "facilities", label: "Cell plant", place: P.suzhou }],
    capabilities: ["Curved Li-ion", "Solid-state pilot (demo)"], distribution: ["east-asia", "europe", "north-america"], businessStage: "negotiation", updated: "2026-11-17",
  },
  {
    id: "siliconharbor", name: "Silicon Harbor Semiconductors", roles: ["component-supplier"], categories: ["smartwatch", "fitness-band", "smart-audio", "gps-tracker"],
    technologies: ["bluetooth", "connectivity", "gps", "uwb", "ai"], hq: P.taipei,
    description: "Fictional fabless supplier of low-power wearable SoCs.",
    capabilities: ["BLE + GNSS SoC", "On-device ML accelerator"], distribution: ["east-asia", "north-america", "europe", "south-asia"], businessStage: "contacted", updated: "2026-11-16",
  },
  {
    id: "brightpane", name: "BrightPane Displays", roles: ["component-supplier"], categories: ["smartwatch", "smart-glasses"],
    technologies: ["optical-modules", "flexible-electronics"], hq: P.seoul,
    description: "Fictional micro-OLED and flexible AMOLED display supplier.",
    capabilities: ["1.4–2.0 in AMOLED", "Micro-OLED for AR"], distribution: ["east-asia", "north-america"], businessStage: "untracked", updated: "2026-11-02",
  },
  {
    id: "linkwave", name: "LinkWave Modules", roles: ["component-supplier"], categories: ["gps-tracker", "safety-security", "industrial"],
    technologies: ["cellular", "connectivity", "gps"], hq: P.stockholm,
    description: "Fictional LTE-M / NB-IoT module supplier.",
    capabilities: ["LTE-M modules", "eSIM provisioning"], distribution: ["europe", "north-america", "oceania"], businessStage: "qualified", updated: "2026-11-12",
  },
  {
    id: "flexion", name: "Flexion Circuits", roles: ["component-supplier"], categories: ["smart-clothing", "smart-ring", "health-monitor"],
    technologies: ["flexible-electronics", "ecg"], hq: P.telAviv,
    description: "Fictional supplier of stretchable printed electrodes.",
    capabilities: ["Printed ECG electrodes", "Washable interconnects"], distribution: ["europe", "north-america"], businessStage: "untracked", updated: "2026-11-07",
  },
  // R&D / innovation
  {
    id: "alpine-institute", name: "Alpine Wearable Institute", roles: ["research-centre"], categories: ["health-monitor", "smart-clothing"],
    technologies: ["ecg", "health-sensors", "ai"], hq: P.zurich,
    description: "Fictional research institute running validation studies for health wearables.",
    distribution: ["europe"], businessStage: "untracked", updated: "2026-11-01",
  },
  {
    id: "singapore-hub", name: "Lion City Wearables Hub", roles: ["research-centre"], categories: ["industrial", "smart-glasses"],
    technologies: ["ar", "ai", "uwb"], hq: P.singapore,
    description: "Fictional innovation centre piloting industrial AR use cases.",
    distribution: ["southeast-asia"], businessStage: "untracked", updated: "2026-11-06",
  },
  // Buyers / retailers / distributors
  {
    id: "meridian-retail", name: "Meridian Retail Group", roles: ["retailer"], categories: ["smartwatch", "fitness-band", "smart-audio"],
    technologies: [], hq: P.chicago,
    description: "Fictional consumer-electronics retail chain expanding its wearables shelf.",
    sites: [{ layer: "logistics", label: "Distribution centre", place: P.memphis }],
    distribution: ["north-america"], sourcingNeeds: ["Private-label fitness band", "Smart ring range"], businessStage: "interested", updated: "2026-11-18",
  },
  {
    id: "atlas-distribution", name: "Atlas Distribution EU", roles: ["distributor"], categories: ["smartwatch", "smart-audio", "gps-tracker"],
    technologies: [], hq: P.rotterdam,
    description: "Fictional pan-European wearables distributor.",
    sites: [{ layer: "logistics", label: "Bonded warehouse", place: P.rotterdam }],
    distribution: ["europe", "middle-east-africa"], businessStage: "contacted", updated: "2026-11-15",
  },
  {
    id: "carewell", name: "CareWell Health System", roles: ["healthcare-buyer"], categories: ["health-monitor", "smartwatch"],
    technologies: ["ecg", "spo2"], hq: P.minneapolis,
    description: "Fictional hospital network evaluating remote patient monitoring wearables.",
    distribution: ["north-america"], sourcingNeeds: ["Clinically validated SpO2", "Remote monitoring platform"], businessStage: "rfq", updated: "2026-11-19",
  },
  {
    id: "harbourmine", name: "Harbour Mining Co.", roles: ["enterprise-buyer"], categories: ["industrial", "safety-security"],
    technologies: ["gps", "uwb", "cellular"], hq: P.sydney,
    description: "Fictional mining operator procuring connected-worker safety wearables.",
    distribution: ["oceania"], sourcingNeeds: ["Intrinsically safe trackers", "Proximity alerting (UWB)"], businessStage: "negotiation", updated: "2026-11-17",
  },
  {
    id: "gulfsports", name: "Gulf Sports Retail", roles: ["retailer", "distributor"], categories: ["fitness-band", "smartwatch"],
    technologies: [], hq: P.dubai,
    description: "Fictional sports retail chain across the Gulf region.",
    sites: [{ layer: "logistics", label: "Regional hub", place: P.dubai }],
    distribution: ["middle-east-africa"], businessStage: "lead", updated: "2026-11-09",
  },
  {
    id: "savanna-health", name: "Savanna Community Health", roles: ["healthcare-buyer"], categories: ["health-monitor", "gps-tracker"],
    technologies: ["spo2", "cellular"], hq: P.nairobi,
    description: "Fictional community-health programme piloting maternal health wearables.",
    distribution: ["middle-east-africa"], sourcingNeeds: ["Low-cost SpO2 bands", "Offline-first data sync"], businessStage: "qualified", updated: "2026-11-10",
  },
  {
    id: "andes-logistics", name: "Andes Logistics Workforce", roles: ["enterprise-buyer"], categories: ["industrial", "smart-glasses"],
    technologies: ["ar", "gps"], hq: P.saoPaulo,
    description: "Fictional logistics operator trialling pick-by-vision smart glasses.",
    distribution: ["latin-america"], businessStage: "untracked", updated: "2026-11-04",
  },
  {
    id: "tokyo-mart", name: "Shinsei Electronics Mart", roles: ["retailer"], categories: ["smart-ring", "smart-audio", "smartwatch"],
    technologies: [], hq: P.tokyo,
    description: "Fictional electronics retailer with a dedicated wearables floor.",
    distribution: ["east-asia"], businessStage: "untracked", updated: "2026-11-03",
  },
  {
    id: "southern-cross", name: "Southern Cross Distribution", roles: ["distributor"], categories: ["smartwatch", "safety-security"],
    technologies: [], hq: P.melbourne,
    description: "Fictional ANZ distributor of consumer and enterprise wearables.",
    distribution: ["oceania"], businessStage: "untracked", updated: "2026-10-29",
  },
  // Investors
  {
    id: "northstar-ventures", name: "Northstar Wearable Ventures", roles: ["investor"], categories: ["smart-ring", "health-monitor", "smart-glasses"],
    technologies: ["ai", "health-sensors"], hq: P.newYork,
    description: "Fictional venture fund focused on digital health hardware.",
    distribution: ["north-america", "europe"], businessStage: "untracked", updated: "2026-11-11",
  },
  {
    id: "harbour-capital", name: "Victoria Harbour Capital", roles: ["investor"], categories: ["smartwatch", "smart-audio", "industrial"],
    technologies: ["ai", "connectivity"], hq: P.hongKong,
    description: "Fictional growth investor in Asian wearables supply chains.",
    distribution: ["east-asia", "southeast-asia"], businessStage: "untracked", updated: "2026-11-06",
  },
  {
    id: "paris-lab", name: "Atelier Capteurs Paris", roles: ["research-centre", "component-supplier"], categories: ["smart-clothing", "health-monitor"],
    technologies: ["flexible-electronics", "health-sensors"], hq: P.paris,
    description: "Fictional university spin-out developing sweat-analysis sensors.",
    distribution: ["europe"], businessStage: "untracked", updated: "2026-11-08",
  },
  {
    id: "london-ar", name: "Thames Vision Systems", roles: ["brand"], categories: ["smart-glasses", "industrial"],
    technologies: ["ar", "ai", "cellular"], hq: P.london,
    description: "Fictional enterprise AR headset brand for maintenance crews.",
    distribution: ["europe", "middle-east-africa"], sourcingNeeds: ["Micro-OLED displays", "Rugged ODM"], businessStage: "untracked", updated: "2026-11-12",
  },
];

export const COMPANIES: Company[] = seeds.map((s) => ({
  id: s.id,
  name: s.name,
  roles: s.roles,
  categories: s.categories,
  technologies: s.technologies,
  description: s.description,
  website: `https://${s.id}.example.com`,
  hqCountry: s.hq.country,
  region: s.hq.region,
  capabilities: s.capabilities ?? [],
  distributionRegions: s.distribution ?? [s.hq.region],
  certifications: s.certifications ?? [],
  sourcingNeeds: s.sourcingNeeds,
  businessStage: s.businessStage ?? "untracked",
  updatedAt: `${s.updated}T08:00:00Z`,
  demo: true,
}));

export const LOCATIONS: CompanyLocation[] = seeds.flatMap((s) => {
  const out: CompanyLocation[] = [];
  const layer = hqLayer(s.roles);
  const hqBase = { companyId: s.id, city: s.hq.city, country: s.hq.country, region: s.hq.region, lat: s.hq.lat, lng: s.hq.lng };
  if (layer) out.push({ id: `${s.id}-hq`, layer, label: "Headquarters", ...hqBase });
  (s.sites ?? []).forEach((site, i) =>
    out.push({
      id: `${s.id}-site-${i}`,
      companyId: s.id,
      layer: site.layer,
      label: site.label,
      city: site.place.city,
      country: site.place.country,
      region: site.place.region,
      lat: site.place.lat,
      lng: site.place.lng,
    }),
  );
  return out;
});

export const COUNTRIES_BY_REGION: Record<RegionId, string[]> = (() => {
  const map = {} as Record<RegionId, Set<string>>;
  for (const p of Object.values(PLACES)) {
    (map[p.region] ??= new Set()).add(p.country);
  }
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, [...v].sort()])) as Record<RegionId, string[]>;
})();
