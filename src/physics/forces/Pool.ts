import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import { GRAVITY } from "./Gravity";
import type { Force } from "./Force";

const LIQUID_DENSITY = 1000; // coffee is mostly water
const THICKNESS = 3.2; // 1/s
/** How hard the water turns a floating donut flat, N·m per kg. */
const RIGHTING = 10;
/** The coffee is stirred: it flows to the middle, this many m/s for every metre away from it. */
const STIR = 0.45;

/** Coffee: lifts the donut (Archimedes) and slows it down. */
export class Pool implements Force {
  private readonly push = new Vector3();
  private readonly level = new Vector3();
  private touched = false;

  constructor(
    private readonly centre: Vector3,
    private readonly radius: number,
    private readonly gravity = GRAVITY,
  ) {}

  get isTouched(): boolean {
    return this.touched;
  }

  apply(body: DonutBody, _footing: Footing, dt: number): void {
    const { position, velocity, shape, mass } = body;
    if (Math.hypot(position.x - this.centre.x, position.z - this.centre.z) > this.radius) return;
    const upright = 1 - Math.abs(body.axis.y);
    const halfHeight = shape.tubeRadius + shape.ringRadius * upright;
    const under = Math.min(1, Math.max(0, (this.centre.y - position.y + halfHeight) / (2 * halfHeight)));
    if (under <= 0) return;
    this.touched = true;

    this.push.set(0, LIQUID_DENSITY * shape.volume * under * this.gravity, 0);
    this.level.set(this.centre.x - position.x, 0, this.centre.z - position.z).multiplyScalar(STIR).sub(velocity);
    this.push.addScaledVector(this.level, THICKNESS * mass * under);
    body.applyForce(this.push, dt);

    const spinLoss = Math.min(1, 1.5 * under * dt) * shape.transverseInertia(mass);
    body.applyAngularImpulse(this.push.copy(body.angularVelocity).multiplyScalar(-spinLoss));
    // Floating things settle on their flat side.
    this.push.crossVectors(body.axis, this.level.set(0, Math.sign(body.axis.y) || 1, 0));
    body.applyAngularImpulse(this.push.multiplyScalar(RIGHTING * mass * under * dt));
  }
}
