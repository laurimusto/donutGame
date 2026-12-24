import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

const PUSH = 18; // m/s², a hard kick that lasts a few metres

/** A patch of road that pushes. */
export interface PushZone {
  contains(x: number, distance: number): boolean;
}

/** Hot caramel arrows on the road. They only work while the donut touches them. */
export class SugarRush<Zone extends PushZone> implements Force {
  private zone: Zone | null = null;
  private readonly push = new Vector3();

  constructor(private readonly zones: readonly Zone[]) {}

  /** The pad under the donut right now. */
  get active(): Zone | null {
    return this.zone;
  }

  apply(body: DonutBody, footing: Footing, dt: number): void {
    const { x, z } = body.position;
    this.zone = footing.grounded ? (this.zones.find((zone) => zone.contains(x, -z)) ?? null) : null;
    if (!this.zone) return;
    this.push.set(0, 0, -1).addScaledVector(footing.normal, footing.normal.z).normalize();
    body.applyForce(this.push.multiplyScalar(PUSH * body.mass), dt);
  }
}
