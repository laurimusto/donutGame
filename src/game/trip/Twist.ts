import type { LevelPlan } from "../../level/LevelPlan";
import type { StreetPiece } from "../../level/pieces/StreetPiece";
import type { HillShape } from "../../level/StreetDesigner";
import type { StreetLook } from "../../level/streetLooks";
import type { StreetKit } from "../../level/StreetSketch";
import type { Trouble } from "../../level/TroubleMaker";
import type { Bowl } from "./Recipe";

/** The order for one street. A twist may change it before the street is built. */
export interface StreetOrder {
  look: StreetLook;
  kit: StreetKit;
  hills: number;
  shape: HillShape;
  /** Pieces for the steep parts and for the flat ones. */
  steep: readonly StreetPiece[];
  flat: readonly StreetPiece[];
  /** One of these is on every street. Leave the list empty for a street without special roads. */
  special: readonly StreetPiece[];
  /** What else is in the way. */
  trouble: Trouble;
}

/**
 * What is special about one street of a road trip.
 * To add one, add a subclass and a line in `TWISTS`.
 */
export abstract class Twist {
  protected constructor(
    readonly id: string,
    readonly title: string,
    /** What it means, in one short sentence. */
    readonly text: string,
  ) {}

  /** Changes the order for the street. */
  order(_order: StreetOrder): void {}

  /** Changes the finished street. */
  bend(street: LevelPlan, _random: () => number): LevelPlan {
    return street;
  }

  /** Changes the donut and the rules. */
  season(_bowl: Bowl): void {}
}
