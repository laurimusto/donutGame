import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

const RECHARGE_TIME = 2.2; // s
/** A tap just before landing still counts. */
const TAP_MEMORY = 0.15; // s

/** The jelly squeezes and lets go: the donut hops. Needs ground to push on. */
export class JellyHop implements Force {
  private wait = 0;
  private wanted = 0;
  private readonly push = new Vector3();

  /** @param liftSpeed upward speed of one hop, m/s. 0 = no jelly. */
  constructor(private readonly liftSpeed: number) {}

  get isAvailable(): boolean {
    return this.liftSpeed > 0;
  }

  /** 0 = just used, 1 = ready. */
  get charge(): number {
    return 1 - Math.max(0, this.wait) / RECHARGE_TIME;
  }

  request(): void {
    if (this.isAvailable) this.wanted = TAP_MEMORY;
  }

  apply(body: DonutBody, footing: Footing, dt: number): void {
    this.wait -= dt;
    this.wanted -= dt;
    if (this.wanted <= 0 || this.wait > 0 || !footing.grounded) return;
    this.wanted = 0;
    this.wait = RECHARGE_TIME;
    body.applyForce(this.push.copy(footing.normal).multiplyScalar((body.mass * this.liftSpeed) / dt), dt);
  }
}
