import type { CoinRow } from "./CoinField";
import type { HillPoint } from "./HeightProfile";
import type { LanePlan } from "./IcingLane";
import type { PropKind } from "./Prop";
import type { RampPlan } from "./Ramp";
import type { PavingPlan } from "./StreetGround";

export type VehicleKind = "van" | "hatchback";

/** A level is only data. A new street needs a new plan, not new code. */
export interface LevelPlan {
  name: string;
  /** Metres from the slingshot to the coffee cup. */
  length: number;
  hills: readonly HillPoint[];
  paving: readonly PavingPlan[];
  lanes: readonly LanePlan[];
  ramps: readonly RampPlan[];
  props: readonly { kind: PropKind; at: number; x: number }[];
  vehicles: readonly { kind: VehicleKind; at: number; x: number; yaw?: number }[];
  coins: readonly CoinRow[];
}
