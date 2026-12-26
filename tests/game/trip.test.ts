import { describe, expect, it } from "vitest";
import { HouseRules } from "../../src/game/HouseRules";
import { PlayerProfile, type FinishedRun } from "../../src/game/PlayerProfile";
import { Run } from "../../src/game/Run";
import { RECIPES } from "../../src/game/trip/recipes";
import { RoadTrip } from "../../src/game/trip/RoadTrip";
import { TripRoute } from "../../src/game/trip/TripRoute";
import { TWISTS } from "../../src/game/trip/twists";
import { Level } from "../../src/level/Level";
import { STREETS } from "../../src/level/streets";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { SaveReader } from "../../src/save/SaveReader";
import { seededRandom } from "../../src/seededRandom";
import { Bot } from "../../tools/Bot";

const DAY = "2026-12-24";
const cup = { score: 5000, reachedCup: true };
const crash = { score: 900, reachedCup: false };
const tally = { coins: 0, smashes: 0, pads: 0, powerUps: 0, close: 0, over: 0, crushed: 0, hops: 0, saves: 0, bridges: 0, falls: 0, holes: 0, doors: 0, longestFlight: 0, crashes: 0, heat: 0 };
const finished = (run: Partial<FinishedRun>): FinishedRun => ({
  distance: 400, distanceCoins: 57, pickedCoins: 10, reachedCup: false, score: 900, topSpeed: 20, tally, seconds: 20, splits: [], sheet: { bestMultiplier: 1 }, crumbs: [], ...run,
});

/** A trip that has reached this many cups, always with the first recipe. */
const tripAfter = (cups: number, seed = 7) => {
  const trip = RoadTrip.start(seed);
  for (let i = 0; i < cups; i++) {
    trip.book(cup);
    trip.take(trip.offer[0]!);
  }
  return trip;
};

describe("TripRoute", () => {
  it("gives the same streets for the same number, and others for another one", () => {
    expect(new TripRoute(12).stopAt(5).plan).toEqual(new TripRoute(12).stopAt(5).plan);
    expect(new TripRoute(12).stopAt(5).plan.hills).not.toEqual(new TripRoute(13).stopAt(5).plan.hills);
  });

  it("starts easy and shows every twist once before one comes back", () => {
    const route = new TripRoute(3);
    const twists = Array.from({ length: TWISTS.length + 1 }, (_, i) => route.preview(i + 1).twist);
    expect(twists[0]!.id).toBe("easy");
    expect(new Set(twists.slice(1))).toEqual(new Set(TWISTS));
  });

  it("gets harder: longer streets, and more in the way", () => {
    const plans = (stop: number) => [1, 2, 3, 4, 5, 6, 7].map((seed) => new TripRoute(seed).stopAt(stop).plan);
    const length = (stop: number) => plans(stop).reduce((sum, plan) => sum + plan.length, 0);
    const inTheWay = (stop: number) => plans(stop).reduce((sum, plan) => sum + plan.obstacles.length, 0);
    expect(length(9)).toBeGreaterThan(length(1) * 1.4);
    expect(inTheWay(9)).toBeGreaterThan(inTheWay(1) * 2);
  });

  it("always leaves a way past everything that is parked, and room to launch", () => {
    for (let seed = 1; seed <= 9; seed++) {
      const route = new TripRoute(seed);
      for (let number = 1; number <= 13; number++) {
        const { plan, twist } = route.stopAt(number);
        const { obstacles } = new Level(plan);
        for (const { plan: solid, halfDepth, motion } of obstacles) {
          if (motion) continue;
          const name = `${twist.id}, seed ${seed}, stop ${number}, ${solid.at.toFixed(0)} m`;
          expect(solid.at - halfDepth, name).toBeGreaterThan(15);
          const beside = obstacles.filter((other) => Math.abs(other.plan.at - solid.at) < 3);
          const free = Array.from({ length: 105 }, (_, i) => -5.2 + i * 0.1).filter((x) => beside.every((other) => Math.abs(x - other.plan.x) > other.halfSpan + 0.3));
          expect(free.length, name).toBeGreaterThan(8);
        }
      }
    }
  });

  it("can be won: a good driver reaches most cups with the donut of the trip", () => {
    let cups = 0;
    const tries = [1, 2, 3, 4, 5, 6];
    for (const seed of tries) {
      const trip = tripAfter(seed % 4, seed);
      const { spec, rules } = trip.mix();
      if (new Bot(new Run(new Level({ luck: seed, ...trip.stop.plan }), spec, rules), 1, seededRandom(seed)).play().reachedCup) cups++;
    }
    expect(cups).toBeGreaterThanOrEqual(4);
  });
});

