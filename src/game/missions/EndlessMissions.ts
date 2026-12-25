import { DailyStreet } from "../../level/streets/DailyStreet";
import { thousands } from "../../numbers";
import { TripRoute } from "../trip/TripRoute";
import { OneRunMission, TotalMission, type Mission, type RunFacts } from "./Mission";

/** A mission that comes back, with a bigger goal every time. */
interface Idea {
  /** Never changes: saves use it. */
  name: string;
  text: (goal: string) => string;
  /** Within one run, or added up over many. */
  counts: typeof OneRunMission | typeof TotalMission;
  first: number;
  step: number;
  most: number;
  measure: (run: RunFacts) => number;
  isDetour?: boolean;
}

const isTrip = ({ street }: RunFacts) => street === TripRoute.ID;

/** Neighbours are different on purpose: three of them are open at the same time. */
const IDEAS: readonly Idea[] = [
  { name: "distance", text: (n) => `Roll ${n} km in total`, counts: TotalMission, first: 12, step: 3, most: 42, measure: (run) => run.distance / 1000 },
  { name: "trip", text: (n) => `Reach ${n} cups on one Road Trip`, counts: OneRunMission, first: 3, step: 1, most: 12, measure: (run) => run.cups, isDetour: true },
  { name: "close", text: (n) => `Pass ${n} things closely in one run`, counts: OneRunMission, first: 5, step: 1, most: 12, measure: (run) => run.close },
  { name: "bubbles", text: (n) => `Pop ${n} bubbles in total`, counts: TotalMission, first: 40, step: 10, most: 150, measure: (run) => run.powerUps },
  { name: "score", text: (n) => `Score ${n} in one run`, counts: OneRunMission, first: 22000, step: 4000, most: 90000, measure: (run) => run.score },
  { name: "jumps", text: (n) => `Jump over ${n} things in total`, counts: TotalMission, first: 8, step: 2, most: 30, measure: (run) => run.over },
  { name: "doors", text: (n) => `Go through ${n} lucky doors`, counts: TotalMission, first: 8, step: 2, most: 24, measure: (run) => run.doors },
  { name: "coffee", text: (n) => `Land in the coffee ${n} times`, counts: TotalMission, first: 5, step: 1, most: 15, measure: (run) => Number(run.reachedCup) },
  { name: "smash", text: (n) => `Knock over ${n} things in one run`, counts: OneRunMission, first: 11, step: 1, most: 22, measure: (run) => run.smashes },
  { name: "daily", text: (n) => `Play the Daily Street ${n} times`, counts: TotalMission, first: 3, step: 0, most: 3, measure: (run) => Number(run.street === DailyStreet.ID), isDetour: true },
  { name: "coins", text: (n) => `Pick up ${n} coins in total`, counts: TotalMission, first: 500, step: 100, most: 2000, measure: (run) => run.coins },
  { name: "speed", text: (n) => `Reach ${n} km/h`, counts: OneRunMission, first: 150, step: 5, most: 200, measure: (run) => run.topSpeed },
  { name: "flat", text: (n) => `Flatten ${n} parked things in total`, counts: TotalMission, first: 12, step: 3, most: 45, measure: (run) => run.crushed },
  { name: "cups", text: (n) => `Reach ${n} cups on Road Trips`, counts: TotalMission, first: 6, step: 1, most: 16, measure: (run) => Number(isTrip(run) && run.reachedCup), isDetour: true },
  { name: "pops", text: (n) => `Pop ${n} bubbles in one run`, counts: OneRunMission, first: 7, step: 1, most: 12, measure: (run) => run.powerUps },
  { name: "bridges", text: (n) => `Roll over ${n} bridges in total`, counts: TotalMission, first: 8, step: 2, most: 30, measure: (run) => run.bridges },
];

/** Missions without end, for whoever has finished the list. */
export class EndlessMissions {
  /** After this many missions the first kind comes again, a bit harder. */
  static readonly KINDS = IDEAS.length;
  private readonly made: Mission[] = [];

  /** The same number always gives the same mission. */
  at(index: number): Mission {
    return (this.made[index] ??= EndlessMissions.make(index));
  }

  private static make(index: number): Mission {
    const { name, text, counts, first, step, most, measure, isDetour } = IDEAS[index % IDEAS.length]!;
    const round = Math.floor(index / IDEAS.length);
    const goal = Math.min(most, first + step * round);
    const reward = Math.min(600, 250 + 25 * round);
    return new counts(`endless-${name}-${round}`, text(thousands(goal)), goal, reward, measure, isDetour);
  }
}
