import type { StreetKit } from "./StreetSketch";
import type { ThemeId } from "./LevelPlan";

/** Which things stand on the road in each kind of street. */
export const STREET_KITS: Record<ThemeId, StreetKit> = {
  spring: { light: ["cup", "cone"], heavy: ["crate", "milk"], solid: ["van", "hatchback", "hatchback"], pavement: ["planter"], cars: ["hatchback", "van", "hatchback"] },
  winter: { light: ["snowman", "gift", "snowman"], heavy: ["crate", "gift"], solid: ["hatchback", "van", "stall"], pavement: ["planter"], cars: ["hatchback"] },
  harbour: { light: ["cone", "cup"], heavy: ["barrel", "crate"], solid: ["boat", "van", "boat"], pavement: ["planter"], cars: ["van", "hatchback"] },
  autumn: { light: ["pumpkin", "pumpkin", "cone"], heavy: ["crate", "milk"], solid: ["bale", "bale", "hatchback"], pavement: ["bale"], cars: ["hatchback", "van"] },
  candy: { light: ["gumdrop", "gumdrop", "popcorn"], heavy: ["gift", "crate"], solid: ["cupcake", "cupcake", "stall"], pavement: ["cupcake"] },
  desert: { light: ["cactus", "cactus", "cone"], heavy: ["barrel", "crate"], solid: ["rock", "rock", "van"], pavement: ["rock"], cars: ["van", "hatchback"] },
  rain: { light: ["cone", "cup"], heavy: ["crate", "milk"], solid: ["hatchback", "van", "hatchback"], pavement: ["planter"], cars: ["hatchback", "van"] },
  lava: { light: ["cup", "cone"], heavy: ["barrel", "crate"], solid: ["rock"], pavement: ["rock"] },
  moon: { light: ["cone", "cup"], heavy: ["crate", "barrel"], solid: ["cheese", "rock", "cheese"], pavement: ["cheese", "rock"], waffles: 0.55 },
  night: { light: ["popcorn", "cup", "popcorn"], heavy: ["gift", "crate"], solid: ["stall", "hatchback", "van"], pavement: ["planter"], cars: ["hatchback", "van"] },
};
