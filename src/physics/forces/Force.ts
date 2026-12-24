import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";

/** Anything that pushes the donut without touching the solver. */
export interface Force {
  apply(body: DonutBody, footing: Footing, dt: number): void;
  /** Energy this force takes away each second, in watts. Only for the wind. */
  lostPower?(body: DonutBody): number;
}
