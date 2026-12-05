import { describe, expect, it } from "vitest";
import { regionShades } from "./FlatMap";

describe("regionShades", () => {
  it("ranks regions with signals into thirds and greys out empty ones", () => {
    const s = regionShades({ "north-america": 9, europe: 6, "east-asia": 4, "south-asia": 2, oceania: 1, "latin-america": 1 });
    expect(s["north-america"].id).toBe("high");
    expect(s.europe.id).toBe("high");
    expect(s["east-asia"].id).toBe("medium");
    expect(s["south-asia"].id).toBe("medium");
    expect(s.oceania.id).toBe("low");
    expect(s["middle-east-africa"].id).toBe("none");
    expect(s["southeast-asia"].id).toBe("none");
  });

  it("gives tied counts the same shade", () => {
    const s = regionShades({ europe: 3, "east-asia": 3, oceania: 3 });
    expect(new Set([s.europe.id, s["east-asia"].id, s.oceania.id]).size).toBe(1);
  });

  it("handles no signals at all", () => {
    expect(Object.values(regionShades({})).every((x) => x.id === "none")).toBe(true);
  });
});
