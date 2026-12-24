import { Vector3 } from "three";
import { PickupField, type Pickup } from "./PickupField";

/** What can hang in a bubble over the road. */
export const POWER_UP_KINDS = ["espresso", "magnet", "shield", "giant", "bounce", "double"] as const;
export type PowerUpKind = (typeof POWER_UP_KINDS)[number];

export interface PowerUpPlan {
  kind: PowerUpKind;
  at: number;
  x: number;
}

export interface Bubble extends Pickup {
  readonly kind: PowerUpKind;
}

/** The power-ups of a street. */
export class PowerUpField extends PickupField<Bubble> {
  static readonly HEIGHT = 0.95; // m, from the road to the middle of the bubble

  constructor(plans: readonly PowerUpPlan[], heightAt: (x: number, s: number) => number) {
    super(plans.map(({ kind, at, x }) => ({ kind, position: new Vector3(x, heightAt(x, at) + PowerUpField.HEIGHT, -at), taken: false })));
  }
}
