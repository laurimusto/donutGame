import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

const PUSH = 16; // m/s²

/** Pushes a donut that gets too slow, so a beginner never stands still. Off until it gets a speed to hold. */
export class HelpingHand implements Force {
  private readonly push = new Vector3();

  /** @param slowest m/s down the street. 0 = no help. */
  constructor(private readonly slowest: number) {}

  apply(body: DonutBody, footing: Footing, dt: number): void {
    const missing = this.slowest + body.velocity.z;
    if (this.slowest === 0 || missing <= 0 || !footing.grounded) return;
    body.applyForce(this.push.set(0, 0, -PUSH * Math.min(1, missing / 1.5) * body.mass), dt);
  }
}
