import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

/** A patch of road that pushes. */
export interface PushZone {
  contains(x: number, distance: number): boolean;
}

/** Caramel arrows and icing. They only push while the donut touches them. */
export class SugarRush<Zone extends PushZone> implements Force {
  private zone: Zone | null = null;
  private readonly push = new Vector3();

  /**
   * @param acceleration m/s² down the street
   * @param isAbove the donut rolls on a bridge over the patches, so they do not reach it
   */
  constructor(
    private readonly zones: readonly Zone[],
    private readonly acceleration: number,
    private readonly isAbove: () => boolean = () => false,
  ) {}

  /** The patch under the donut right now. */
  get active(): Zone | null {
    return this.zone;
  }

  apply(body: DonutBody, footing: Footing, dt: number): void {
    const { x, z } = body.position;
    this.zone = footing.isRolling && !this.isAbove() ? (this.zones.find((zone) => zone.contains(x, -z)) ?? null) : null;
    if (!this.zone) return;
    this.push.set(0, 0, -1).addScaledVector(footing.normal, footing.normal.z).normalize();
    body.applyForce(this.push.multiplyScalar(this.acceleration * body.mass), dt);
  }
}
