import type { StreetSketch } from "../StreetSketch";
import { StreetPiece } from "./StreetPiece";

/** A long strip of icing. Stay on it. */
export class IcingRun extends StreetPiece {
  readonly length = 46;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const x = side * sketch.between(1.2, 2.6);
    sketch.lane(from + 2, from + 42, x, 0.85);
    sketch.coins(from + 4, from + 40, x);
    sketch.light(from + 18, side * -0.8);
    sketch.light(from + 19, side * -1.6);
    sketch.solid(from + 34, side * -3.6);
  }
}

/** Rows of light things. Go straight through and keep the combo. */
export class SmashAlley extends StreetPiece {
  readonly length = 42;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const x = side * sketch.between(-0.8, 0.8);
    for (const [row, at] of [8, 15, 22, 29].entries()) {
      for (const step of [-1, 0, 1]) sketch.light(from + at + step * 0.4, x + step * 1.05 + (row % 2 ? 0.3 : -0.3));
    }
    sketch.coins(from + 31, from + 41, x);
  }
}

/** Two strips of icing. Change from one to the other at the right time. */
export class Zigzag extends StreetPiece {
  readonly length = 62;

  lay(sketch: StreetSketch, from: number, side: number): void {
    sketch.lane(from + 1, from + 22, side * -2.1);
    sketch.coins(from + 2, from + 19, side * -2.1);
    sketch.solid(from + 44, side * -2.4, sketch.between(0.3, 0.9));
    sketch.lane(from + 33, from + 60, side * 2.1);
    sketch.coins(from + 35, from + 58, side * 2.1);
  }
}

/** A sugar pad with something heavy behind it. */
export class SugarStrip extends StreetPiece {
  readonly length = 44;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const x = side * sketch.between(-1, 1);
    sketch.pad(from + 4, x);
    sketch.coins(from + 12, from + 26, x, side * 1.6);
    sketch.heavy(from + 33, side * -1.5);
    sketch.heavy(from + 34, side * -0.6);
    sketch.coins(from + 30, from + 42, side * 2.2);
  }
}

/** Parked badly. The gap is there, but it moves. */
export class ParkedMess extends StreetPiece {
  readonly length = 68;

  lay(sketch: StreetSketch, from: number, side: number): void {
    sketch.solid(from + 14, side * -2.6, sketch.between(0.8, 1.2));
    sketch.coins(from + 6, from + 20, side * 1.9);
    sketch.solid(from + 44, side * 2.6, sketch.between(-1, -0.6));
    sketch.coins(from + 35, from + 50, side * -1.9);
    sketch.solid(from + 63, side * -3.8);
    sketch.light(from + 60, side * 1.1);
    sketch.light(from + 61, side * 0.2);
  }
}

/** A wall with one hole. Steer through it, or be heavy enough. */
export class CrateWall extends StreetPiece {
  readonly length = 40;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const hole = side * sketch.pick([-2.52, -1.26, 1.26, 2.52]);
    for (let x = -4.2; x <= 4.21; x += 0.84) if (Math.abs(x - hole) > 0.9) sketch.heavy(from + 20, x);
    sketch.coins(from + 5, from + 17, 0, hole);
    sketch.coins(from + 23, from + 37, hole);
  }
}

export const FLAT_PIECES: readonly StreetPiece[] = [
  new IcingRun(),
  new SmashAlley(),
  new Zigzag(),
  new SugarStrip(),
  new ParkedMess(),
  new CrateWall(),
];
