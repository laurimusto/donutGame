import { seededRandom } from "../../seededRandom";
import { CrumbHider } from "../CrumbHider";
import type { LevelPlan } from "../LevelPlan";
import { STREET_KITS } from "../StreetKits";
import { TroubleMaker, troubleOf } from "../TroubleMaker";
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

const hider = new CrumbHider();
const fill = (street: LevelPlan, grade: number) => new TroubleMaker(street, STREET_KITS[street.theme], troubleOf(grade), seededRandom(640 + grade)).fill();

/** Every street, in the order they open. Each one is harder than the last, and hides three golden crumbs. */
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
].map((street, grade) => hider.hideOn(fill(street, grade)));
