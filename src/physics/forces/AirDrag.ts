import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

const AIR_DENSITY = 1.2; // kg/m³

/** F = ½ · ρ · Cd · A · v². A donut flying face-first catches more wind. */
export class AirDrag implements Force {
  private readonly push = new Vector3();

  constructor(private readonly dragCoefficient: number) {}

  apply(body: DonutBody, _footing: Footing, dt: number): void {
    const speed = body.speed;
    if (speed < 0.01) return;
    body.applyForce(this.push.copy(body.velocity).multiplyScalar(-this.force(body, speed) / speed), dt);
  }

  lostPower(body: DonutBody): number {
    const speed = body.speed;
    return speed < 0.01 ? 0 : this.force(body, speed) * speed;
  }

  private force(body: DonutBody, speed: number): number {
    const faceOn = Math.abs(body.velocity.dot(body.axis)) / speed;
    const { edgeArea, faceArea } = body.shape;
    const area = edgeArea + (faceArea - edgeArea) * faceOn;
    return 0.5 * AIR_DENSITY * this.dragCoefficient * area * speed * speed;
  }
}
