import type { StreetKit } from "./StreetSketch";
import type { ThemeId } from "./LevelPlan";

/** Which things stand on the road in each kind of street. */
export const STREET_KITS: Record<ThemeId, StreetKit> = {
  spring: { light: ["cup", "cone"], heavy: ["crate", "milk"], solid: ["van", "hatchback", "hatchback"] },
  winter: { light: ["snowman", "gift", "snowman"], heavy: ["crate", "gift"], solid: ["hatchback", "van", "stall"] },
  harbour: { light: ["cone", "cup"], heavy: ["barrel", "crate"], solid: ["boat", "van", "boat"] },
  autumn: { light: ["pumpkin", "pumpkin", "cone"], heavy: ["crate", "milk"], solid: ["bale", "bale", "hatchback"] },
  night: { light: ["popcorn", "cup", "popcorn"], heavy: ["gift", "crate"], solid: ["stall", "hatchback", "van"] },
};
