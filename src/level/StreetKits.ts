import type { StreetKit } from "./StreetSketch";
import type { ThemeId } from "./LevelPlan";

/** Which things stand on the road in each kind of street. */
export const STREET_KITS: Record<ThemeId, StreetKit> = {
  spring: { flyers: ["bee"], light: ["cup", "cone"], heavy: ["crate", "milk"], solid: ["van", "hatchback", "hatchback"], pavement: ["planter"], cars: ["hatchback", "van", "hatchback"] },
  winter: { flyers: ["snowball"], light: ["snowman", "gift", "snowman"], heavy: ["crate", "gift"], solid: ["hatchback", "van", "stall"], pavement: ["planter"], cars: ["hatchback"] },
  harbour: { flyers: ["gull"], light: ["cone", "cup"], heavy: ["barrel", "crate"], solid: ["boat", "van", "boat"], pavement: ["planter"], cars: ["van", "hatchback"] },
  autumn: { flyers: ["bee", "tumbleweed"], light: ["pumpkin", "pumpkin", "cone"], heavy: ["crate", "milk"], solid: ["bale", "bale", "hatchback"], pavement: ["bale"], cars: ["hatchback", "van"] },
  candy: { flyers: ["pendulum", "bee"], light: ["gumdrop", "gumdrop", "popcorn"], heavy: ["gift", "crate"], solid: ["cupcake", "cupcake", "stall"], pavement: ["cupcake"] },
  desert: { flyers: ["tumbleweed"], light: ["cactus", "cactus", "cone"], heavy: ["barrel", "crate"], solid: ["rock", "rock", "van"], pavement: ["rock"], cars: ["van", "hatchback"] },
  rain: { flyers: ["storm"], light: ["cone", "cup"], heavy: ["crate", "milk"], solid: ["hatchback", "van", "hatchback"], pavement: ["planter"], cars: ["hatchback", "van"] },
  lava: { flyers: ["pendulum"], light: ["cup", "cone"], heavy: ["barrel", "crate"], solid: ["rock"], pavement: ["rock"], isHot: true },
  moon: { flyers: ["ufo"], light: ["cone", "cup"], heavy: ["crate", "barrel"], solid: ["cheese", "rock", "cheese"], pavement: ["cheese", "rock"], waffles: 0.55 },
  beach: { flyers: ["gull"], light: ["cone", "popcorn", "cup"], heavy: ["barrel", "crate"], solid: ["boat", "stall", "rock"], pavement: ["rock"], cars: ["hatchback"] },
  ice: { flyers: ["snowball", "ghost"], light: ["snowman", "gift", "snowman"], heavy: ["barrel", "crate"], solid: ["rock", "boat", "hatchback"], pavement: ["rock"] },
  fog: { flyers: ["ghost"], light: ["pumpkin", "cone"], heavy: ["milk", "crate"], solid: ["hatchback", "van", "rock"], pavement: ["rock"], cars: ["van", "hatchback"] },
  dream: { flyers: ["ufo", "pendulum"], light: ["gumdrop", "popcorn", "gumdrop"], heavy: ["milk", "gift"], solid: ["cheese", "cupcake", "cheese"], pavement: ["cupcake", "cheese"], waffles: 0.6 },
  night: { flyers: ["pendulum", "ghost"], light: ["popcorn", "cup", "popcorn"], heavy: ["gift", "crate"], solid: ["stall", "hatchback", "van"], pavement: ["planter"], cars: ["hatchback", "van"] },
  toys: { flyers: ["pendulum", "bee"], light: ["gumdrop", "cone", "cup"], heavy: ["gift", "crate"], solid: ["brick", "brick", "hatchback"], pavement: ["brick"], cars: ["hatchback", "van"] },
  neon: { flyers: ["ufo", "ghost"], light: ["cone", "popcorn", "cup"], heavy: ["crate", "gift"], solid: ["cabinet", "cabinet", "hatchback"], pavement: ["cabinet"], cars: ["hatchback"] },
  sky: { flyers: ["storm", "gull", "ufo"], light: ["gumdrop", "cup"], heavy: ["milk", "gift"], solid: ["cupcake", "rock"], pavement: ["cupcake"] },
};
