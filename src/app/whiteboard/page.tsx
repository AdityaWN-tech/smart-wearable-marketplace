import type { Metadata } from "next";
import { Suspense } from "react";
import { WhiteboardView } from "./WhiteboardView";

export const metadata: Metadata = { title: "Whiteboard · Smart Wearable Marketplace" };

export default function Page() {
  return (
    <Suspense>
      <WhiteboardView />
    </Suspense>
  );
}
