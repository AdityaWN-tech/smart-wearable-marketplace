// Real, publicly listed companies with a wearable-technology business line.
// Client-safe: no secrets here. Quotes are fetched server-side (see finnhub.ts).

export type TickerGroup = "brands" | "health" | "components";

export interface Ticker {
  symbol: string;
  name: string;
  group: TickerGroup;
  wearable: string; // why it is relevant to wearables
}

export const TICKER_GROUPS: { id: TickerGroup; label: string }[] = [
  { id: "brands", label: "Brands & platforms" },
  { id: "health", label: "Health & medical" },
  { id: "components", label: "Components" },
];

export const TICKERS: Ticker[] = [
  { symbol: "AAPL", name: "Apple", group: "brands", wearable: "Apple Watch, AirPods, Vision Pro" },
  { symbol: "GRMN", name: "Garmin", group: "brands", wearable: "GPS sports & fitness watches" },
  { symbol: "GOOGL", name: "Alphabet", group: "brands", wearable: "Fitbit, Pixel Watch" },
  { symbol: "META", name: "Meta Platforms", group: "brands", wearable: "Smart glasses, Quest headsets" },
  { symbol: "SONY", name: "Sony Group", group: "brands", wearable: "Headphones, earbuds" },
  { symbol: "ZEPP", name: "Zepp Health", group: "brands", wearable: "Amazfit watches and bands" },
  { symbol: "DXCM", name: "Dexcom", group: "health", wearable: "Continuous glucose monitors" },
  { symbol: "ABT", name: "Abbott", group: "health", wearable: "FreeStyle Libre CGM" },
  { symbol: "PODD", name: "Insulet", group: "health", wearable: "Omnipod wearable insulin pump" },
  { symbol: "IRTC", name: "iRhythm", group: "health", wearable: "Zio wearable ECG patch" },
  { symbol: "TNDM", name: "Tandem Diabetes Care", group: "health", wearable: "Wearable insulin pumps" },
  { symbol: "QCOM", name: "Qualcomm", group: "components", wearable: "Wearable SoCs and connectivity" },
  { symbol: "NXPI", name: "NXP Semiconductors", group: "components", wearable: "Low-power MCUs, NFC" },
  { symbol: "STM", name: "STMicroelectronics", group: "components", wearable: "MEMS sensors, MCUs" },
  { symbol: "ADI", name: "Analog Devices", group: "components", wearable: "Biosensing front-ends" },
  { symbol: "SWKS", name: "Skyworks", group: "components", wearable: "RF front-end modules" },
];

export interface Quote {
  symbol: string;
  price: number;
  change: number;
  changePct: number;
  open: number;
  high: number;
  low: number;
  prevClose: number;
  time: number; // unix seconds of the last trade/quote
}

export interface MarketSnapshot {
  configured: boolean;
  provider: "Finnhub";
  fetchedAt: string;
  market: { isOpen: boolean | null; session: string | null };
  quotes: Quote[];
  failed: string[]; // symbols that could not be fetched
}
