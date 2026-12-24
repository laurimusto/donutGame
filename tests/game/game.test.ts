import { describe, expect, it } from "vitest";
import { PlayerProfile } from "../../src/game/PlayerProfile";
import { Run } from "../../src/game/Run";
import { bakeryHill } from "../../src/level/bakeryHill";
import { Level } from "../../src/level/Level";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { ModLoadout } from "../../src/mods/ModLoadout";
import { GRAVITY } from "../../src/physics/forces/Gravity";
import { parseSave } from "../../src/save/stores";
import { Bot } from "../../tools/Bot";

const level = new Level(bakeryHill);
const play = (mods: Record<string, number>, pull = 1) => {
  level.reset();
  return new Bot(new Run(level, new ModLoadout(MOD_CATALOGUE, mods).build())).play(pull);
};

describe("a full run", () => {
  it("gives a new player a fair first distance", () => {
    const run = play({});
    expect(run.phase).toBe("over");
    expect(run.distance).toBeGreaterThan(80);
    expect(run.distance).toBeLessThan(420);
  });

  it("is repeatable: same input, same result", () => {
    expect(play({ glaze: 2, band: 1 }).distance).toBe(play({ glaze: 2, band: 1 }).distance);
  });

  it("goes further when the donut is slippery", () => {
    expect(play({ glaze: 5 }).distance).toBeGreaterThan(play({}).distance * 1.5);
  });

  it("goes further with a full pull than with a small one", () => {
    expect(play({}, 1).distance).toBeGreaterThan(play({}, 0.3).distance);
  });

  it("can reach the coffee, and then floats in it", () => {
    const run = play({ glaze: 4, band: 4, studs: 4, jelly: 4, dough: 4, fizz: 4 });
    expect(run.reachedCup).toBe(true);
    expect(run.distance).toBe(bakeryHill.length);
    expect(run.donut.position.y).toBeGreaterThan(level.cup.centre.y - 0.4);
  });

  it("explains where the energy went, within 5 %", () => {
    level.reset();
    const run = new Run(level, new ModLoadout(MOD_CATALOGUE).build());
    run.hold(1, 0);
    run.release();
    while (run.band.isHooked) run.advance(1 / 240);
    const energy = () => run.donut.kineticEnergy + run.donut.mass * GRAVITY * run.donut.position.y;
    const [before, booked] = [energy(), run.world.energy.total];
    for (let i = 0; i < 240 * 5; i++) run.advance(1 / 240);
    const lost = before - energy();
    expect(lost).toBeGreaterThan(1000);
    expect((run.world.energy.total - booked) / lost).toBeCloseTo(1, 1);
  });
});

describe("PlayerProfile", () => {
  const result = { distance: 140.7, distanceCoins: 20, pickedCoins: 15, reachedCup: false };

  it("pays coins and remembers the best run", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const start = profile.coins;
    expect(profile.finishRun(result).isBest).toBe(true);
    expect(profile.finishRun({ ...result, distance: 90 }).isBest).toBe(false);
    expect(profile.best).toBe(140);
    expect(profile.coins).toBe(start + 70);
  });

  it("only sells what the player can pay for", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const glaze = MOD_CATALOGUE[0]!;
    expect(profile.buy(glaze)).toBe(false);
    profile.finishRun({ ...result, reachedCup: true });
    const before = profile.coins;
    expect(profile.buy(glaze)).toBe(true);
    expect(profile.coins).toBe(before - glaze.priceOf(1));
  });

  it("lets a new player buy something after a short first run", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    expect(profile.canBuySomething).toBe(false);
    profile.finishRun({ distance: 45, distanceCoins: 6, pickedCoins: 0, reachedCup: false });
    expect(profile.canBuySomething).toBe(true);
  });

  it("survives saving and loading", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    profile.finishRun({ ...result, reachedCup: true });
    profile.buy(MOD_CATALOGUE[0]!);
    const copy = new PlayerProfile(MOD_CATALOGUE, parseSave(JSON.stringify(profile.toSave())));
    expect(copy.toSave()).toEqual(profile.toSave());
  });

  it("ignores broken save files", () => {
    expect(parseSave("not json")).toBeNull();
    expect(parseSave('{"version":7}')).toBeNull();
    expect(parseSave('{"version":1,"coins":-5,"mods":null}')).toMatchObject({ coins: 0, mods: {} });
  });
});
