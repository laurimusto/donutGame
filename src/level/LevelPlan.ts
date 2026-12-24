import type { Surface } from "../physics/Surface";
import type { CoinRow } from "./CoinField";
import type { CrumbPlan } from "./CrumbField";
import type { HillPoint } from "./HeightProfile";
import type { LanePlan } from "./IcingLane";
import type { ObstaclePlan } from "./Obstacle";
import type { PropKind } from "./Prop";
import type { RampPlan } from "./Ramp";
import type { PavingPlan } from "./StreetGround";
import type { PowerUpPlan } from "./PowerUpField";
import type { PadPlan } from "./SugarPad";

/** How a street looks. The drawing code has one theme for each name. */
export type ThemeId = "spring" | "winter" | "candy" | "harbour" | "desert" | "autumn" | "rain" | "night" | "lava" | "moon";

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
  /** m/s². Leave it out on Earth. */
  gravity?: number;
  /** Thickness of the air. 1 = Earth, 0 = no wind at all. */
  air?: number;
  /** How far you can see in the fog, m. Leave it out for a clear day. */
  sight?: number;
  /** What the road is made of, unless `paving` says something else. */
  road: Surface;
  hills: readonly HillPoint[];
  paving: readonly PavingPlan[];
  lanes: readonly LanePlan[];
  ramps: readonly RampPlan[];
  pads: readonly PadPlan[];
  powerUps: readonly PowerUpPlan[];
  props: readonly PropPlan[];
  obstacles: readonly ObstaclePlan[];
  coins: readonly CoinRow[];
  /** Golden crumbs to find. Only the streets of the list have them. */
  crumbs?: readonly CrumbPlan[];
}
