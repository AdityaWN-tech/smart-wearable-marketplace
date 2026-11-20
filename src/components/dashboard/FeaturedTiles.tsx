"use client";

import { TILES } from "@/lib/tiles";
import { useStore } from "@/lib/store";
import { TileCard } from "./Tiles";

/** The three summary cards directly below the globe (brief §4.3). */
export function FeaturedTiles() {
  const hidden = useStore((s) => s.hiddenTiles);
  const featured = TILES.slice(0, 3).filter((t) => !hidden.includes(t.id));
  if (!featured.length) return null;
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
      {featured.map((t) => (
        <TileCard key={t.id} t={t} featured />
      ))}
    </div>
  );
}
