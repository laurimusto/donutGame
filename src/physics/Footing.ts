import { Vector3 } from "three";
import { Surface } from "./Surface";

/** What is under the donut right now. */
export class Footing {
  grounded = false;
  /** Seconds since the donut last touched the ground. */
  airTime = 0;
  /** How fast the dough slides over the ground, m/s. */
  slipSpeed = 0;
  surface: Surface = Surface.Asphalt;
  readonly normal = new Vector3(0, 1, 0);
}
