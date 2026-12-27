import type { StreetSketch } from "../StreetSketch";
import { StreetPiece } from "./StreetPiece";

const ROWS = 3;
const FIRST = 14; // m after the start of the piece
const APART = 21; // m from row to row

/**
 * The road is full from house to house, except for one gap that a donut just fits
 * through. Three times, and the gap is never in the same place.
 */
export class NarrowPassage extends StreetPiece {
  readonly length = FIRST + ROWS * APART + 3;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const half = 1.25 - sketch.toughness * 0.3;
    let hole = side * sketch.between(-0.6, 1.4);
    sketch.board(from + 1, 0, 6, "Squeeze", "risk");
    for (let row = 0; row < ROWS; row++) {
      const at = from + FIRST + row * APART;
      sketch.blockade(at, hole, half);
      const next = hole + (hole > 0 ? -1 : 1) * sketch.between(1, 1.9);
      // The coins show the way: through the gap, and over to the next one.
      sketch.coins(at - 5, at + 5, hole);
      if (row < ROWS - 1) sketch.coins(at + 9, at + 13, hole + (next - hole) * 0.4, hole + (next - hole) * 0.7);
      hole = next;
    }
  }
}
