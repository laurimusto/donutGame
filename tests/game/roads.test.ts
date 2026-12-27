import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { POWER_UPS } from "../../src/game/powerups/catalogue";
import { Run } from "../../src/game/Run";
import { Bridge, type BridgePlan } from "../../src/level/Bridge";
import type { FortuneKind } from "../../src/level/fortunes";
import { Level } from "../../src/level/Level";
import { LuckyGate } from "../../src/level/LuckyGate";
import { STREETS } from "../../src/level/streets";
import { DonutSpec } from "../../src/mods/DonutSpec";
import { GroundSample } from "../../src/physics/Ground";
import { Surface } from "../../src/physics/Surface";
import { seededRandom } from "../../src/seededRandom";
import { after, EMPTY_ROAD, listen, rolling, type Roll } from "./testRoad";

const bridge = (change: Partial<BridgePlan> = {}): BridgePlan => ({ at: 40, length: 80, x: 0, halfWidth: 1.4, hasRails: false, gaps: [], ...change });
const over = (change: Partial<BridgePlan> = {}, roll: Roll = {}): Run => rolling({ bridges: [bridge(change)] }, { from: 32, speed: 18, ...roll });
const lift = (run: Run) => run.donut.lowest - run.level.hills.heightAt(-run.donut.position.z);
const s = (run: Run) => -run.donut.position.z;

