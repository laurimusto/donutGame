import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

const BURN_TIME = 0.9; // s

/** A shaken soda bottle in the hole. Each charge pushes for almost a second. */
export class FizzJet implements Force {
  private burn = 0;
  private readonly push = new Vector3();

  constructor(
    private chargesLeft: number,
    private readonly thrust: number,
  ) {}

  get charges(): number {
    return this.chargesLeft;
  }

  get isBurning(): boolean {
    return this.burn > 0;
  }

  fire(): boolean {
    if (this.chargesLeft <= 0 || this.isBurning) return false;
    this.chargesLeft--;
    this.burn = BURN_TIME;
    return true;
  }

  apply(body: DonutBody, footing: Footing, dt: number): void {
    if (this.burn <= 0) return;
    this.burn -= dt;
    this.push.copy(body.velocity);
    if (footing.grounded) this.push.addScaledVector(footing.normal, -this.push.dot(footing.normal));
    if (this.push.lengthSq() < 1) this.push.set(0, 0, -1);
    body.applyForce(this.push.setLength(this.thrust), dt);
  }
}
