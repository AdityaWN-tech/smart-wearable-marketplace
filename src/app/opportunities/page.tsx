import type { Metadata } from "next";
import { Suspense } from "react";
import { OpportunitiesView } from "./OpportunitiesView";

export const metadata: Metadata = { title: "Opportunities · Smart Wearable Marketplace" };

export default function Page() {
  return (
    <Suspense>
      <OpportunitiesView />
    </Suspense>
  );
}
