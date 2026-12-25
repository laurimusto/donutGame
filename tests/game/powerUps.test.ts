import { describe, expect, it } from "vitest";
import { POWER_UPS } from "../../src/game/powerups/catalogue";
import type { Run } from "../../src/game/Run";
import { POWER_UP_KINDS, type PowerUpKind } from "../../src/level/PowerUpField";
import { after, listen, rolling } from "./testRoad";

const take = (run: Run, kind: PowerUpKind) => run.powers.take(POWER_UPS[kind]);
describe("a bubble on the road", () => {
  it("is taken once, gives points, and tells the rest of the game", () => {
    const run = rolling({ powerUps: [{ kind: "espresso", at: 40, x: 0.5 }] });
    const { onPowerUp } = listen(run);
    after(run, 2);
    expect(onPowerUp).toHaveBeenCalledTimes(1);
    expect(onPowerUp.mock.calls[0]![0].kind).toBe("espresso");
    expect(run.tally.powerUps).toBe(1);
    expect(run.sheet.featPoints).toBeGreaterThan(0);
  });

  it("stays where it is when the donut goes past", () => {
    const run = after(rolling({ powerUps: [{ kind: "espresso", at: 40, x: 3.5 }] }), 2);
    expect(run.tally.powerUps).toBe(0);
    expect(run.level.powerUps.items[0]!.taken).toBe(false);
  });

  it("is back for the next run", () => {
    const run = after(rolling({ powerUps: [{ kind: "double", at: 40, x: 0 }] }), 2);
    expect(run.level.powerUps.items[0]!.taken).toBe(true);
    run.level.reset();
    expect(run.level.powerUps.items[0]!.taken).toBe(false);
  });
});

describe("power-ups", () => {
  it("there is one for each kind, with a name the player can read", () => {
    for (const kind of POWER_UP_KINDS) {
      expect(POWER_UPS[kind].kind).toBe(kind);
      expect(POWER_UPS[kind].title.length).toBeGreaterThan(4);
    }
  });

  it("espresso: clearly faster within two seconds", () => {
    const [plain, wired] = [rolling(), rolling()];
    take(wired, "espresso");
    expect(after(wired, 1.5).speed * 3.6).toBeGreaterThan(after(plain, 1.5).speed * 3.6 + 20);
    expect(wired.turbo.isBurning).toBe(false);
  });

  it("magnet: takes coins from the whole road, and then stops", () => {
    const coins = [{ from: 30, to: 60, fromX: 3.5, toX: 3.5, count: 6 }];
    const run = rolling({ coins });
    take(run, "magnet");
    expect(after(run, 2.5).tally.coins).toBe(6);
    after(run, 7);
    expect(run.magnetReach).toBe(0);
    expect(run.powers.running).toEqual([]);
  });

  it("giant: grows, keeps its speed, flattens a car, and shrinks again", () => {
    const run = rolling({ obstacles: [{ kind: "van", at: 60, x: 0 }] });
    const { onCrush } = listen(run);
    take(run, "giant");
    after(run, 0.6);
    expect(run.donut.size).toBeCloseTo(1.75, 1);
    expect(run.donut.speed).toBeGreaterThan(14);
    after(run, 2);
    expect(onCrush).toHaveBeenCalledTimes(1);
    expect(run.tally.crushed).toBe(1);
    expect(run.distance).toBeGreaterThan(64);
    after(run, 6);
    expect(run.donut.size).toBe(1);
  });

  it("without the giant the same car ends the run", () => {
    const run = after(rolling({ obstacles: [{ kind: "van", at: 60, x: 0 }] }), 8);
    expect(run.distance).toBeLessThan(60);
    expect(run.endedByCrash).toBe(true);
  });

  it("shield: takes one crash, keeps nearly all speed, and is gone", () => {
    const run = rolling({ obstacles: [{ kind: "hatchback", at: 60, x: 0 }, { kind: "hatchback", at: 160, x: 0 }] });
    const { onSave } = listen(run);
    take(run, "shield");
    after(run, 4.5);
    expect(onSave).toHaveBeenCalledWith(0, true);
    expect(run.tally.saves).toBe(1);
    expect(run.powers.has("shield")).toBe(false);
    expect(run.distance).toBeGreaterThan(75);
    after(run, 12);
    expect(run.distance).toBeLessThan(160); // the second car is not free any more
  });

  it("bounce: throws the donut over a car", () => {
    const run = rolling({ obstacles: [{ kind: "van", at: 38, x: 0 }] });
    take(run, "bounce");
    let highest = 0;
    for (let i = 0; i < 90; i++) {
      run.advance(1 / 60);
      highest = Math.max(highest, run.donut.position.y - run.level.hills.heightAt(-run.donut.position.z));
    }
    expect(highest).toBeGreaterThan(3.5);
    expect(run.tally.over).toBe(1);
    expect(run.powers.running).toEqual([]);
  });

  it("double: every feat counts twice, for a while", () => {
    const run = rolling();
    take(run, "double");
    expect(run.sheet.award("smash")).toBe(50);
    after(run, 9);
    expect(run.sheet.award("smash")).toBe(25);
  });

  it("a second bubble of the same kind starts the time again", () => {
    const run = rolling();
    take(run, "magnet");
    after(run, 3);
    expect(run.powers.running[0]!.left).toBeLessThan(0.7);
    take(run, "magnet");
    expect(run.powers.running).toHaveLength(1);
    expect(run.powers.running[0]!.left).toBe(1);
  });
});

describe("a stripe of icing", () => {
  const stripe = [{ from: 30, to: 90, x: 0, halfWidth: 1.2 }];

  it("makes the donut faster on flat road, also with the first, lumpy shape", () => {
    for (const kneading of [0, 1]) {
      const run = rolling({ lanes: stripe }, { speed: 14, kneading });
      const before = run.donut.speed;
      while (run.distance < 88) run.advance(1 / 60);
      expect((run.donut.speed - before) * 1.35 * 3.6).toBeGreaterThan(12); // km/h on the screen
    }
  });

  it("even takes the donut up a hill without losing speed", () => {
    const uphill = { hills: [[-40, 0.4], [0, 0], [28, -0.2], [92, 8.1], [930, 8]] as const, lanes: stripe };
    const [bare, iced] = [rolling({ ...uphill, lanes: [] }), rolling(uphill)];
    for (const run of [bare, iced]) while (run.distance < 88 && run.phase === "rolling") run.advance(1 / 60);
    expect(iced.donut.speed).toBeGreaterThan(14.5);
    expect(bare.donut.speed).toBeLessThan(11);
  });
});