describe("traffic", () => {
  const plan = Array.from({ length: 40 }, (_, seed) => new TripRoute(seed)).flatMap((route) =>
    [2, 3, 4].map((number) => route.stopAt(number)).filter(({ twist }) => twist.id === "traffic"),
  )[0]!.plan;
  const level = new Level(plan);

  it("waits until the donut is near, then drives, and the donut can hit it anywhere", () => {
    level.reset();
    const car = level.obstacles.find(({ plan: { drive = 0 } }) => drive < 0)!;
    const start = car.at;
    level.drive(1, start - 200);
    expect(car.at).toBe(start);
    for (let i = 0; i < 50; i++) level.drive(0.1, start - 60);
    expect(car.at).toBeLessThan(start - 25);
    expect(-car.collider.centre.z).toBeCloseTo(car.at, 5);
    expect(level.near(-car.at)).toContain(car.collider);
    level.reset();
    expect(car.at).toBe(start);
    expect(-car.collider.centre.z).toBeCloseTo(start, 5);
  });
});

describe("RoadTrip", () => {
  it("offers three different recipes after a cup, the same ones until one is taken", () => {
    const trip = RoadTrip.start(5);
    expect(trip.book(cup)).toBe("cup");
    expect(trip.isChoosing).toBe(true);
    const { offer } = trip;
    expect(new Set(offer).size).toBe(3);
    expect(trip.offer).toEqual(offer);
    trip.take(offer[1]!);
    trip.take(offer[2]!); // tapped twice
    expect(trip.recipes).toEqual([{ recipe: offer[1], count: 1 }]);
    expect(trip.stop.number).toBe(2);
    expect(trip.cups).toBe(1);
  });

  it("ends when the box is empty, and counts the best run on every street", () => {
    const trip = RoadTrip.start(5);
    expect(trip.book({ score: 700, reachedCup: false })).toBe("again");
    trip.book(cup);
    trip.take(RECIPES.find(({ id }) => id === "butter")!);
    expect(trip.score).toBe(5000);
    expect(trip.book(crash)).toBe("again");
    expect(trip.book({ score: 400, reachedCup: false })).toBe("over");
    expect(trip).toMatchObject({ score: 5900, cups: 1, donuts: 0, isOver: true });
  });

  it("never offers a recipe more often than it can be taken, and no spare donut for a full box", () => {
    for (let seed = 1; seed < 40; seed++) {
      const trip = RoadTrip.start(seed);
      for (let i = 0; i < 9; i++) {
        trip.book(cup);
        for (const recipe of trip.offer) {
          const taken = trip.recipes.find((other) => other.recipe === recipe)?.count ?? 0;
          expect(taken).toBeLessThan(recipe.most);
          expect(recipe.id).not.toBe("spare");
        }
        trip.take(trip.offer[seed % 3]!);
      }
    }
  });

  it("puts a spare donut in the box", () => {
    const trip = RoadTrip.start(5);
    trip.book(crash);
    trip.book(cup);
    trip.take(RECIPES.find(({ id }) => id === "spare")!);
    expect(trip.donuts).toBe(3);
  });

  it("makes every other recipe change the donut or the rules, and more when taken twice", () => {
    const read = (ids: string[]) => {
      const trip = new RoadTrip({ ...RoadTrip.start(1).toJSON(), taken: ids });
      const { spec, rules } = trip.mix();
      const kicks = (["smash", "coin", "close", "over", "air"] as const).map((feat) => rules.kickOf(feat));
      return JSON.stringify([{ ...spec, shape: null }, rules, kicks]);
    };
    const plain = read([]);
    for (const { id, most } of RECIPES.filter((recipe) => recipe.id !== "spare")) {
      expect(read([id]), id).not.toBe(plain);
      if (most > 1) expect(read([id, id]), id).not.toBe(read([id]));
    }
  });

  it("goes on after the app was closed, with the same street, recipes and offer", () => {
    const trip = tripAfter(3);
    trip.book(crash);
    trip.book(cup);
    const profile = new PlayerProfile(MOD_CATALOGUE);
    profile.trip = trip;
    const saved = SaveReader.read(JSON.stringify(profile.toSave()));
    const again = new PlayerProfile(MOD_CATALOGUE, saved).trip!;
    expect(again.toJSON()).toEqual(trip.toJSON());
    expect(again.stop.plan).toEqual(trip.stop.plan);
    expect(again.offer).toEqual(trip.offer);
  });

  it("forgets recipes that do not exist any more", () => {
    const trip = new RoadTrip({ ...RoadTrip.start(1).toJSON(), taken: ["butter", "rocket-fuel"] });
    expect(trip.recipes.map(({ recipe }) => recipe.id)).toEqual(["butter"]);
  });
});

