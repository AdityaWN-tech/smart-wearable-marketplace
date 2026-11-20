import type { Metadata } from "next";
import { Suspense } from "react";
import { PipelineView } from "./PipelineView";

export const metadata: Metadata = { title: "Pipeline · Smart Wearable Marketplace" };

export default function Page() {
  return (
    <Suspense>
      <PipelineView />
    </Suspense>
  );
}
