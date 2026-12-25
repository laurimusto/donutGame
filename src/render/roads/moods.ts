import { Color } from "three";
import type { RoadMood } from "../../level/BoardPlan";

/** Glaze, boards and arrows: red is risky, mint is safe, purple is luck. */
export const MOOD_TINTS: Readonly<Record<RoadMood, Color>> = {
  risk: new Color("#e02a4c"),
  safe: new Color("#27b592"),
  luck: new Color("#8b4dff"),
};