describe("a road trip in the profile", () => {
  it("opens with the first medal", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    expect(profile.atlas.isOpen(TripRoute.ID)).toBe(false);
    profile.finishRun(finished({ score: STREETS[0]!.medals[0] }), STREETS[0]!, DAY);
    expect(profile.atlas.isOpen(TripRoute.ID)).toBe(true);
  });

  it("pays more for every cup, and writes the trip down when it is over", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const trip = profile.startTrip(9, DAY);
    const first = profile.finishStop(finished({ score: 4000, reachedCup: true }), trip, DAY);
    expect(first).toMatchObject({ place: null, trip: { outcome: "cup", stop: 1, cups: 1, donuts: 3, total: 4000 } });
    trip.take(trip.offer[0]!);
    const second = profile.finishStop(finished({ score: 4000, reachedCup: true }), trip, DAY);
    expect(second.pay.cup).toBeGreaterThan(first.pay.cup);
    trip.take(trip.offer.find(({ id }) => id !== "spare")!);
    const fails = [1, 2, 3].map(() => profile.finishStop(finished({ score: 500 }), trip, DAY));
    expect(fails.map((report) => report.trip!.outcome)).toEqual(["again", "again", "over"]);
    expect(fails[2]).toMatchObject({ place: 1, isBest: true, trip: { total: 8500, cups: 2 } });
    expect(profile.trip).toBeNull();
    expect(profile.scores.top(TripRoute.ID)).toEqual([{ score: 8500, distance: 2, day: DAY }]);
  });

  it("counts the points of a trip that was left for a new one", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    profile.finishStop(finished({ score: 800 }), profile.startTrip(9, DAY), DAY);
    profile.startTrip(10, DAY);
    expect(profile.scores.best(TripRoute.ID)).toBe(800);
    profile.startTrip(11, DAY); // nothing happened on this one
    expect(profile.scores.top(TripRoute.ID)).toHaveLength(1);
  });
});

describe("HouseRules", () => {
  const plan = { ...STREETS[0]!, luck: 5 };
  const roll = (change: (rules: HouseRules) => void) => {
    const rules = new HouseRules();
    change(rules);
    const run = new Run(new Level(plan), RoadTrip.LOADOUT.build(), rules);
    return new Bot(run, 1, seededRandom(4)).play();
  };

  it("lets feats push the donut", () => {
    const fastest = (feat: "coin" | "power") => roll((rules) => rules.addKick(feat, 4)).topSpeed;
    const plain = roll(() => {}).topSpeed;
    expect(fastest("coin")).toBeGreaterThan(plain);
    expect(fastest("power")).toBeGreaterThan(plain);
  });

  it("starts a run with the power-ups from the lunch box", () => {
    const rules = new HouseRules();
    rules.headStart.push("shield", "espresso");
    const run = new Run(new Level(plan), RoadTrip.LOADOUT.build(), rules);
    expect(run.powers.running).toHaveLength(0);
    run.hold(1, 0);
    run.release();
    expect(run.powers.running.map(({ powerUp }) => powerUp.kind).sort()).toEqual(["espresso", "shield"]);
  });
});
