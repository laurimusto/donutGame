import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RunTape, type TapeMark } from "../../src/game/ghosts/RunTape";
import { TapeShelf } from "../../src/game/ghosts/TapeShelf";
import { DailyOuting, StreetOuting } from "../../src/game/outings/StreetOuting";
import { TripOuting } from "../../src/game/outings/TripOuting";
import { PlayerProfile } from "../../src/game/PlayerProfile";
import { Run } from "../../src/game/Run";
import { RoadTrip } from "../../src/game/trip/RoadTrip";
import { Level } from "../../src/level/Level";
import { STREETS } from "../../src/level/streets";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { FinishCup } from "../../src/level/FinishCup";
import { StreetSection } from "../../src/level/StreetSection";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { ModLoadout } from "../../src/mods/ModLoadout";
import { SaveReader } from "../../src/save/SaveReader";
import { seededRandom } from "../../src/seededRandom";
import { Bot } from "../../tools/Bot";

const DAY = "2026-12-24";
const bakery = STREETS[0]!;
const mark = (): TapeMark => ({ s: 0, x: 0, lift: 0 });
const roll = (plan = bakery, seed = 4) => {
  const donut = new ModLoadout(MOD_CATALOGUE, { band: 3, glaze: 3 }).build();
  return new Bot(new Run(new Level({ ...plan, luck: 1 }), donut), 0.9, seededRandom(seed)).play();
};
/** The same run with some other numbers. */
const pretend = (run: Run, changes: Partial<Run>): Run =>
  Object.create(run, Object.fromEntries(Object.entries(changes).map(([name, value]) => [name, { value }]))) as Run;

describe("RunTape", () => {
  it("shows the donut where it really was", () => {
    const run = new Run(new Level({ ...bakery, luck: 1 }), new ModLoadout(MOD_CATALOGUE, { band: 3, glaze: 3, jelly: 3 }).build());
    const bot = new Bot(run, 0.9, seededRandom(4));
    const seen: { t: number; s: number; x: number }[] = [];
    run.hold(1, 0);
    run.release();
    while (run.phase === "rolling" && !run.reachedCup && run.seconds < 90) {
      bot.think(1 / 60);
      run.advance(1 / 60);
      seen.push({ t: run.seconds, s: -run.donut.position.z, x: run.donut.position.x });
    }
    const { tape } = run;
    expect(tape.seconds).toBeGreaterThan(8);
    expect(tape.distance).toBeCloseTo(-run.donut.position.z, 3);
    const off = seen.filter(({ t }) => t < tape.seconds - RunTape.EVERY).map(({ t, s, x }) => {
      const spot = tape.readAt(t, mark());
      return Math.hypot(spot.s - s, spot.x - x);
    });
    // Only a crash between two marks may cut a corner.
    expect(off.filter((metres) => metres > 0.8).length / off.length).toBeLessThan(0.02);
    expect(Math.max(...off)).toBeLessThan(1.6);
    expect([...off].sort((a, b) => a - b)[Math.floor(off.length / 2)]).toBeLessThan(0.1); // one step of the physics at 30 m/s is 9 cm
  });

  it("survives saving, and stays small", () => {
    const { tape } = roll();
    const text = JSON.stringify(tape);
    expect(text.length).toBeLessThan(6000);
    const again = RunTape.read(JSON.parse(text))!;
    for (const t of [0, 1.1, 4.7, tape.seconds, tape.seconds + 20]) {
      const [a, b] = [tape.readAt(t, mark()), again.readAt(t, mark())];
      expect(b.s).toBeCloseTo(a.s, 1);
      expect(b.x).toBeCloseTo(a.x, 1);
      expect(b.lift).toBeCloseTo(a.lift, 1);
    }
    expect(again.readAt(tape.seconds + 20, mark()).s).toBeCloseTo(tape.distance, 1);
  });

  it("does not trust broken data", () => {
    for (const broken of [null, "tape", [], [1, 2, 3], [1, 2, 3, 4], [1, 2, null, 4, 5, 6]]) expect(RunTape.read(broken)).toBeNull();
  });
});

