import { seededRandom } from "../../seededRandom";
import { CrumbHider } from "../CrumbHider";
import type { LevelPlan } from "../LevelPlan";
import { STREET_KITS } from "../StreetKits";
import { TroubleMaker, troubleOf } from "../TroubleMaker";
import { bakeryHill } from "./bakeryHill";
import { candyForest } from "./candyForest";
import { donutBeach } from "./donutBeach";
import { cinnamonCanyon } from "./cinnamonCanyon";
import { farmRoad } from "./farmRoad";
import { foggyMoor } from "./foggyMoor";
import { frozenLake } from "./frozenLake";
import { harbourRun } from "./harbourRun";
import { lavaCakePeak } from "./lavaCakePeak";
import { midnightFridge } from "./midnightFridge";
import { moonCake } from "./moonCake";
import { neonArcade } from "./neonArcade";
import { skyRoad } from "./skyRoad";
import { toyRoom } from "./toyRoom";
import { nightFair } from "./nightFair";
import { rainyAvenue } from "./rainyAvenue";
import { winterMarket } from "./winterMarket";

const hider = new CrumbHider();
const fill = (street: LevelPlan, grade: number, seed: number) => new TroubleMaker(street, STREET_KITS[street.theme], troubleOf(grade), seededRandom(seed)).fill();

/** This one is not on the list until somebody has found enough golden crumbs. */
export const SECRET_STREET = midnightFridge.id;

/** Every street with its grade, in the order they open. Each one is harder than the last. */
const LIST: readonly (readonly [street: LevelPlan, grade: number, seed: number])[] = [
  [bakeryHill, 0, 640],
  [winterMarket, 1, 641],
  [candyForest, 2, 642],
  [donutBeach, 2.5, 751],
  [harbourRun, 3, 743],
  [toyRoom, 3.5, 760],
  [cinnamonCanyon, 4, 644],
  [farmRoad, 5, 645],
  [foggyMoor, 5.5, 752],
  [rainyAvenue, 6, 746],
  [skyRoad, 6.5, 1261],
  [nightFair, 7, 647],
  [frozenLake, 7, 753],
  [lavaCakePeak, 8, 648],
  [neonArcade, 8.5, 762],
  [moonCake, 9, 649],
  [midnightFridge, 6, 754],
];

/** Every street of the list, filled up, and with three golden crumbs hidden on it. */
export const STREETS: readonly LevelPlan[] = LIST.map(([street, grade, seed]) => hider.hideOn(fill(street, grade, seed)));
