import { Vector3 } from "three";
import { Surface } from "./Surface";

const SMALL_HOP = 0.3; // s

/** What is under the donut right now. */
export class Footing {
  grounded = false;
  /** Seconds since the donut last touched the ground. */
  airTime = 0;
  /** On the road, or in one of the small hops that a lumpy donut does all the time. */
  get isRolling(): boolean {
    return this.airTime < SMALL_HOP;
  }

  /** How fast the dough slides over the ground, m/s. */
  slipSpeed = 0;
  surface: Surface = Surface.Asphalt;
  readonly normal = new Vector3(0, 1, 0);
}
