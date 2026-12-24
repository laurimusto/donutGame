import type { PowerUpKind } from "../../level/PowerUpField";
import type { Run } from "../Run";
import type { PowerUp } from "./PowerUp";

export interface RunningPower {
  readonly powerUp: PowerUp;
  /** Time left, 1..0. Stays 1 for a power-up that waits until it is needed. */
  readonly left: number;
}

/** The power-ups that work right now, and how long they still do. */
export class PowerRack {
  private readonly timeLeft = new Map<PowerUp, number>();

  constructor(private readonly run: Run) {}

  get running(): RunningPower[] {
    return [...this.timeLeft].map(([powerUp, left]) => ({
      powerUp,
      left: Number.isFinite(powerUp.seconds) ? left / powerUp.seconds : 1,
    }));
  }

  has(kind: PowerUpKind): boolean {
    return [...this.timeLeft.keys()].some((powerUp) => powerUp.kind === kind);
  }

  /** A second one of the same kind starts the time again. */
  take(powerUp: PowerUp): void {
    powerUp.begin(this.run);
    if (powerUp.seconds > 0) this.timeLeft.set(powerUp, powerUp.seconds);
  }

  pass(seconds: number): void {
    for (const [powerUp, left] of this.timeLeft) {
      this.timeLeft.set(powerUp, left - seconds);
      if (left - seconds <= 0 || powerUp.isUsedUp(this.run)) this.drop(powerUp);
    }
  }

  private drop(powerUp: PowerUp): void {
    this.timeLeft.delete(powerUp);
    powerUp.end(this.run);
  }
}
