import { MathUtils } from "three";

/** Full help for this many runs, then a little less after every run. */
const HELD = 3;
const LET_GO = 5;

/**
 * Somebody in the first runs. The game holds the donut a little for them and keeps
 * quiet about everything that can wait. Nobody is told, and after a few runs it stops.
 */
export class Newcomer {
  constructor(private readonly runs: number) {}

  /** 1 = all the help there is, 0 = rolls alone. */
  get help(): number {
    return MathUtils.clamp(1 - (this.runs - HELD + 1) / (LET_GO + 1), 0, 1);
  }

  /** The donut stays on its edge, and jumps over a hole when the player forgets. */
  get isHeld(): boolean {
    return this.runs < HELD;
  }

  /** Has seen enough for the rest: looks, the shop, missions, rivals. */
  get isSettled(): boolean {
    return this.runs >= HELD;
  }
}
