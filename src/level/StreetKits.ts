import type { StreetKit } from "./StreetSketch";
import type { ThemeId } from "./LevelPlan";

/** Which things stand on the road in each kind of street. */
export const STREET_KITS: Record<ThemeId, StreetKit> = {
  spring: { light: ["cup", "cone"], heavy: ["crate", "milk"], solid: ["van", "hatchback", "hatchback"] },
  winter: { light: ["snowman", "gift", "snowman"], heavy: ["crate", "gift"], solid: ["hatchback", "van", "stall"] },
  harbour: { light: ["cone", "cup"], heavy: ["barrel", "crate"], solid: ["boat", "van", "boat"] },
  autumn: { light: ["pumpkin", "pumpkin", "cone"], heavy: ["crate", "milk"], solid: ["bale", "bale", "hatchback"] },
  candy: { light: ["gumdrop", "gumdrop", "popcorn"], heavy: ["gift", "crate"], solid: ["cupcake", "cupcake", "stall"] },
  desert: { light: ["cactus", "cactus", "cone"], heavy: ["barrel", "crate"], solid: ["rock", "rock", "van"] },
  rain: { light: ["cone", "cup"], heavy: ["crate", "milk"], solid: ["hatchback", "van", "hatchback"] },
  lava: { light: ["cup", "cone"], heavy: ["barrel", "crate"], solid: ["rock"] },
  moon: { light: ["cone", "cup"], heavy: ["crate", "barrel"], solid: ["cheese", "rock", "cheese"], waffles: 0.55 },
  night: { light: ["popcorn", "cup", "popcorn"], heavy: ["gift", "crate"], solid: ["stall", "hatchback", "van"] },
};
