import type { StreetSketch } from "../StreetSketch";
import { StreetPiece } from "./StreetPiece";

/** Through a Swiss roll, with party lights. Inside there are coins from wall to wall, or rolling pins. */
export class TunnelRun extends StreetPiece {
  readonly length = 92;

  lay(sketch: StreetSketch, from: number, side: number): void {
    const [start, end] = [from + 12, from + 84];
    sketch.tunnel(start, end);
    if (sketch.random() < 0.55 - sketch.toughness * 0.25) return this.party(sketch, start, side);
    // The dark side of baking.
    for (let i = 0; i < 3; i++) {
      const at = start + 16 + i * 20;
      const x = side * (i % 2 ? 0.55 : -0.55);
      sketch.roller(at, x, 1.7, 3 + sketch.toughness * 1.6);
      sketch.coins(at + 5, at + 14, -x, x);
    }
  }

  /** Coins swing from wall to wall, with icing to go with them. */
  private party(sketch: StreetSketch, start: number, side: number): void {
    const swing = [0, 3.4, 0, -3.4, 0];
    for (let i = 0; i + 1 < swing.length; i++) {
      const at = start + 6 + i * 15;
      for (const shift of [-0.5, 0.5]) sketch.coins(at, at + 12.5, side * swing[i]! + shift, side * swing[i + 1]! + shift);
    }
    sketch.pad(start + 3, 0);
    sketch.lane(start + 20, start + 64, 0, 0.9);
  }
}
