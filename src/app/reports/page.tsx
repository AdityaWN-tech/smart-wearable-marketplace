import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportsView } from "./ReportsView";

export const metadata: Metadata = { title: "Reports · Smart Wearable Marketplace" };

export default function Page() {
  return (
    <Suspense>
      <ReportsView />
    </Suspense>
  );
}
