import type { LevelPlan } from "../LevelPlan";
import { bakeryHill } from "./bakeryHill";
import { candyForest } from "./candyForest";
import { cinnamonCanyon } from "./cinnamonCanyon";
import { farmRoad } from "./farmRoad";
import { harbourRun } from "./harbourRun";
import { lavaCakePeak } from "./lavaCakePeak";
import { moonCake } from "./moonCake";
import { nightFair } from "./nightFair";
import { rainyAvenue } from "./rainyAvenue";
import { winterMarket } from "./winterMarket";

/** Every street, in the order they open. */
export const STREETS: readonly LevelPlan[] = [
  bakeryHill,
  winterMarket,
  candyForest,
  harbourRun,
  cinnamonCanyon,
  farmRoad,
  rainyAvenue,
  nightFair,
  lavaCakePeak,
  moonCake,
];
