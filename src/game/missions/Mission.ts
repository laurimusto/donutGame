import type { RunTally } from "../Run";

/** What a mission can look at after a run. */
export interface RunFacts extends RunTally {
  street: string;
  /** Cups reached so far on this road trip. 0 on other streets. */
  cups: number;
  /** Golden crumbs found so far, on all streets. */
  crumbs: number;
  distance: number;
  score: number;
  /** km/h, as shown on the screen. */
  topSpeed: number;
  combo: number;
  reachedCup: boolean;
  /** From the launch to the end of the run. */
  seconds: number;
}

/** A small goal with a reward in coins. */
export abstract class Mission {
  constructor(
    readonly id: string,
    /** What to do, in one short sentence. */
    readonly text: string,
    readonly goal: number,
    readonly reward: number,
    protected readonly measure: (run: RunFacts) => number,
    /** Rolling well is not enough: it wants the Daily Street, a Road Trip, or a look around. */
    readonly isDetour = false,
  ) {}

  /** Its id without the number. Missions of one family ask for the same thing. */
  get family(): string {
    return this.id.replace(/-\d+$/, "");
  }

  /** New progress after a run. */
  abstract advance(progress: number, run: RunFacts): number;

  isDone(progress: number): boolean {
    return progress >= this.goal;
  }
}

/** Has to be done within one run. */
export class OneRunMission extends Mission {
  advance(progress: number, run: RunFacts): number {
    return Math.max(progress, this.measure(run));
  }
}

/** Adds up over many runs. */
export class TotalMission extends Mission {
  advance(progress: number, run: RunFacts): number {
    return progress + this.measure(run);
  }
}
