import { Surface } from "../physics/Surface";
import type { LevelPlan } from "./LevelPlan";

/** A theme, and the road that belongs to it. */
export type StreetLook = Pick<LevelPlan, "theme" | "road" | "gravity" | "air">;

/** Looks for generated streets. The moon is not one of them: it has its own gravity. */
export const STREET_LOOKS: readonly StreetLook[] = [
  { theme: "spring", road: Surface.Asphalt },
  { theme: "candy", road: Surface.Chocolate },
  { theme: "winter", road: Surface.Snow },
  { theme: "harbour", road: Surface.Asphalt },
  { theme: "desert", road: Surface.Sand },
  { theme: "autumn", road: Surface.Gravel },
  { theme: "rain", road: Surface.Wet },
  { theme: "night", road: Surface.Asphalt },
  { theme: "lava", road: Surface.Basalt },
];

/** Rough ground needs steeper hills, or nobody would get anywhere. Extra metres down per metre. */
export const helpOn = (road: Surface): number => (road.dragFactor - 1) * 0.03;
