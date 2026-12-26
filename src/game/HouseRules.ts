import type { PowerUpKind } from "../level/PowerUpField";
import type { Feat } from "./ScoreSheet";

/**
 * Everything about a run that is not about the donut itself. `DonutSpec` has the
 * numbers of the donut. Recipes and twists of a road trip change both.
 */
export class HouseRules {
  /** How hard caramel, icing and espresso push, m/s². */
  padPush = 18;
  icingPush = 3.5;
  espressoPush = 5.5;
  /** Power-ups work this many times longer. */
  powerTime = 1;
  /** Seconds between two feats before the combo ends. */
  comboTime = 2.4;
  /** Points for each coin count this many times. */
  coinWorth = 1;
  /** A slower donut gets a push, m/s. 0 = nobody helps. */
  helpBelow = 0;
  /** The donut never lies down, and jumps over holes by itself when the player does not. */
  staysUp = false;
  /** Power-ups that already work at the launch. */
  readonly headStart: PowerUpKind[] = [];
  private readonly kicks = new Map<Feat, number>();

  /** Speed that the donut wins with a feat, m/s. */
  kickOf(feat: Feat): number {
    return this.kicks.get(feat) ?? 0;
  }

  addKick(feat: Feat, speed: number): void {
    this.kicks.set(feat, this.kickOf(feat) + speed);
  }
}
