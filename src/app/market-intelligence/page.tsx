import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketIntelligence } from "./MarketIntelligence";

export const metadata: Metadata = { title: "Market Intelligence · Smart Wearable Marketplace" };

export default function Page() {
  return (
    <Suspense>
      <MarketIntelligence />
    </Suspense>
  );
}
