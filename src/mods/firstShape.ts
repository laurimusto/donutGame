import { Outline } from "../physics/Outline";

/** How the donut comes out of the pan: more like a potato. Everybody starts with this one. */
export const FIRST_SHAPE = Outline.from(
  (angle) => 1 + 0.052 * Math.cos(2 * angle + 0.4) + 0.034 * Math.cos(3 * angle - 1.1) + 0.014 * Math.cos(5 * angle + 2),
);
