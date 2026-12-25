import type { StreetSketch } from "../StreetSketch";
import { StreetPiece } from "./StreetPiece";

const STRIPE = 34; // m
const CHANGE = 13; // m of bare road to get to the next stripe
const REST = 90; // m without a power-up, before the next one can hang here

/**
 * Uphill. Stripes of icing push the donut to the top, by turns on the left and
 * on the right. Sometimes a power-up hangs where the donut has to change sides.
 */
export class SugarClimb extends StreetPiece {
  constructor(readonly length: number) {
    super();
  }

  lay(sketch: StreetSketch, from: number, side: number): void {
    const end = from + this.length - 3;
    let turn = side;
    for (let s = from + 3; end - s > 12; s += STRIPE + CHANGE) {
      const to = Math.min(end, s + STRIPE);
      const x = turn * sketch.between(1.2, 2.4);
      sketch.lane(s, to, x, 0.95);
      sketch.coins(s + 2, to - 2, x);
      sketch.light(s + 9, turn * -1.4);
      sketch.light(s + 9.6, turn * -2.4);
      if (to - s > 26) sketch.solid(s + 19, turn * -3.6);
      if (end - to > CHANGE + 12 && to - sketch.lastBubble > REST) sketch.bubble(to + CHANGE / 2, 0);
      turn = -turn;
    }
  }
}
