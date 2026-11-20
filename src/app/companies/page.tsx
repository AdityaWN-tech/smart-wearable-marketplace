import type { Metadata } from "next";
import { Suspense } from "react";
import { CompaniesView } from "./CompaniesView";

export const metadata: Metadata = { title: "Companies · Smart Wearable Marketplace" };

export default function Page() {
  return (
    <Suspense>
      <CompaniesView />
    </Suspense>
  );
}