describe("a bridge", () => {
  const level = new Level({ ...EMPTY_ROAD, bridges: [bridge({ gaps: [{ at: 90, length: 4 }] })] });
  const [plan] = level.bridges;
  const heightAt = (x: number, at: number, feet?: number) => level.ground.sample(x, -at, new GroundSample(), feet).height - level.hills.heightAt(at);

  it("has a floor for those upstairs, and leaves the street to those below", () => {
    const floor = plan!.floorAt(80);
    expect(heightAt(0, 80, floor + 1)).toBeCloseTo(Bridge.HEIGHT, 5);
    expect(heightAt(0, 80, floor - 1)).toBeCloseTo(0, 5);
    expect(heightAt(2, 80, floor + 1)).toBeCloseTo(0, 5); // beside it
    expect(heightAt(0, 92, floor + 1)).toBeCloseTo(0, 5); // over the hole
  });

  it("starts at the height of the street and gets steeper without a step", () => {
    expect(plan!.liftAt(40)).toBe(0);
    for (let at = 41; at < 70; at++) expect(plan!.slopeAt(at)).toBeCloseTo((plan!.liftAt(at + 0.01) - plan!.liftAt(at - 0.01)) / 0.02, 3);
    expect(plan!.liftAt(66)).toBeCloseTo(Bridge.HEIGHT, 5);
  });

  it("carries the donut to its open end, and pays for it", () => {
    const run = over();
    const { onBridge } = listen(run);
    let highest = 0;
    after(run, 6, () => (highest = Math.max(highest, lift(run))));
    expect(highest).toBeGreaterThan(Bridge.HEIGHT - 0.2);
    expect(onBridge).toHaveBeenCalledTimes(1);
    expect(run.tally).toMatchObject({ bridges: 1, falls: 0 });
    expect(run.bridge).toBeNull();
    expect(lift(run)).toBeLessThan(0.4); // back on the street
  });

  it("is worth less when it has rails", () => {
    const points = (hasRails: boolean) => {
      const run = over({ hasRails });
      const { onBridge } = listen(run);
      after(run, 6);
      return onBridge.mock.calls[0]![1] as number;
    };
    expect(points(false)).toBeGreaterThan(points(true) * 2);
  });

  it("lets a donut fall off, unless it has rails", () => {
    const turn = (hasRails: boolean) => {
      const run = over({ hasRails });
      after(run, 2.6, () => (run.steering.steer = s(run) > 68 ? 1 : 0));
      return run;
    };
    const [open, safe] = [turn(false), turn(true)];
    expect(open.tally).toMatchObject({ falls: 1, bridges: 0 });
    expect(lift(open)).toBeLessThan(0.6);
    expect(safe.tally.falls).toBe(0);
  });

  it("has holes that only a jump clears, and pays for the jump", () => {
    const roll = (speed: number, jumps: boolean) => {
      const run = over({ gaps: [{ at: 90, length: 7 }] }, { speed });
      const { onLeap, onBridge } = listen(run);
      after(run, 8, () => jumps && run.canClearHole && run.jump());
      return { run, onLeap, onBridge };
    };
    for (const speed of [16, 30]) {
      expect(roll(speed, false).run.tally, `${speed} m/s`).toMatchObject({ bridges: 0, falls: 1, holes: 1 });
      const { run, onLeap, onBridge } = roll(speed, true);
      expect(run.tally, `${speed} m/s`).toMatchObject({ bridges: 1, falls: 0 });
      expect(onLeap).toHaveBeenCalledTimes(1);
      expect(run.pickedCoins).toBe(onLeap.mock.calls[0]![1] + onBridge.mock.calls[0]![2]);
    }
  });

  it("has no hole that a donut without upgrades cannot jump over, even at 55 km/h", () => {
    for (const plan of STREETS) {
      for (const bridge of plan.bridges.filter(({ gaps }) => gaps.length > 0)) {
        const run = new Run(new Level({ luck: 1, ...plan }), new DonutSpec());
        run.hold(0, 0);
        run.release();
        while (run.band.isHooked) run.advance(1 / 240);
        const floor = run.level.bridges.find((one) => one.plan === bridge)!;
        for (const hole of bridge.gaps) {
          const from = hole.at - 9;
          run.donut.reset(new Vector3(floor.middleAt(from), floor.floorAt(from) + run.donut.shape.outerRadius, -from));
          // A big gap says so on its board: it needs 75 km/h.
          const speed = plan.boards.some(({ text, at }) => text === "Big gap" && Math.abs(at - bridge.at) < 3) ? 15.5 : 11.4;
          const pace = new Vector3(0, run.level.hills.slopeAt(from), -1).setLength(speed);
          run.donut.setMotion(pace, new Vector3(-speed / run.donut.shape.outerRadius, 0, 0));
          run.advance(1 / 60); // it has to notice that it is upstairs now
          after(run, 1.5, () => {
            if (run.canClearHole) run.jump();
            run.steering.steer = Math.max(-1, Math.min(1, floor.middleAt(s(run) + 3) - run.donut.position.x));
          });
          expect(run.tally.holes, `${plan.name}, hole at ${hole.at.toFixed(0)} m`).toBe(0);
        }
      }
    }
  });

  it("lets the donut roll under it, and does not lift it up", () => {
    const run = over({ x: 3.4 }, { from: 62, x: 0.8 });
    let [highest, framesBelow] = [0, 0];
    after(run, 2.4, () => {
      run.steering.steer = Math.max(-1, Math.min(1, 3.4 - run.donut.position.x - run.donut.velocity.x * 0.5));
      highest = Math.max(highest, lift(run));
      if (run.level.bridges[0]!.carries(run.donut.position.x, s(run))) framesBelow++;
    });
    expect(framesBelow).toBeGreaterThan(40);
    expect(highest).toBeLessThan(0.4);
    expect(run.tally).toMatchObject({ bridges: 0, falls: 0 });
  });

  it("stops a donut that jumps under it", () => {
    const top = (withBridge: boolean) => {
      const run = rolling({ bridges: withBridge ? [bridge()] : [] }, { from: 75 });
      run.donut.position.y = run.level.hills.heightAt(75) + run.donut.shape.outerRadius;
      run.donut.leap(9.5);
      let highest = 0;
      after(run, 1, () => (highest = Math.max(highest, run.donut.position.y + run.donut.shape.outerRadius - run.level.hills.heightAt(s(run)))));
      return highest;
    };
    expect(top(false)).toBeGreaterThan(4);
    expect(top(true)).toBeLessThan(Bridge.HEIGHT - Bridge.THICKNESS + 0.12);
  });

  it("has solid sides, so nobody rolls into the way up", () => {
    const run = over({ x: 3 }, { from: 52, x: 0 });
    const { onSave } = listen(run);
    let inside = 0;
    after(run, 0.55, () => {
      run.steering.steer = 1;
      const [one] = run.level.bridges;
      if (s(run) < one!.top) inside = Math.max(inside, one!.halfWidthAt(s(run)) - Math.abs(run.donut.position.x - one!.middleAt(s(run))));
    });
    expect(inside).toBeLessThan(0.1);
    expect(run.phase).toBe("rolling"); // it slides along
    expect(onSave).not.toHaveBeenCalled();
  });

  it("does not count what is parked under it as a stunt, and nothing down there pushes", () => {
    const things = {
      obstacles: [70, 82, 94].map((at) => ({ kind: "hatchback" as const, at, x: 0 })),
      lanes: [{ from: 66, to: 118, x: 0, halfWidth: 1.2 }],
      pads: [{ at: 100, x: 0 }],
    };
    const run = rolling({ bridges: [bridge()], ...things }, { from: 32, speed: 18 });
    let onIcing = false;
    after(run, 3.2, () => (onIcing ||= run.isOnIcing));
    expect(run.tally).toMatchObject({ over: 0, close: 0, pads: 0 });
    expect(onIcing).toBe(false);
  });

  it("carries a giant, and lets a giant through below", () => {
    const upstairs = over();
    upstairs.powers.take(POWER_UPS.giant);
    expect(after(upstairs, 6).tally.bridges).toBe(1);
    const below = over({}, { from: 75 });
    below.powers.take(POWER_UPS.giant);
    expect(after(below, 4).distance).toBeGreaterThan(118);
  });
});

