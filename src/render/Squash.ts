import type { Object3D } from "three";

const BOUNCES_PER_SECOND = 4.2;
const DAMPING = 7.5; // 1/s
const MOST = 0.2;

/**
 * Makes the donut look soft: it flattens when it lands and wobbles back.
 * Only the picture changes. The physics still sees a firm donut.
 */
export class Squash {
  private amount = 0;
  private speed = 0;

  /** `force` 0..1. */
  hit(force: number): void {
    this.speed += force * 5.5;
  }

  reset(): void {
    this.amount = 0;
    this.speed = 0;
  }

  /**
   * Scales `object` around its lowest point, `radius` below its centre.
   * @param size 1 = normal, more for a giant donut
   */
  update(dt: number, object: Object3D, radius: number, size = 1): void {
    const stiffness = (Math.PI * 2 * BOUNCES_PER_SECOND) ** 2;
    const steps = Math.max(1, Math.ceil(dt * 240));
    for (let i = 0; i < steps; i++) {
      this.speed += (-stiffness * this.amount - DAMPING * this.speed) * (dt / steps);
      this.amount += this.speed * (dt / steps);
    }
    const flat = Math.max(-MOST, Math.min(MOST, this.amount));
    object.scale.set(1 + flat * 0.45, 1 - flat, 1 + flat * 0.45).multiplyScalar(size);
    object.position.y -= flat * radius;
  }
}
