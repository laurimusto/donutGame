import { Vector3 } from "three";
import { PickupField, type Pickup } from "./PickupField";

/** A golden crumb: a treasure that can be found once. */
export interface CrumbPlan {
  at: number;
  x: number;
  /** Metres from the street to its middle. */
  height: number;
}

export interface Crumb extends Pickup {
  /** 0 for the first one on the street. Saves use it. */
  readonly index: number;
}

/** The golden crumbs of a street. The ones the player already has do not come back. */
export class CrumbField extends PickupField<Crumb> {
  private found: ReadonlySet<number> = new Set();

  constructor(plans: readonly CrumbPlan[], heightAt: (x: number, s: number) => number) {
    super(plans.map(({ at, x, height }, index) => ({ index, position: new Vector3(x, heightAt(x, at) + height, -at), taken: false })));
  }

  /** Takes those away that the player has found before. */
  leaveOut(found: ReadonlySet<number>): void {
    this.found = found;
    this.reset();
  }

  override reset(): void {
    for (const crumb of this.items) crumb.taken = this.found.has(crumb.index);
  }
}
