import { Spill, type SpillPlan } from "./Spill";

export type LanePlan = SpillPlan;

/** A strip of spilled icing. Almost no friction: hold it to keep your speed. */
export class IcingLane extends Spill {}
