import type { LevelPlan } from "../../level/LevelPlan";
import type { StreetPiece } from "../../level/pieces/StreetPiece";
import type { HillShape } from "../../level/StreetDesigner";
import type { StreetLook } from "../../level/streetLooks";
import type { StreetKit } from "../../level/StreetSketch";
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
  /** How full of parked things the road is. 1 = as the pieces bring them. */
  fullness: number;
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
