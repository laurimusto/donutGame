import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";
import { GRAVITY } from "./Gravity";

const SPARE_HEIGHT = 0.3; // m
const SLOWEST = 5; // m/s
/** Share of the speed that is left when the shield takes the crash. */
const SHIELD_KEEPS = 0.95;

/**
 * A crispy crust does not stop at a car. The donut bounces straight up,
 * and goes on over the roof as soon as it is high enough.
 */
export class CrustBounce implements Force {
  /** A shield takes the next crash, so the crust does not have to. */
  isShielded = false;
  private clearHeight: number | null = null;
  private onward = 0;
  private readonly motion = new Vector3();
  private readonly spin = new Vector3();

  constructor(
    private savesLeft: number,
    /** Share of the speed that is left after a crash. */
    private readonly keeps: number,
    private readonly gravity = GRAVITY,
  ) {}

  get saves(): number {
    return this.savesLeft;
  }

  /** Call right after a crash. Returns true when the crust saved the donut. */
  catch(body: DonutBody, speedBefore: number, roofHeight: number): boolean {
    if (this.clearHeight !== null || (this.savesLeft <= 0 && !this.isShielded)) return false;
    if (!this.isShielded) this.savesLeft--;
    this.onward = Math.max(SLOWEST, speedBefore * (this.isShielded ? SHIELD_KEEPS : this.keeps));
    this.isShielded = false;
    this.clearHeight = roofHeight + body.shape.outerRadius;
    const climb = Math.max(0.5, this.clearHeight + SPARE_HEIGHT - body.position.y);
    body.reset(body.position);
    this.move(body, 1.5, Math.sqrt(2 * this.gravity * climb));
    return true;
  }

  apply(body: DonutBody, _footing: Footing, _dt: number): void {
    if (this.clearHeight === null) return;
    const isHighEnough = body.position.y > this.clearHeight;
    if (!isHighEnough && body.velocity.y > 0) return;
    this.clearHeight = null;
    this.move(body, this.onward, Math.max(1, body.velocity.y));
  }

  /** Upright and rolling, `forward` m/s down the street. */
  private move(body: DonutBody, forward: number, up: number): void {
    this.motion.set(0, up, -forward);
    this.spin.set(-forward / body.shape.outerRadius, 0, 0);
    body.setMotion(this.motion, this.spin);
  }
}
