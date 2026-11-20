// DEMO DATA — fictional industry calendar. Event names, dates and cities are
// illustrative samples timed relative to DATASET_AS_OF; they are not real
// trade-show dates or regulatory deadlines.
import { DATASET_AS_OF } from "./signals";

export type CalendarEventType = "trade-show" | "standard" | "regulation" | "launch-window" | "procurement";

export interface CalendarEvent {
  id: string;
  type: CalendarEventType;
  title: string;
  start: string; // ISO date
  end: string; // ISO date
  location: string;
  note: string;
  demo: true;
}

export const EVENT_TYPE_META: Record<CalendarEventType, { label: string; color: string }> = {
  "trade-show": { label: "Trade show", color: "#168DE2" },
  standard: { label: "Standard", color: "#7A5AF8" },
  regulation: { label: "Regulation", color: "#D9822B" },
  "launch-window": { label: "Launch window", color: "#16A879" },
  procurement: { label: "Procurement", color: "#0E7490" },
};

const day = (offset: number) => new Date(Date.parse(DATASET_AS_OF) + offset * 86400_000).toISOString().slice(0, 10);

const E = (id: string, type: CalendarEventType, title: string, from: number, len: number, location: string, note: string): CalendarEvent => ({
  id,
  type,
  title,
  start: day(from),
  end: day(from + len),
  location,
  note,
  demo: true,
});

export const CALENDAR_EVENTS: CalendarEvent[] = [
  E("ev-01", "regulation", "Demo regulator: wearable health-data guidance comment period closes", -9, 16, "Online", "Draft guidance on consent and retention of biometric data from consumer wearables (fictional)."),
  E("ev-02", "trade-show", "Demo Wearables Expo — Winter", 12, 3, "Las Vegas, US", "Large consumer-electronics floor with a wearables hall; good for retail buyer meetings (fictional event)."),
  E("ev-03", "standard", "Demo battery-labelling standard takes effect for trackers", 18, 0, "EU", "Sample deadline for revised battery and recycling labels on small wearables."),
  E("ev-04", "procurement", "CareWell remote-monitoring RFQ — responses due", 22, 0, "United States", "Linked to the CareWell RFQ demo signal; 12k devices, clinical validation required."),
  E("ev-05", "trade-show", "Demo MedTech Wearables Summit", 31, 2, "Düsseldorf, DE", "Clinical-grade wearables, regulatory track and hospital procurement panels (fictional)."),
  E("ev-06", "launch-window", "Smart-ring holiday launch window closes", 36, 0, "Global", "Typical cut-off for ring SKUs to reach retail shelves before seasonal demand (illustrative)."),
  E("ev-07", "standard", "Demo BLE health-profile interoperability plugfest", 45, 3, "Taipei, TW", "Interoperability testing for heart-rate and SpO2 profiles across chipset vendors (fictional)."),
  E("ev-08", "trade-show", "Demo Asia Sourcing Fair — Wearables & IoT", 58, 4, "Shenzhen, CN", "ODM/OEM sourcing; manufacturer and component-supplier meetings (fictional event)."),
  E("ev-09", "regulation", "Demo SAR testing update for head-worn devices", 66, 0, "Global", "Sample update to radio-exposure testing for smart glasses and hearables."),
  E("ev-10", "trade-show", "Demo Sports Tech Week", 80, 3, "Barcelona, ES", "Fitness bands, smart apparel and athlete-performance wearables (fictional)."),
  E("ev-11", "procurement", "Demo enterprise safety-wearables tender opens", 92, 30, "Gulf region", "Lone-worker and site-safety wearables for construction (fictional tender)."),
];
