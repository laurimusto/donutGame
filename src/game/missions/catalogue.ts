import { DailyStreet } from "../../level/streets/DailyStreet";
import { OneRunMission, TotalMission, type Mission } from "./Mission";

const daily = (street: string) => Number(street === DailyStreet.ID);

/** All missions, easy ones first. Three are open at a time. */
export const MISSIONS: readonly Mission[] = [
  new OneRunMission("coins-1", "Pick up 12 coins in one run", 12, 30, (run) => run.coins),
  new OneRunMission("smash-1", "Knock over 3 things in one run", 3, 30, (run) => run.smashes),
  new OneRunMission("metres-1", "Roll 300 m in one run", 300, 40, (run) => run.distance),
  new OneRunMission("power-1", "Pop 3 bubbles in one run", 3, 40, (run) => run.powerUps),
  new OneRunMission("combo-1", "Reach a 2x combo", 2, 40, (run) => run.combo),
  new TotalMission("daily-1", "Play the Daily Street", 1, 60, (run) => daily(run.street)),
  new OneRunMission("close-1", "Pass 2 parked things closely in one run", 2, 60, (run) => run.close),
  new OneRunMission("speed-1", "Reach 110 km/h", 110, 60, (run) => run.topSpeed),
  new OneRunMission("crush-1", "Flatten 2 parked things in one run", 2, 80, (run) => run.crushed),
  new OneRunMission("pads-1", "Hit 2 sugar pads in one run", 2, 60, (run) => run.pads),
  new TotalMission("total-1", "Roll 3000 m in total", 3000, 80, (run) => run.distance),
  new OneRunMission("cup-1", "Land in the coffee", 1, 120, (run) => Number(run.reachedCup)),
  new OneRunMission("air-1", "Stay in the air for 1 second", 1, 80, (run) => run.longestFlight),
  new OneRunMission("over-1", "Jump over something parked", 1, 100, (run) => run.over),
  new OneRunMission("smash-2", "Knock over 10 things in one run", 10, 100, (run) => run.smashes),
  new OneRunMission("combo-2", "Reach a 4x combo", 4, 120, (run) => run.combo),
  new OneRunMission("coins-2", "Pick up 60 coins in one run", 60, 120, (run) => run.coins),
  new TotalMission("daily-2", "Play the Daily Street 5 times", 5, 150, (run) => daily(run.street)),
  new OneRunMission("score-1", "Score 8000 in one run", 8000, 150, (run) => run.score),
  new OneRunMission("speed-2", "Reach 145 km/h", 145, 150, (run) => run.topSpeed),
  new OneRunMission("metres-2", "Roll 1000 m in one run", 1000, 150, (run) => run.distance),
  new OneRunMission("power-2", "Pop 10 bubbles in one run", 10, 180, (run) => run.powerUps),
  new TotalMission("smash-total", "Knock over 150 things in total", 150, 200, (run) => run.smashes),
  new OneRunMission("close-2", "Pass 5 parked things closely in one run", 5, 200, (run) => run.close),
  new OneRunMission("pads-2", "Hit 5 sugar pads in one run", 5, 200, (run) => run.pads),
  new OneRunMission("crush-2", "Flatten 6 parked things in one run", 6, 250, (run) => run.crushed),
  new OneRunMission("combo-3", "Reach a 5x combo", 5, 250, (run) => run.combo),
  new TotalMission("cup-2", "Land in the coffee 5 times", 5, 250, (run) => Number(run.reachedCup)),
  new OneRunMission("air-2", "Stay in the air for 1.6 seconds", 1.6, 250, (run) => run.longestFlight),
  new OneRunMission("over-2", "Jump over 3 parked things in one run", 3, 300, (run) => run.over),
  new OneRunMission("score-2", "Score 20000 in one run", 20000, 300, (run) => run.score),
  new TotalMission("power-total", "Pop 150 bubbles in total", 150, 350, (run) => run.powerUps),
  new TotalMission("total-2", "Roll 42 km in total", 42000, 400, (run) => run.distance),
  new OneRunMission("speed-3", "Reach 180 km/h", 180, 400, (run) => run.topSpeed),
  new OneRunMission("score-3", "Score 40000 in one run", 40000, 500, (run) => run.score),
];
