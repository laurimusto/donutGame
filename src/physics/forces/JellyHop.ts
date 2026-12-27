import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

const RECHARGE_TIME = 1.5; // s
/** A tap just before landing still counts. */
const TAP_MEMORY = 0.15; // s
/** So does one just after the ground is gone. A lumpy donut is in the air for a moment all the time. */
const GROUND_MEMORY = 0.2; // s

/** The dough squeezes and lets go: the donut jumps. Jelly inside makes it stronger. Needs ground to push on. */
export class JellyHop implements Force {
  private wait = 0;
  private wanted = 0;
  private airborne = Infinity;
  private readonly up = new Vector3(0, 1, 0);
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
    if (footing.grounded) {
      this.airborne = 0;
      this.up.copy(footing.normal);
    } else {
      this.airborne += dt;
    }
    if (this.wanted <= 0 || this.wait > 0 || this.airborne > GROUND_MEMORY) return;
    this.wanted = 0;
    this.wait = this.rest;
    const sinking = footing.grounded ? 0 : Math.max(0, -body.velocity.dot(this.up));
    body.applyForce(this.push.copy(this.up).multiplyScalar((body.mass * (this.liftSpeed + sinking)) / dt), dt);
  }
}
