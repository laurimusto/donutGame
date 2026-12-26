import { MathUtils, Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

/** Below this speed (m/s) nobody holds the donut up: it wobbles and falls. */
const FADE_START = 1.4;
const FADE_END = 4.5;
/** How quickly the donut follows the finger, seconds. */
const RESPONSE = 0.09;
const MAX_LEAN = 0.42; // rad
const MAX_TORQUE_PER_KG = 45;
const SELF_ALIGN = 2.6; // 1/s

/**
 * The only "game" force. It turns and leans the donut like a rider would.
 *
 * It never pushes sideways. The road does that through friction, so a slippery
 * donut really does steer worse.
 */
export class SteeringAssist implements Force {
  private wish = 0;
  private lean = 0;

  private readonly right = new Vector3();
  private readonly heading = new Vector3();
  private readonly travel = new Vector3();
  private readonly target = new Vector3();
  private readonly turn = new Vector3();

  /** @param authority sideways acceleration the steering asks for, m/s² */
  constructor(private authority: number) {}

  /** Makes the steering this many times sharper. */
  sharpen(times: number): void {
    this.authority *= times;
  }

  /** Sideways acceleration at full steering, m/s². */
  get power(): number {
    return this.authority;
  }

  /** -1 = full left, 1 = full right. */
  set steer(value: number) {
    this.wish = MathUtils.clamp(value, -1, 1);
  }

  get steer(): number {
    return this.wish;
  }

  apply(body: DonutBody, footing: Footing, dt: number): void {
    const up = footing.normal;
    this.travel.copy(body.velocity).addScaledVector(up, -body.velocity.dot(up));
    const speed = this.travel.length();
    const { isRolling } = footing;
    const strength = MathUtils.smoothstep(speed, FADE_START, FADE_END) * (isRolling ? 1 : 0.35);
    if (strength <= 0) return;
    this.travel.divideScalar(speed);

    this.right.copy(body.axis);
    this.heading.crossVectors(up, this.right);
    if (this.heading.dot(this.travel) < 0) {
      this.right.negate();
      this.heading.negate();
    }
    if (this.heading.lengthSq() < 0.02) this.heading.copy(this.travel);
    this.heading.normalize();

    const yaw = this.yawStep(up, speed, isRolling);
    this.heading.applyAxisAngle(up, yaw);

    const leanGoal = isRolling ? this.wish * MAX_LEAN : 0;
    this.lean += (leanGoal - this.lean) * Math.min(1, dt / 0.12);
    this.target
      .crossVectors(this.heading, up)
      .multiplyScalar(Math.cos(this.lean))
      .addScaledVector(up, -Math.sin(this.lean));

    this.turnAxisTo(body, strength, dt);
  }

  private yawStep(up: Vector3, speed: number, isRolling: boolean): number {
    const slipAngle = Math.atan2(this.turn.crossVectors(this.travel, this.heading).dot(up), this.travel.dot(this.heading));
    const wanted = isRolling ? (-this.wish * this.authority) / Math.max(speed, 5) : 0;
    return (wanted - slipAngle * SELF_ALIGN) * RESPONSE;
  }

  private turnAxisTo(body: DonutBody, strength: number, dt: number): void {
    this.turn.crossVectors(this.right, this.target).divideScalar(RESPONSE);
    const spin = body.angularVelocity;
    this.turn.sub(spin).addScaledVector(body.axis, spin.dot(body.axis));
    this.turn.multiplyScalar(body.shape.transverseInertia(body.mass) * strength);
    body.applyAngularImpulse(this.turn.clampLength(0, MAX_TORQUE_PER_KG * body.mass * dt * strength));
  }
}