describe("lucky roads", () => {
  const gate = { at: 60, gifts: ["espresso", "giant", "double"] as const };
  const throughDoor = (x: number, seed: number) => {
    const run = rolling({ gates: [gate] }, { x, speed: 16 });
    run.level.luck = seededRandom(seed);
    run.level.reset();
    return run;
  };
  const hand = (run: Run): FortuneKind[] => run.level.gates[0]!.lanes.map(({ fortune }) => fortune.kind);

  it("always hide a jackpot, something good and something bad, in any order", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 60; seed++) {
      const kinds = hand(throughDoor(0, seed));
      expect(kinds).toContain("jackpot");
      expect(kinds.filter((kind) => kind === "boost" || kind === "gift")).toHaveLength(1);
      expect(kinds.filter((kind) => kind === "syrup" || kind === "nothing")).toHaveLength(1);
      seen.add(String(kinds.indexOf("jackpot")));
    }
    expect(seen.size).toBe(3);
  });

  it("show nothing before the donut has chosen, and then what each road has", () => {
    const run = throughDoor(0, 3);
    const { onLuck } = listen(run);
    const [one] = run.level.gates;
    const isEmpty = () => one!.lanes.every(({ coins, pads, gift, syrup }) => coins.every(({ taken }) => taken) && pads.every(({ isThere }) => !isThere) && gift.taken && !syrup.isThere);
    after(run, 1.2);
    expect(s(run)).toBeLessThan(60 - LuckyGate.LEAD);
    expect(isEmpty()).toBe(true);
    after(run, 1);
    expect(onLuck).toHaveBeenCalledTimes(1);
    expect(onLuck.mock.calls[0]![1]).toBe(one!.lanes[1]);
    expect(isEmpty()).toBe(false);
    run.level.reset();
    expect(isEmpty()).toBe(true);
    expect(one!.taken).toBeNull();
  });

  it("give what they promise", () => {
    const roll = (kind: FortuneKind) => {
      for (let seed = 1; ; seed++) {
        const run = throughDoor(0, seed);
        if (hand(run)[1] === kind) return after(run, 5.5);
      }
    };
    expect(roll("jackpot").tally.coins).toBeGreaterThan(15);
    expect(roll("boost").tally.pads).toBe(3);
    expect(roll("gift").tally.powerUps).toBe(1);
    const [plain, stuck] = [roll("nothing"), roll("syrup")];
    expect(stuck.distance).toBeLessThan(plain.distance - 12);
    expect(plain.tally).toMatchObject({ coins: 0, pads: 0, powerUps: 0, doors: 1 });
  });

  it("are the same for everyone where the plan says so", () => {
    const level = new Level({ ...EMPTY_ROAD, gates: [gate], luck: 77 });
    const kinds = () => level.gates[0]!.lanes.map(({ fortune }) => fortune.kind).join();
    const first = kinds();
    for (let i = 0; i < 5; i++) {
      level.reset();
      expect(kinds()).toBe(first);
    }
  });

  it("lead a donut that comes straight at a wall to one side of it, without a crash", () => {
    const run = rolling({ gates: [gate], luck: 2 }, { x: LuckyGate.SPACING / 2 + 0.04, speed: 18 });
    after(run, 3.6);
    expect(run.distance).toBeGreaterThan(75);
    expect(run.donut.speed).toBeGreaterThan(9);
    expect(run.endedByCrash).toBe(false);
  });
});

describe("other things on the way", () => {
  it("syrup eats speed, but does not stop the donut at once", () => {
    const puddle = { from: 40, to: 49, x: 0, halfWidth: 1.5 };
    const [plain, sticky] = [after(rolling(), 2), after(rolling({ syrup: [puddle] }), 2)];
    expect(sticky.world.footing.surface).not.toBe(Surface.Syrup); // it got out again
    expect(sticky.donut.speed).toBeLessThan(plain.donut.speed * 0.85);
    expect(sticky.donut.speed).toBeGreaterThan(plain.donut.speed * 0.4);
  });

  it("a rolling pin sweeps across the road, and its collider goes with it", () => {
    const run = rolling({ obstacles: [{ kind: "roller", at: 200, x: 1, sweep: 2, sweepSpeed: 3 }] });
    const [pin] = run.level.obstacles;
    const seen: number[] = [];
    after(run, 6, () => {
      seen.push(pin!.x);
      expect(pin!.collider.centre.x).toBeCloseTo(pin!.x, 9);
    });
    expect(Math.min(...seen)).toBeCloseTo(-1, 1);
    expect(Math.max(...seen)).toBeCloseTo(3, 1);
    run.level.reset();
    expect(pin!.x).toBe(1);
  });

  it("a rolling pin in the way ends the run like a car", () => {
    const run = after(rolling({ obstacles: [{ kind: "roller", at: 60, x: 0, sweep: 0.2, sweepSpeed: 0.2 }] }), 8);
    expect(run.endedByCrash).toBe(true);
    expect(run.distance).toBeLessThan(60);
  });

  it("a car that comes closer stops after its way", () => {
    const run = rolling({ obstacles: [{ kind: "hatchback", at: 90, x: 3, drive: -8, way: 30 }] });
    after(run, 5);
    expect(run.level.obstacles[0]!.at).toBeCloseTo(60, 0);
  });
});
