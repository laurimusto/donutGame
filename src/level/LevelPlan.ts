import type { Surface } from "../physics/Surface";
import type { CoinRow } from "./CoinField";
import type { HillPoint } from "./HeightProfile";
import type { LanePlan } from "./IcingLane";
import type { ObstaclePlan } from "./Obstacle";
import type { PropKind } from "./Prop";
import type { RampPlan } from "./Ramp";
import type { PavingPlan } from "./StreetGround";
import type { PadPlan } from "./SugarPad";

/** How a street looks. The drawing code has one theme for each name. */
export type ThemeId = "spring" | "winter" | "harbour" | "autumn" | "night";

/** Scores to beat for bronze, silver and gold. */
export type MedalScores = readonly [bronze: number, silver: number, gold: number];

export interface PropPlan {
  kind: PropKind;
  at: number;
  x: number;
}

/** A level is only data. A new street needs a new plan, not new code. */
export interface LevelPlan {
  /** Never changes: saves and highscore lists use it. */
  id: string;
  name: string;
  /** One line for the list of streets. */
  about: string;
  theme: ThemeId;
  medals: MedalScores;
  /** Metres from the slingshot to the coffee cup. */
  length: number;
  /** What the road is made of, unless `paving` says something else. */
  road: Surface;
  hills: readonly HillPoint[];
  paving: readonly PavingPlan[];
  lanes: readonly LanePlan[];
  ramps: readonly RampPlan[];
  pads: readonly PadPlan[];
  props: readonly PropPlan[];
  obstacles: readonly ObstaclePlan[];
  coins: readonly CoinRow[];
}
