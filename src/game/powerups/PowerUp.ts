import type { PowerUpKind } from "../../level/PowerUpField";
import type { Run } from "../Run";

/** Something good in a bubble over the road. */
export abstract class PowerUp {
  protected constructor(
    readonly kind: PowerUpKind,
    /** What the player reads when the donut takes it. */
    readonly title: string,
    /** How long it works, in seconds of the physics clock. 0 = all at once. */
    readonly seconds: number,
  ) {}

  /** @param seconds how long it will work this time */
  abstract begin(run: Run, seconds: number): void;

  /** The time is over, or the run is. */
  end(_run: Run): void {}

  /** Some end early, such as a shield that broke. */
  isUsedUp(_run: Run): boolean {
    return false;
  }
}
