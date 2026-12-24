import type { StreetSketch } from "../StreetSketch";
import { StreetPiece } from "./StreetPiece";

/** First a giant bubble, then a car park to flatten. A small donut goes through the middle. */
export class CarPark extends StreetPiece {
  readonly length = 66;

  lay(sketch: StreetSketch, from: number, side: number): void {
    sketch.bubble(from + 3, side * 0.7, "giant");
    for (const [at, x] of [[22, -3.1], [25, 3], [34, -2.9], [38, 3.1], [47, -3.1], [50, 2.9], [59, -3]] as const) {
      sketch.solid(from + at, side * x, sketch.between(-0.12, 0.12));
    }
    sketch.coins(from + 18, from + 60, 0, side * 0.3);
  }
}

/** Coins on the whole width of the road. With the honey magnet you get them all. */
export class CoinStorm extends StreetPiece {
  readonly length = 58;

  lay(sketch: StreetSketch, from: number, side: number): void {
    sketch.bubble(from + 3, side * -1, "magnet");
    for (const x of [-3.8, -1.9, 0, 1.9, 3.8]) sketch.coins(from + 16 + Math.abs(x) * 0.6, from + 50, x);
    sketch.heavy(from + 34, side * 0.95);
    sketch.heavy(from + 42, side * -0.95);
  }
}

/** A marshmallow throws the donut over a road block. The slow way is along the curb. */
export class MarshmallowLeap extends StreetPiece {
  readonly length = 62;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const x = side * 0.8;
    sketch.bubble(from + 5, x, "bounce");
    sketch.coins(from + 11, from + 44, x, side * -0.4, 3.4);
    sketch.solid(from + 24, side * -2.3);
    sketch.solid(from + 25, side * 0.6);
    sketch.light(from + 50, side * -1);
    sketch.light(from + 51, side * -0.1);
    sketch.light(from + 52, side * 0.8);
  }
}

/** Three stripes, one after another, like a river that bends. */
export class IcingRiver extends StreetPiece {
  readonly length = 80;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const [a, b, c] = [side * -2.2, side * 0.1, side * 2.3];
    for (const [i, x] of [a, b, c].entries()) {
      sketch.lane(from + 1 + i * 26, from + 27 + i * 26, x, 0.95);
      sketch.coins(from + 4 + i * 26, from + 23 + i * 26, x);
    }
    sketch.solid(from + 32, side * -3.2, sketch.between(-0.2, 0.2));
    sketch.solid(from + 58, side * -1.6, sketch.between(0.2, 0.6));
  }
}

/** Downhill on a broad stripe between two rows. The fastest piece there is. */
export class IcingSlide extends StreetPiece {
  readonly length = 74;

  lay(sketch: StreetSketch, from: number, side: number): void {
    sketch.lane(from + 3, from + 68, 0, 1.5);
    for (const [at, x] of [[14, -3.6], [26, 3.5], [38, -3.4], [50, 3.6], [62, -3.6]] as const) sketch.solid(from + at, side * x);
    sketch.coins(from + 6, from + 34, side * -0.6, side * 0.6);
    sketch.coins(from + 38, from + 66, side * 0.6, side * -0.6);
  }
}
