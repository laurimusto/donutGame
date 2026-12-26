import { describe, expect, it } from "vitest";
import { Run } from "../../src/game/Run";
import { SchoolOuting } from "../../src/game/outings/SchoolOuting";
import { PlayerProfile } from "../../src/game/PlayerProfile";
import { Level } from "../../src/level/Level";
import { STREETS } from "../../src/level/streets";
import { donutSchool } from "../../src/level/streets/donutSchool";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { seededRandom } from "../../src/seededRandom";
import { Bot } from "../../tools/Bot";

const level = new Level(donutSchool);
const lesson = (pull: number, skill: number, seed: number) => {
  level.luck = seededRandom(seed);
  level.reset();
  const { spec, rules } = new SchoolOuting(new PlayerProfile(MOD_CATALOGUE), donutSchool).bake();
  return new Bot(new Run(level, spec, rules), skill, seededRandom(seed), 1).play(pull);
};

describe("the Donut School", () => {
  it("shows its tips in order, each one before the next begins", () => {
    const at = donutSchool.tips!.map((tip) => tip.at);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(at.at(-1)).toBeLessThan(donutSchool.length - 40);
  });

  it("can be passed by somebody who steers badly, with any pull that feels like one", () => {
    const tries = [0.5, 0.75, 1].flatMap((pull) => [1, 2, 3, 4].map((seed) => lesson(pull, 0.35, seed)));
    const passed = tries.filter((run) => run.reachedCup);
    expect(passed.length).toBeGreaterThanOrEqual(tries.length - 1);
    for (const run of passed) expect(run.seconds).toBeLessThan(70);
  }, 30_000);

  it("is passed by somebody who does nothing at all, and the donut never lies down", () => {
    level.luck = seededRandom(1);
    level.reset();
    const { spec, rules } = new SchoolOuting(new PlayerProfile(MOD_CATALOGUE), donutSchool).bake();
    const run = new Run(level, spec, rules);
    run.hold(0.6, 0);
    run.release();
    let lying = 0;
    for (let t = 0; t < 120 && !run.reachedCup && run.phase !== "over"; t += 1 / 60) {
      run.advance(1 / 60);
      if (Math.abs(run.donut.axis.y) > 0.75) lying++;
    }
    expect(run.reachedCup).toBe(true);
    expect(run.tally.holes).toBe(0);
    expect(lying).toBe(0);
  });

  it("lets a careful player try everything: power-up, jump and door", () => {
    const run = lesson(0.8, 1, 3);
    expect(run.tally).toMatchObject({ doors: 1, bridges: 1 });
    expect(run.tally.powerUps).toBeGreaterThan(0);
    expect(run.tally.hops).toBeGreaterThan(0);
  });

  it("is no street of the list, and gives nothing twice", () => {
    expect(STREETS).not.toContain(donutSchool);
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const outing = new SchoolOuting(profile, donutSchool);
    expect(outing.isDone).toBe(false);
    const run = lesson(0.8, 1, 3);
    expect(outing.finish(run).pay.total).toBeGreaterThan(0);
    expect(outing.isDone).toBe(true);
    expect(outing.finish(run).pay.total).toBe(0);
    expect(profile.atlas.medals).toBe(0);
  });
});
