import { Helmsman, type Ride } from "./Helmsman";

export type ControlId = "swipe" | "buttons" | "tilt";

export interface ControlWords {
  readonly steer: string;
  readonly jump: string;
}

/** One way to steer (Strategy pattern). The player chooses which one. */
export abstract class Control {
  abstract readonly id: ControlId;
  abstract readonly name: string;
  abstract readonly about: string;
  /** Completes "… to steer" and "… to jump". */
  abstract readonly words: ControlWords;

  /** 1 = normal. More = the same move of the hand does more. */
  feel = 1;
  protected readonly helmsman = new Helmsman();

  /** A new run starts. */
  begin(): void {}

  /** Steering for this moment, -1 = left, 1 = right. */
  abstract steer(ride: Ride, dt: number): number;

  /** A finger lands on the picture. @returns true when that means "jump" */
  press(): boolean {
    return false;
  }

  /** The finger has moved. `dx`: from where it landed, px. @returns true when that means "jump" */
  drag(_time: number, _dx: number, _x: number, _y: number): boolean {
    return false;
  }

  lift(): void {}
}
