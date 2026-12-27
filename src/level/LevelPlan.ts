import type { WindPlan } from "../physics/forces/Wind";
import type { Surface } from "../physics/Surface";
import type { BoardPlan } from "./BoardPlan";
import type { BridgePlan } from "./Bridge";
import type { CoinRow } from "./CoinField";
import type { CrumbPlan } from "./CrumbField";
import type { WallPlan } from "./EclairWall";
import type { HillPoint } from "./HeightProfile";
import type { LanePlan } from "./IcingLane";
import type { GatePlan } from "./LuckyGate";
import type { ObstaclePlan } from "./Obstacle";
import type { PropKind } from "./Prop";
import type { RampPlan } from "./Ramp";
import type { PavingPlan } from "./StreetGround";
import type { PowerUpPlan } from "./PowerUpField";
import type { PadPlan } from "./SugarPad";
import type { TunnelPlan } from "./Tunnel";
import type { SyrupPlan } from "./SyrupPuddle";

/** How a street looks. The drawing code has one theme for each name. */
export type ThemeId = "spring" | "winter" | "candy" | "harbour" | "desert" | "autumn" | "rain" | "night" | "lava" | "moon" | "beach" | "ice" | "fog" | "dream" | "toys" | "neon" | "sky";

/** Scores to beat for bronze, silver and gold. */
export type MedalScores = readonly [bronze: number, silver: number, gold: number];

export interface PropPlan {
  kind: PropKind;
  at: number;
  x: number;
  /** On the upper floor of a bridge. */
  isUp?: boolean;
}

export interface Tip {
  /** Metres from the slingshot. */
  at: number;
  /** `{steer}` and `{jump}` become what the player has to do, such as "Swipe up". */
  text: string;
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
  /** Nobody is meant to get to the end of it. */
  isEndless?: boolean;
  /** Ends in a tunnel that leads to another street, not in a cup. */
  leadsOn?: boolean;
  tunnels?: readonly TunnelPlan[];
  /** m/s². Leave it out on Earth. */
  gravity?: number;
  /** Thickness of the air. 1 = Earth, 0 = no wind at all. */
  air?: number;
  /** How far you can see in the fog, m. Leave it out for a clear day. */
  sight?: number;
  /** Gusts that push the donut. */
  wind?: WindPlan;
  /** Jumps are this many times stronger. */
  lift?: number;
  /** Coins count this many times, in the purse and in points. */
  coinWorth?: number;
  /** Crashes that every run survives here. */
  spareCrashes?: number;
  /** Puddles of lava. Whoever stays in one burns. */
  lava?: readonly SyrupPlan[];
  /** Power-ups hang in the same order in every run. */
  hasFixedPowerUps?: boolean;
  /** What the road is made of, unless `paving` says something else. */
  road: Surface;
  hills: readonly HillPoint[];
  paving: readonly PavingPlan[];
  lanes: readonly LanePlan[];
  syrup: readonly SyrupPlan[];
  ramps: readonly RampPlan[];
  pads: readonly PadPlan[];
  powerUps: readonly PowerUpPlan[];
  props: readonly PropPlan[];
  obstacles: readonly ObstaclePlan[];
  coins: readonly CoinRow[];
  /** Upper floors. */
  bridges: readonly BridgePlan[];
  /** Three roads, and only luck decides what is on them. */
  gates: readonly GatePlan[];
  /** Same luck for everyone, in every run. Leave it out, and every run is another draw. */
  luck?: number;
  /** Walls that split the road in two. */
  walls: readonly WallPlan[];
  /** Boards that tell what a special road is about. */
  boards: readonly BoardPlan[];
  /** Words that appear on the way, for a street that teaches. */
  tips?: readonly Tip[];
  /** Golden crumbs to find. Only the streets of the list have them. */
  crumbs?: readonly CrumbPlan[];
}
