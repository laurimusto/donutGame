import { after, listen, rolling } from "./testRoad";
import { Vector3 } from "three";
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
level.luck = () => 0.5;
const loadout = (mods: ModLevels) => new ModLoadout(MOD_CATALOGUE, mods);
const newRun = (mods: ModLevels = {}) => {
  level.reset();
  return new Run(level, loadout(mods).build());
};
const play = (mods: ModLevels, pull = 1, skill = 1) => new Bot(newRun(mods), skill, seededRandom(4)).play(pull);

describe("a full run", () => {
  it("gives a new player a fair first distance", () => {
    // Somebody who has never played steers late and misses a lot.
    const tries = [1, 2, 3, 4, 5].map((seed) => new Bot(newRun(), 0.45, seededRandom(seed)).play().distance);
    const usual = tries.sort((a, b) => a - b)[2]!;
    expect(usual).toBeGreaterThan(150);
    expect(usual).toBeLessThan(700);
  });

  it("is repeatable: same input, same result", () => {
    const [a, b] = [play({ glaze: 2, band: 1 }), play({ glaze: 2, band: 1 })];
    expect(a.distance).toBe(b.distance);
    expect(a.score).toBe(b.score);
  });

  it("starts fast even without upgrades, and much faster with a better slingshot", () => {
    const speedAfterLaunch = (mods: ModLevels) => {
      const run = newRun(mods);
      run.hold(1, 0);
      run.release();
      while (run.band.isHooked || run.distance < 12) run.advance(1 / 240);
      return run.speed * 3.6;
    };
    const plain = speedAfterLaunch({});
    expect(plain).toBeGreaterThan(80);
    for (const part of ["band", "posts", "runway"]) expect(speedAfterLaunch({ [part]: 10 }), part).toBeGreaterThan(plain * 1.12);
    expect(speedAfterLaunch({ band: 10, posts: 10, runway: 10 })).toBeGreaterThan(plain * 1.6);
  });

  it("keeps the speed of the launch: nothing is lost to sliding", () => {
    const run = newRun();
    run.hold(1, 0);
    run.release();
    while (run.band.isHooked) run.advance(1 / 240);
    const start = run.donut.speed;
    while (run.distance < 12) run.advance(1 / 240);
    expect(run.donut.speed).toBeGreaterThan(start * 0.97);
  });

  it("gets clearly faster on every hill, even as a lumpy beginner's donut", () => {
    const bare = new Level({ ...bakeryHill, lanes: [], pads: [], powerUps: [], props: [], obstacles: [], ramps: [], syrup: [], bridges: [], gates: [], walls: [] });
    for (const [top, foot] of [[140, 200], [276, 338], [422, 484]] as const) {
      const run = new Run(bare, loadout({}).build());
      run.hold(1, 0);
      run.release();
      while (run.band.isHooked) run.advance(1 / 240);
      const speed = 12;
      run.donut.position.set(0, bare.hills.heightAt(top) + 0.56, -top);
      run.donut.velocity.set(0, 0, -speed);
      while (run.distance < foot && run.phase === "rolling") run.advance(1 / 60);
      expect((run.donut.speed - speed) * 1.35 * 3.6, `hill at ${top} m, km/h gained`).toBeGreaterThan(15);
    }
  });

  it("goes further and gets away faster with a full pull than with a small one", () => {
    const usual = (pull: number) => {
      const tries = [1, 2, 3, 4, 5].map((seed) => new Bot(newRun(), 0.45, seededRandom(seed)).play(pull).distance);
      return tries.sort((a, b) => a - b)[2]!;
    };
    expect(usual(1)).toBeGreaterThan(usual(0.3) * 1.3);
    const secondsTo50 = (pull: number) => {
      const run = newRun();
      run.hold(pull, 0);
      run.release();
      while (run.distance < 50) run.advance(1 / 240);
      return run.seconds;
    };
    expect(secondsTo50(1)).toBeLessThan(secondsTo50(0.3) * 0.6);
  });

  it("can reach the coffee, and then floats in it", () => {
    const run = play({ glaze: 6, band: 6, studs: 6, jelly: 6, dough: 5, fizz: 6, crust: 4 });
    expect(run.reachedCup).toBe(true);
    expect(run.distance).toBe(bakeryHill.length);
    run.advance(1);
    expect(run.donut.position.y).toBeGreaterThan(level.cup.centre.y - 0.4);
  });

  it("leads a donut on the pavement to the door, on both sides, slow or fast", () => {
    for (const x of [-8, -6.5, 6.5, 8]) {
      for (const speed of [10, 20, 45]) {
        const run = newRun({ band: 5 });
        run.hold(1, 0);
        run.release();
        while (run.band.isHooked) run.advance(1 / 240);
        const s = bakeryHill.length - 24;
        run.donut.position.copy(level.placeAt(x, s)).y += run.donut.shape.outerRadius;
        run.donut.setMotion(new Vector3(0, 0, -speed), new Vector3(-speed / run.donut.shape.outerRadius, 0, 0));
        while (run.phase === "rolling" && !run.reachedCup) run.advance(1 / 60);
        expect(run.reachedCup, `x ${x}, ${speed} m/s`).toBe(true);
      }
    }
  });

  it("waits for a donut that flies over the door and drops from high up", () => {
    const run = newRun();
    run.hold(1, 0);
    run.release();
    while (run.band.isHooked) run.advance(1 / 240);
    run.donut.position.set(2, level.hills.heightAt(bakeryHill.length) + 60, -bakeryHill.length + 6);
    run.donut.velocity.set(0, 0, -12);
    while (run.phase === "rolling" && !run.reachedCup) run.advance(1 / 60);
    expect(run.reachedCup).toBe(true);
    run.advance(1.5);
    for (let i = 0; i < 60 * 8; i++) run.advance(1 / 60);
    // The coffee turns slowly and brings it to the middle.
    expect(Math.hypot(run.donut.position.x, run.donut.position.z - level.cup.centre.z)).toBeLessThan(0.6);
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
    run.listener = { onCoin: noise, onSmash: noise, onPad: noise, onPowerUp: noise, onCrumb: noise, onCrush: noise, onStunt: noise, onBridge: noise, onLeap: noise, onTreasure: noise, onLuck: noise, onImpact: noise, onSave: noise, onShred: () => {}, onSplash: noise } satisfies RunListener;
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
    const full = Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, 15]));
    expect(new Coach(loadout(full)).advise(play({}))).toBeNull();
    expect(new Coach(loadout({ ...full, honey: 14 })).advise(play({}))!.mod.id).toBe("honey");
  });
});

describe("A crash at very high speed", () => {
  const wall = { obstacles: [{ kind: "van" as const, at: 60, x: 0 }] };

  it("breaks the donut into pieces and ends the run", () => {
    const run = rolling(wall, { speed: 28 });
    const listener = listen(run);
    after(run, 3);
    expect(listener.onShred).toHaveBeenCalledTimes(1);
    expect(run.isShredded && run.phase === "over" && run.endedByCrash).toBe(true);
    expect(run.donut.speed).toBe(0);
  });

  it("leaves a slow donut in one piece, and one with a shield", () => {
    expect(after(rolling(wall, { speed: 9 }), 6).isShredded).toBe(false);
    const safe = rolling({ ...wall, powerUps: [{ kind: "shield", at: 30, x: 0 }] }, { speed: 28 });
    expect(after(safe, 3).isShredded).toBe(false);
  });
});
