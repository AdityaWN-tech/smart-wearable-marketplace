import { GlobeCard } from "@/components/globe/GlobeCard";
import { RightRail } from "@/components/dashboard/RightRail";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { FeaturedTiles } from "@/components/dashboard/FeaturedTiles";
import { TileDrawer, TileGrid } from "@/components/dashboard/Tiles";

export default function OverviewPage() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[290px_minmax(0,1fr)_340px] 2xl:grid-cols-[300px_minmax(0,1fr)_360px]">
      <Sidebar />
      <div className="min-w-0">
        <h1 className="sr-only">Overview — Smart Wearable Technology Marketplace</h1>
        <GlobeCard />
        <FeaturedTiles />
        <TileGrid />
      </div>
      <RightRail />
      <TileDrawer />
    </div>
  );
}
