import { describe, expect, it } from "vitest";
import { Coach } from "../../src/game/Coach";
import { Run, type RunListener } from "../../src/game/Run";
import { Level } from "../../src/level/Level";
import { bakeryHill } from "../../src/level/streets/bakeryHill";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { ModLoadout, type ModLevels } from "../../src/mods/ModLoadout";
import { GRAVITY } from "../../src/physics/forces/Gravity";
import { seededRandom } from "../../src/seededRandom";
import { Bot } from "../../tools/Bot";

const level = new Level(bakeryHill);
const loadout = (mods: ModLevels) => new ModLoadout(MOD_CATALOGUE, mods);
const newRun = (mods: ModLevels = {}) => {
  level.reset();
  return new Run(level, loadout(mods).build());
};
const play = (mods: ModLevels, pull = 1) => new Bot(newRun(mods), 1, seededRandom(4)).play(pull);

describe("a full run", () => {
  it("gives a new player a fair first distance", () => {
    const run = play({});
    expect(run.phase).toBe("over");
    expect(run.distance).toBeGreaterThan(150);
    expect(run.distance).toBeLessThan(600);
  });

  it("is repeatable: same input, same result", () => {
    const [a, b] = [play({ glaze: 2, band: 1 }), play({ glaze: 2, band: 1 })];
    expect(a.distance).toBe(b.distance);
    expect(a.score).toBe(b.score);
  });

  it("starts fast even without upgrades, and much faster with a better band", () => {
    const speedAfterLaunch = (band: number) => {
      const run = newRun({ band });
      run.hold(1, 0);
      run.release();
      while (run.band.isHooked) run.advance(1 / 240);
      return run.speed * 3.6;
    };
    expect(speedAfterLaunch(0)).toBeGreaterThan(70);
    expect(speedAfterLaunch(10)).toBeGreaterThan(speedAfterLaunch(0) * 1.8);
  });

  it("goes further with a full pull than with a small one", () => {
    expect(play({}, 1).distance).toBeGreaterThan(play({}, 0.3).distance);
  });

  it("can reach the coffee, and then floats in it", () => {
    const run = play({ glaze: 6, band: 6, studs: 6, jelly: 6, dough: 5, fizz: 6, crust: 4 });
    expect(run.reachedCup).toBe(true);
    expect(run.distance).toBe(bakeryHill.length);
    run.advance(1);
    expect(run.donut.position.y).toBeGreaterThan(level.cup.centre.y - 0.4);
  });

  it("counts metres and feats as points", () => {
    const run = play({ band: 4, studs: 4, glaze: 3 });
    expect(run.score).toBe(Math.floor(run.distance) + run.sheet.featPoints);
    expect(run.tally.coins).toBeGreaterThan(0);
    expect(run.sheet.featPoints).toBeGreaterThan(run.tally.coins * 10 - 1);
  });

  it("gives the same score with and without somebody listening", () => {
    const quiet = play({ band: 3 });
    const run = newRun({ band: 3 });
    const noise = () => {};
    run.listener = { onCoin: noise, onSmash: noise, onPad: noise, onStunt: noise, onImpact: noise, onSave: noise, onSplash: noise } satisfies RunListener;
    expect(new Bot(run, 1, seededRandom(4)).play().score).toBe(quiet.score);
  });

  it("explains where the energy went, within 5 %", () => {
    const run = newRun();
    run.hold(1, 0);
    run.release();
    while (run.band.isHooked) run.advance(1 / 240);
    const energy = () => run.donut.kineticEnergy + run.donut.mass * GRAVITY * run.donut.position.y;
    const [before, booked] = [energy(), run.world.energy.total];
    for (let i = 0; i < 240 * 2; i++) run.advance(1 / 240);
    const lost = before - energy();
    expect(lost).toBeGreaterThan(1000);
    expect((run.world.energy.total - booked) / lost).toBeCloseTo(1, 1);
  });
});

describe("a crash into a car", () => {
  /** Straight at the first van, with nobody at the wheel. */
  const crash = (mods: ModLevels) => {
    const run = newRun(mods);
    const car = level.obstacles[0]!;
    run.hold(1, 0);
    run.release();
    while (run.band.isHooked) run.advance(1 / 240);
    const s = car.plan.at - car.halfDepth - 6;
    run.donut.position.set(car.plan.x, level.hills.heightAt(s) + run.donut.shape.outerRadius, -s);
    run.donut.velocity.set(0, -1, -15);
    while (run.phase !== "over" && run.distance < car.plan.at + 25) run.advance(1 / 60);
    return run;
  };

  it("ends the run without a crust, and the coach says so", () => {
    const run = crash({});
    expect(run.endedByCrash).toBe(true);
    const advice = new Coach(loadout({})).advise(run)!;
    expect(advice.mod.id).toBe("crust");
  });

  it("is survived with a crispy crust", () => {
    const run = crash({ crust: 3 });
    expect(run.tally.saves).toBe(1);
    expect(run.distance).toBeGreaterThan(level.obstacles[0]!.plan.at + 20);
  });
});

describe("Coach", () => {
  it("never recommends an upgrade that has the top level", () => {
    const full = Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, 10]));
    expect(new Coach(loadout(full)).advise(play({}))).toBeNull();
    expect(new Coach(loadout({ ...full, honey: 9 })).advise(play({}))!.mod.id).toBe("honey");
  });
});
