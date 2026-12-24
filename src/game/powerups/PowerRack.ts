import type { PowerUpKind } from "../../level/PowerUpField";
import type { Run } from "../Run";
import type { PowerUp } from "./PowerUp";

export interface RunningPower {
  readonly powerUp: PowerUp;
  /** Time left, 1..0. Stays 1 for a power-up that waits until it is needed. */
  readonly left: number;
}

interface Timer {
  total: number;
  left: number;
}

/** The power-ups that work right now, and how long they still do. */
export class PowerRack {
  private readonly timers = new Map<PowerUp, Timer>();

  /** @param stretch power-ups work this many times longer */
  constructor(
    private readonly run: Run,
    private readonly stretch = 1,
  ) {}

  get running(): RunningPower[] {
    return [...this.timers].map(([powerUp, { left, total }]) => ({ powerUp, left: Number.isFinite(total) ? left / total : 1 }));
  }

  has(kind: PowerUpKind): boolean {
    return [...this.timers.keys()].some((powerUp) => powerUp.kind === kind);
  }

  /** A second one of the same kind starts the time again. */
  take(powerUp: PowerUp): void {
    const total = powerUp.seconds * this.stretch;
    powerUp.begin(this.run, total);
    if (total > 0) this.timers.set(powerUp, { total, left: total });
  }

  pass(seconds: number): void {
    for (const [powerUp, timer] of this.timers) {
      timer.left -= seconds;
      if (timer.left <= 0 || powerUp.isUsedUp(this.run)) this.drop(powerUp);
    }
  }

  private drop(powerUp: PowerUp): void {
    this.timers.delete(powerUp);
    powerUp.end(this.run);
  }
}
