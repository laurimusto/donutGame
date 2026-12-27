import { MathUtils } from "three";

const SLOWEST = 0.38;
const FADE_IN = 0.45; // s
const FADE_OUT = 1.1; // s

/** Lets time slow down softly, and come back softly. For the texts of the school. */
export class SlowMotion {
  private left = 0;
  /** 0 = normal, 1 = as slow as it gets. */
  private depth = 0;

  /** @param seconds how long it stays slow, for the player */
  start(seconds: number): void {
    this.left = seconds;
  }

  /** @returns seconds in the game for one second of the player */
  pass(seconds: number): number {
    const step = this.left > 0 ? seconds / FADE_IN : -seconds / FADE_OUT;
    this.left = Math.max(0, this.left - seconds);
    this.depth = MathUtils.clamp(this.depth + step, 0, 1);
    return MathUtils.lerp(1, SLOWEST, MathUtils.smootherstep(this.depth, 0, 1));
  }
}
