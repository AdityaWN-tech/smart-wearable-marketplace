import { GlobeCard } from "@/components/globe/GlobeCard";
import { RightRail } from "@/components/dashboard/RightRail";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { FeaturedTiles } from "@/components/dashboard/FeaturedTiles";
import { InsightWidgets } from "@/components/dashboard/InsightWidgets";
import { TileDrawer, TileGrid } from "@/components/dashboard/Tiles";

export default function OverviewPage() {
  return (
    <>
      <h1 className="sr-only">Overview — Smart Wearable Technology Marketplace</h1>
      {/* Full-width globe hero, then live-style widgets, then the working grid. */}
      <GlobeCard />
      <InsightWidgets />
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[290px_minmax(0,1fr)_340px] 2xl:grid-cols-[300px_minmax(0,1fr)_360px]">
        <Sidebar />
        <div className="min-w-0">
          <FeaturedTiles />
          <TileGrid />
        </div>
        <RightRail />
        <TileDrawer />
      </div>
    </>
  );
}
