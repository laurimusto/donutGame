import type { StreetSketch } from "../StreetSketch";
import { StreetPiece } from "./StreetPiece";

/** Three waffles in a row. Land on one and take off again. */
export class WaffleStairs extends StreetPiece {
  readonly length = 86;

  lay(sketch: StreetSketch, from: number, side: number): void {
    for (const [i, x] of [-0.6, 0.4, -0.4].entries()) {
      const at = from + 6 + i * 26;
      sketch.ramp(at, side * x, 0.85);
      sketch.coins(at + 7, at + 21, side * x, side * -x * 0.6, 1.5);
    }
  }
}

/** Three power-ups, on the left and on the right, with something in between. */
export class BubbleChain extends StreetPiece {
  readonly length = 74;

  lay(sketch: StreetSketch, from: number, side: number): void {
    for (let i = 0; i < 3; i++) {
      const x = side * (i % 2 ? -2.2 : 2.2);
      sketch.bubble(from + 5 + i * 31, x);
      if (i === 2) continue;
      sketch.coins(from + 9 + i * 31, from + 32 + i * 31, x, -x);
      sketch.solid(from + 20 + i * 31, x);
    }
  }
}

/** Ten pins, and a pad to hit them hard. */
export class BowlingLane extends StreetPiece {
  readonly length = 48;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const x = side * sketch.between(-1, 1);
    sketch.pad(from + 3, x);
    sketch.coins(from + 11, from + 21, x);
    for (let row = 0; row < 4; row++) {
      for (let pin = 0; pin <= row; pin++) sketch.light(from + 27 + row * 1.1, x + (pin - row / 2) * 1.05);
    }
    sketch.coins(from + 35, from + 46, x, side * 1.8);
  }
}
