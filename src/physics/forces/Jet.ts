import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

/** Pushes the donut the way it is going, for a short time. */
export class Jet implements Force {
  private burn = 0;
  private readonly push = new Vector3();

  /** @param acceleration m/s² */
  constructor(private readonly acceleration: number) {}

  get isBurning(): boolean {
    return this.burn > 0;
  }

  /** Lights the jet. It burns at least this long, seconds. */
  light(seconds: number): void {
    this.burn = Math.max(this.burn, seconds);
  }

  apply(body: DonutBody, footing: Footing, dt: number): void {
    if (this.burn <= 0) return;
    this.burn -= dt;
    this.push.copy(body.velocity);
    if (footing.grounded) this.push.addScaledVector(footing.normal, -this.push.dot(footing.normal));
    if (this.push.lengthSq() < 1) this.push.set(0, 0, -1);
    body.applyForce(this.push.setLength(this.acceleration * body.mass), dt);
  }
}
