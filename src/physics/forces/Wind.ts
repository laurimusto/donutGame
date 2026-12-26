import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

export interface WindPlan {
  /** Push to the right, m/s². Below 0 = to the left. */
  side: number;
  /** Push down the street, m/s². */
  along: number;
}

const GUST = 5.2; // s from one gust to the next
/** Less of it reaches a donut that stands on the road. */
const LEE = 0.72;

/** Gusts that come and go in a rhythm, so a player can learn them. */
export class Wind implements Force {
  private time = 0;
  private readonly push = new Vector3();

  constructor(private readonly plan: WindPlan) {}

  /** How strong it blows right now, 0..1. */
  get strength(): number {
    return Math.max(0, Math.sin((this.time / GUST) * Math.PI * 2)) ** 0.7;
  }

  apply(body: DonutBody, footing: Footing, dt: number): void {
    this.time += dt;
    const { side, along } = this.plan;
    const share = this.strength * (footing.grounded ? LEE : 1) * body.mass;
    if (share > 0 && body.speed > 1) body.applyForce(this.push.set(side * share, 0, -along * share), dt);
  }
}
