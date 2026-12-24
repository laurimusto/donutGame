import type { LevelPlan } from "../LevelPlan";
import { bakeryHill } from "./bakeryHill";
import { farmRoad } from "./farmRoad";
import { harbourRun } from "./harbourRun";
import { nightFair } from "./nightFair";
import { winterMarket } from "./winterMarket";

/** Every street, in the order they open. */
export const STREETS: readonly LevelPlan[] = [bakeryHill, winterMarket, harbourRun, farmRoad, nightFair];
