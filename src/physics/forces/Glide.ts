import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

const UP = new Vector3(0, 1, 0);
const SLOWEST = 4; // m/s

/**
 * A donut that leans in the wind drifts to its side, like a frisbee. It is weak, but
 * it gives the player a say in where a long flight ends.
 */
export class Glide implements Force {
  private readonly side = new Vector3();

  /**
   * @param steering who leans the donut, -1..1
   * @param strength m/s², with the finger all the way to one side
   */
  constructor(
    private readonly steering: { readonly steer: number },
    private readonly strength = 3,
  ) {}

  apply(body: DonutBody, footing: Footing, dt: number): void {
    if (footing.grounded || this.steering.steer === 0) return;
    this.side.copy(body.velocity).setY(0);
    const speed = this.side.length();
    if (speed < SLOWEST) return;
    this.side.cross(UP).multiplyScalar((this.steering.steer * this.strength * body.mass) / speed);
    body.applyForce(this.side, dt);
  }
}
