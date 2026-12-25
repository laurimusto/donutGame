import type { Vector3 } from "three";

export interface Pickup {
  readonly position: Vector3;
  taken: boolean;
}

/** Height of the road, or of the floor of a bridge over it. */
export type HeightAt = (x: number, s: number, isUp?: boolean) => number;

/** Things that hang over the road until the donut takes them. */
export class PickupField<Item extends Pickup> {
  constructor(readonly items: readonly Item[]) {}

  /** Takes everything within `reach` metres of the donut centre and returns it. */
  collect(donut: Vector3, reach: number): Item[] {
    return this.items.filter((item) => {
      if (item.taken || Math.abs(item.position.z - donut.z) > reach) return false;
      item.taken = item.position.distanceTo(donut) < reach;
      return item.taken;
    });
  }

  reset(): void {
    for (const item of this.items) item.taken = false;
  }
}
