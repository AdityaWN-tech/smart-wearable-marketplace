import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductsView } from "./ProductsView";

export const metadata: Metadata = { title: "Products · Smart Wearable Marketplace" };

export default function Page() {
  return (
    <Suspense>
      <ProductsView />
    </Suspense>
  );
}
