import { describe, expect, it } from "vitest";
import { Obstacle, type ObstaclePlan } from "../../src/level/Obstacle";
import { STREETS } from "../../src/level/streets";
import { Vector3 } from "three";
import { after, listen, rolling } from "../game/testRoad";

const watch = (plan: ObstaclePlan, seconds = 12) => {
  const thing = new Obstacle(plan, (x, s) => new Vector3(x, 0, -s));
  const seen = Array.from({ length: seconds * 60 }, () => {
    thing.update(1 / 60, plan.at - 20);
    return { x: thing.x, up: thing.up, low: thing.collider.centre.y - thing.half.y };
  });
  return { thing, seen };
};

describe("things that fly and swing", () => {
  it("a saucer goes up and down, and leaves room for a donut under it", () => {
    const { seen } = watch({ kind: "ufo", at: 50, x: 1, hover: 2.6, sweep: 1.5, sweepSpeed: 2, phase: 0.2 });
    expect(Math.min(...seen.map(({ low }) => low))).toBeLessThan(0.1);
    expect(Math.max(...seen.map(({ low }) => low))).toBeGreaterThan(2.4);
    expect(Math.max(...seen.map(({ x }) => Math.abs(x - 1)))).toBeLessThanOrEqual(1.5);
  });

  it("a ball on a rope swings to both sides, highest at the ends", () => {
    const { seen } = watch({ kind: "pendulum", at: 50, x: 0, rope: 6.4, sweep: 3, lift: 0.12 });
    const end = seen.reduce((a, b) => (Math.abs(b.x) > Math.abs(a.x) ? b : a));
    const middle = seen.reduce((a, b) => (Math.abs(b.x) < Math.abs(a.x) ? b : a));
    expect(Math.min(...seen.map(({ x }) => x))).toBeLessThan(-2.9);
    expect(Math.max(...seen.map(({ x }) => x))).toBeGreaterThan(2.9);
    expect(end.up).toBeGreaterThan(middle.up + 0.6);
  });

  it("are solid", () => {
    const run = rolling({ obstacles: [{ kind: "gull", at: 60, x: 0, lift: 0.45 }] }, { speed: 10 });
    after(run, 6);
    expect(run.tally.crashes).toBeGreaterThan(0);
  });

  it("live on most streets, and every street of the list says what it has", () => {
    const flying = STREETS.filter(({ obstacles }) => obstacles.some(({ hover, rope, lift, kind }) => hover || rope || lift || kind === "snowball"));
    expect(flying.length).toBeGreaterThan(STREETS.length - 3);
  });
});

describe("tunnels and treasure", () => {
  it("a tunnel keeps the donut in", () => {
    const run = rolling({ tunnels: [{ from: 40, to: 120 }] }, { speed: 18 });
    let widest = 0;
    after(run, 4, () => {
      run.steering.steer = 1;
      const s = -run.donut.position.z;
      if (s > 45 && s < 118) widest = Math.max(widest, Math.abs(run.donut.position.x));
    });
    expect(widest).toBeGreaterThan(3);
    expect(widest).toBeLessThan(6.6);
  });

  it("a chest pays coins", () => {
    const run = rolling({ props: [{ kind: "chest", at: 45, x: 0 }] }, { speed: 14 });
    const { onTreasure } = listen(run);
    after(run, 3);
    expect(onTreasure).toHaveBeenCalledTimes(1);
    expect(run.pickedCoins).toBeGreaterThanOrEqual(60);
  });

  it("some bridges hide one", () => {
    expect(STREETS.flatMap(({ props }) => props.filter(({ kind }) => kind === "chest")).length).toBeGreaterThan(10);
  });
});
