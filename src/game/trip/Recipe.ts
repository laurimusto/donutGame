import type { DonutSpec } from "../../mods/DonutSpec";
import type { HouseRules } from "../HouseRules";
import type { RoadTrip } from "./RoadTrip";

/** What a donut is made of and how it is allowed to roll. Recipes and twists stir in it. */
export interface Bowl {
  readonly spec: DonutSpec;
  readonly rules: HouseRules;
}

/**
 * Something you take along on a road trip. It works until the trip is over.
 * To add one, add a subclass and a line in `RECIPES`.
 */
export abstract class Recipe {
  protected constructor(
    readonly id: string,
    readonly title: string,
    /** What it does, in one short sentence. */
    readonly text: string,
    /** Name of its picture. */
    readonly icon: string,
    /** How often it can be taken on one trip. */
    readonly most = 3,
  ) {}

  /** Stirs it in. Taken twice, it is called twice. */
  mixInto(_bowl: Bowl): void {}

  /** Works once, at the moment you take it. */
  unpack(_trip: RoadTrip): void {}
}
