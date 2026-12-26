import { Vector3 } from "three";
import { PickupField, type HeightAt, type Pickup } from "./PickupField";

/** What can hang in a bubble over the road. */
export const POWER_UP_KINDS = ["espresso", "magnet", "shield", "giant", "bounce", "double"] as const;
export type PowerUpKind = (typeof POWER_UP_KINDS)[number];

export interface PowerUpPlan {
  kind: PowerUpKind;
  at: number;
  x: number;
  /** On the upper floor of a bridge. */
  isUp?: boolean;
}

export interface Bubble extends Pickup {
  kind: PowerUpKind;
}

/** The power-ups of a street. */
export class PowerUpField extends PickupField<Bubble> {
  private readonly own: readonly Bubble[];
  private readonly mix: readonly PowerUpKind[];
  static readonly HEIGHT = 0.95; // m, from the road to the middle of the bubble

  /** @param more bubbles that belong to something else, such as a lucky gate */
  constructor(plans: readonly PowerUpPlan[], heightAt: HeightAt, more: readonly Bubble[] = []) {
    const bubbles: Bubble[] = plans.map(({ kind, at, x, isUp }) => ({ kind, position: new Vector3(x, heightAt(x, at, isUp) + PowerUpField.HEIGHT, -at), taken: false }));
    super([...bubbles, ...more]);
    this.own = bubbles;
    this.mix = bubbles.map(({ kind }) => kind);
  }

  /** Something else hangs in every bubble, but the street keeps the same mix. */
  shuffle(random: () => number): void {
    const { own } = this;
    own.forEach((bubble, i) => (bubble.kind = this.mix[i]!));
    for (let i = own.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [own[i]!.kind, own[j]!.kind] = [own[j]!.kind, own[i]!.kind];
    }
  }
}