describe("the player's own ghosts", () => {
  it("keeps the best run of every street, also after the app was closed", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const outing = new StreetOuting(profile, bakery);
    const run = roll();
    outing.finish(run);
    const kept = profile.tapes.of(bakery.id)!;
    expect(kept.distance).toBeCloseTo(run.tape.distance, 3);
    outing.finish(pretend(roll(bakery, 5), { score: 1 })); // worse, so not kept
    expect(profile.tapes.of(bakery.id)).toBe(kept);
    const again = new PlayerProfile(MOD_CATALOGUE, SaveReader.read(JSON.stringify(profile.toSave())));
    expect(again.tapes.of(bakery.id)!.distance).toBeCloseTo(kept.distance, 1);
  });

  it("reads saves from before the ghosts, and broken tapes", () => {
    expect(new PlayerProfile(MOD_CATALOGUE, SaveReader.read('{"version":2,"coins":5}')).tapes.of(bakery.id)).toBeNull();
    const broken = SaveReader.read('{"version":2,"tapes":{"bakery-hill":{"marks":"no"},"moon-cake":7}}');
    expect(new PlayerProfile(MOD_CATALOGUE, broken).tapes.of(bakery.id)).toBeNull();
  });

  it("forgets the Daily Street of yesterday", () => {
    const shelf = new TapeShelf();
    const { tape } = roll();
    shelf.keep(DailyStreet.ID, tape, DAY);
    shelf.keepOnly(DailyStreet.ID, DAY);
    expect(shelf.of(DailyStreet.ID)).toBe(tape);
    shelf.keepOnly(DailyStreet.ID, "2026-12-25");
    expect(shelf.of(DailyStreet.ID)).toBeNull();
  });
});

describe("who rolls next to the player", () => {
  const tapes = [roll().tape, roll().tape, roll().tape];
  /** Somebody who has rolled a few times. */
  const regular = (runs = 5) => new PlayerProfile(MOD_CATALOGUE, { ...new PlayerProfile(MOD_CATALOGUE).toSave(), runs });
  const withBest = (score: number) => {
    const profile = regular();
    if (score) profile.scores.add(bakery.id, { score, distance: 500, day: DAY });
    profile.tapes.keep(bakery.id, tapes[0]!, DAY);
    return new StreetOuting(profile, bakery, tapes);
  };

  it("is Bagel, Pretzel and Croissant, until all three are beaten. Then it is the own best run", () => {
    const names = (score: number) => withBest(score).racers.map(({ name }) => name);
    expect(names(0)).toEqual(["Bagel", "Pretzel", "Croissant"]);
    expect(names(bakery.medals[1])).toEqual(["Bagel", "Pretzel", "Croissant"]);
    expect(names(bakery.medals[2])).toEqual(["Your best"]);
    // Somebody who won gold before the game kept the best runs.
    const veteran = regular();
    veteran.scores.add(bakery.id, { score: bakery.medals[2], distance: 1000, day: DAY });
    expect(new StreetOuting(veteran, bakery, tapes).racers).toHaveLength(3);
    // New players have the road for themselves.
    expect(new StreetOuting(regular(2), bakery, tapes).racers).toHaveLength(0);
  });

  it("counts down to the next score, and the own best stands in between", () => {
    const names = (score: number) => withBest(score).targets.map(({ name }) => name);
    expect(names(0)).toEqual(["Bagel", "Pretzel", "Croissant"]);
    expect(names(bakery.medals[0] + 50)).toEqual(["Bagel", "your best", "Pretzel", "Croissant"]);
    expect(names(bakery.medals[2] + 50)).toEqual(["Bagel", "Pretzel", "Croissant", "your best"]);
  });

  it("is only the own best on the Daily Street", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const outing = new DailyOuting(profile, new DailyStreet(DAY));
    expect(outing.racers).toHaveLength(0);
    outing.finish(roll(outing.plan));
    expect(outing.racers.map(({ name }) => name)).toEqual(["Your best"]);
  });

  it("is the last try on a road trip", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const outing = new TripOuting(profile, RoadTrip.start(3));
    expect(outing.racers).toHaveLength(0);
    const { tape } = roll();
    outing.finish(pretend(roll(), { reachedCup: false, tape }));
    expect(outing.racers).toEqual([{ name: "Last try", medal: null, tape }]);
    expect(outing.targets).toHaveLength(0);
  });
});

describe.each(STREETS.map((plan) => [plan.name, plan] as const))("the recorded rivals on %s", (_name, plan) => {
  const recordings = JSON.parse(readFileSync(`public/ghosts/${plan.id}.json`, "utf8")) as { medal: string; score: number; marks: number[] }[];

  it("fit to the medals and to the street. If not: npm run ghosts", () => {
    expect(recordings.map(({ medal }) => medal)).toEqual(["bronze", "silver", "gold"]);
    recordings.forEach(({ score, marks }, i) => {
      expect(Math.abs(score / plan.medals[i]! - 1), `score ${score}`).toBeLessThan(0.08);
      const tape = RunTape.read(marks)!;
      expect(tape.distance).toBeLessThan(plan.length + FinishCup.RADIUS * 2); // still inside the cup
      for (let t = 0; t < tape.seconds; t += 0.5) {
        const { s, x, lift } = tape.readAt(t, mark());
        expect(Math.abs(x), `side at ${s.toFixed(0)} m`).toBeLessThan(StreetSection.WALL);
        expect(lift).toBeLessThan(40);
      }
    });
    expect(RunTape.read(recordings[2]!.marks)!.distance).toBeGreaterThan(plan.length * 0.78);
  });
});
