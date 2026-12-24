import type { StreetSketch } from "../StreetSketch";

/** One idea of a few seconds: a jump, a slalom, a wall of crates. */
export abstract class StreetPiece {
  /** Metres of road this piece needs. */
  abstract readonly length: number;

  /**
   * Puts its things on the road.
   * @param from distance from the slingshot where the piece starts
   * @param side 1 or -1. Mirrors the piece, so it can be used twice.
   */
  abstract lay(sketch: StreetSketch, from: number, side: number): void;
}
