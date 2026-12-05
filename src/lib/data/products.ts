// Real wearable product lines from the companies in companies.ts. Only stable,
// public facts are recorded: the line name, category and core technologies.
// Model numbers, prices and release dates change often and are not tracked
// here, so they are left empty rather than guessed. Supplier relationships are
// limited to ones the companies announced publicly.
import type { Product, RegionId, Technology, WearableCategory } from "../types";

const GLOBAL: RegionId[] = ["north-america", "europe", "east-asia", "southeast-asia", "south-asia", "oceania", "latin-america", "middle-east-africa"];

function line(
  id: string,
  name: string,
  brandId: string,
  category: WearableCategory,
  technologies: Technology[],
  useCase: string,
  relationships: Product["relationships"] = [],
  regions: RegionId[] = GLOBAL,
): Product {
  return { id, name, brandId, category, stage: "shipping", technologies, specs: {}, relationships, regions, useCase, updatedAt: "2026-12-05T00:00:00Z", demo: false };
}

export const PRODUCTS: Product[] = [
  line("apple-watch", "Apple Watch", "apple", "smartwatch", ["ecg", "ppg", "gps", "nfc", "cellular"], "Health, fitness and notifications"),
  line("airpods", "AirPods", "apple", "smart-audio", ["bluetooth"], "Wireless audio"),
  line("vision-pro", "Apple Vision Pro", "apple", "smart-glasses", ["ar"], "Spatial computing headset"),
  line("garmin-watches", "Garmin sports watches (Forerunner, fēnix, Venu)", "garmin", "smartwatch", ["gps", "ppg", "spo2"], "Running, outdoor and fitness tracking"),
  line("fitbit", "Fitbit trackers", "alphabet", "fitness-band", ["ppg", "bluetooth"], "Everyday fitness and sleep tracking"),
  // Qualcomm announced the Snapdragon W5 platform in Pixel Watch 2 and later.
  line("pixel-watch", "Google Pixel Watch", "alphabet", "smartwatch", ["ppg", "ecg", "gps", "nfc"], "Android smartwatch with Fitbit health features", [{ companyId: "qualcomm", kind: "component-supplier" }]),
  // Qualcomm announced its AR1 Gen 1 platform in Ray-Ban Meta glasses.
  line("ray-ban-meta", "Ray-Ban Meta smart glasses", "meta", "smart-glasses", ["ai", "bluetooth", "optical-modules"], "Camera, audio and AI assistant glasses", [{ companyId: "qualcomm", kind: "component-supplier" }]),
  line("meta-quest", "Meta Quest", "meta", "smart-glasses", ["ar"], "Mixed-reality headset"),
  line("sony-earbuds", "Sony WF/WH-1000X headphones", "sony", "smart-audio", ["bluetooth"], "Noise-cancelling audio"),
  line("amazfit", "Amazfit watches and bands", "zepp", "smartwatch", ["ppg", "spo2", "gps"], "Affordable fitness smartwatches"),
  line("dexcom-cgm", "Dexcom G-series CGM", "dexcom", "health-monitor", ["health-sensors", "bluetooth"], "Continuous glucose monitoring"),
  line("freestyle-libre", "FreeStyle Libre", "abbott", "health-monitor", ["health-sensors", "bluetooth", "nfc"], "Continuous glucose monitoring"),
  line("omnipod", "Omnipod insulin pump", "insulet", "health-monitor", ["health-sensors", "bluetooth"], "Tubeless insulin delivery"),
  line("zio", "Zio ECG monitor", "irhythm", "health-monitor", ["ecg", "health-sensors"], "Ambulatory cardiac monitoring"),
  line("tandem-pumps", "Tandem insulin pumps (t:slim, Mobi)", "tandem", "health-monitor", ["health-sensors", "bluetooth"], "Insulin delivery"),
];
