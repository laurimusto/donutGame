import type { StreetSketch } from "../StreetSketch";
import { StreetPiece } from "./StreetPiece";

/** Icing leads to a waffle. Coins hang where the donut flies. */
export class WaffleJump extends StreetPiece {
  readonly length = 66;

  lay(sketch: StreetSketch, from: number, side: number): void {
    sketch.lane(from + 2, from + 24, side * 1.8);
    sketch.solid(from + 14, side * -3.9);
    sketch.ramp(from + 30, side * 0.9, 1.05);
    sketch.coins(from + 37, from + 57, side * 0.9, side * 0.9, 1.7);
    sketch.light(from + 61, side * -1.4);
    sketch.light(from + 62, side * -2.3);
  }
}

/** Two waffles, one on each side. Land and change sides quickly. */
export class DoubleJump extends StreetPiece {
  readonly length = 70;

  lay(sketch: StreetSketch, from: number, side: number): void {
    sketch.ramp(from + 10, side * -2, 0.85);
    sketch.coins(from + 16, from + 31, side * -2, side * -1.8, 1.4);
    sketch.light(from + 22, side * 1.6);
    sketch.ramp(from + 38, side * 2, 1.05);
    sketch.coins(from + 45, from + 64, side * 2, side * 1.7, 1.7);
    sketch.solid(from + 66, side * -3.8);
  }
}

/** Parked across the road, first left, then right, then left. */
export class Slalom extends StreetPiece {
  readonly length = 80;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const turn = sketch.between(0.25, 0.6);
    sketch.coins(from + 3, from + 17, side * 1.9, side * 2.1);
    sketch.solid(from + 13, side * -2.2, turn);
    sketch.coins(from + 31, from + 47, side * -2);
    sketch.solid(from + 42, side * 2.2, -turn);
    sketch.coins(from + 60, from + 76, side * 2);
    sketch.solid(from + 71, side * -2.2, turn);
  }
}

/** A narrow gap between two rows. Fast, and full of near misses. */
export class RushHour extends StreetPiece {
  readonly length = 64;

  lay(sketch: StreetSketch, from: number, side: number): void {
    sketch.pad(from + 3, side * 0.3);
    for (const [at, x] of [[14, 2.9], [24, -2.8], [35, 2.7], [46, -2.9], [57, 3]] as const) sketch.solid(from + at, side * x);
    sketch.coins(from + 12, from + 58, 0, side * 0.2);
  }
}

/** Sugar pad, then a big waffle: the longest flight on the street. */
export class SugarJump extends StreetPiece {
  readonly length = 72;

  lay(sketch: StreetSketch, from: number, side: number): void {
    sketch.pad(from + 4, side * -1.2);
    sketch.ramp(from + 22, side * -1.2, 1.3);
    sketch.coins(from + 30, from + 58, side * -1.2, side * -0.6, 2.5);
    sketch.solid(from + 26, side * 2.8);
    sketch.heavy(from + 64, side * 1.7);
    sketch.heavy(from + 65, side * 2.6);
  }
}

export const STEEP_PIECES: readonly StreetPiece[] = [new WaffleJump(), new DoubleJump(), new Slalom(), new RushHour(), new SugarJump()];
