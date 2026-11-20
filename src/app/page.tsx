import { GlobeCard } from "@/components/globe/GlobeCard";
import { InsightWidgets } from "@/components/dashboard/InsightWidgets";
import { MinimisedDock, PanelArea } from "@/components/dashboard/Panels";
import { TileDrawer } from "@/components/dashboard/Tiles";

// Terminal layout: full-width "Global situation" globe, a row of widgets,
// open panels, and a sticky dock holding every minimised panel.
export default function OverviewPage() {
  return (
    <>
      <h1 className="sr-only">Overview — Smart Wearable Technology Marketplace</h1>
      <GlobeCard />
      <InsightWidgets />
      <PanelArea />
      <MinimisedDock />
      <TileDrawer />
    </>
  );
}
