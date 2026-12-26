import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

const RECHARGE_TIME = 1.5; // s
/** A tap just before landing still counts. */
const TAP_MEMORY = 0.15; // s

/** The dough squeezes and lets go: the donut jumps. Jelly inside makes it stronger. Needs ground to push on. */
export class JellyHop implements Force {
  private wait = 0;
  private wanted = 0;
  private rest = RECHARGE_TIME;
  private readonly push = new Vector3();

  /** @param liftSpeed upward speed of one hop, m/s */
  constructor(private readonly liftSpeed: number) {}

  /** Makes it ready after this share of the usual time. */
  shortenRest(share: number): void {
    this.rest *= share;
  }

  /** 0 = just used, 1 = ready. */
  get charge(): number {
    return 1 - Math.max(0, this.wait) / this.rest;
  }

  request(): void {
    this.wanted = TAP_MEMORY;
  }

  apply(body: DonutBody, footing: Footing, dt: number): void {
    this.wait -= dt;
    this.wanted -= dt;
    if (this.wanted <= 0 || this.wait > 0 || !footing.grounded) return;
    this.wanted = 0;
    this.wait = this.rest;
    body.applyForce(this.push.copy(footing.normal).multiplyScalar((body.mass * this.liftSpeed) / dt), dt);
  }
}
