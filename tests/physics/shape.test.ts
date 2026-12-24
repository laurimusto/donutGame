import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { FIRST_SHAPE } from "../../src/mods/firstShape";
import { ShapeBench } from "../../src/mods/ShapeBench";
import { DonutBody } from "../../src/physics/DonutBody";
import { SlopeGround } from "../../src/physics/Ground";
import { Outline } from "../../src/physics/Outline";
import { PhysicsWorld } from "../../src/physics/PhysicsWorld";
import { TorusShape } from "../../src/physics/TorusShape";
import { Gravity } from "../../src/physics/forces/Gravity";
import { SteeringAssist } from "../../src/physics/forces/SteeringAssist";

const feel = { grip: 0.9, rollingResistance: 0, bounciness: 0.18, hold: 0, sideGrip: 1 };
const oval = Outline.from((angle) => 1 + 0.05 * Math.cos(2 * angle));

/** Rolls on flat road for `seconds` and tells how it went. */
function roll(outline: Outline, speed: number, seconds: number, steer = 0) {
  const shape = new TorusShape(0.36, 0.19, outline);
  const donut = new DonutBody(shape, 69);
  donut.reset(new Vector3(0, shape.edgeAt(Math.PI), 0));
  donut.setMotion(new Vector3(0, 0, -speed), new Vector3(-speed / shape.outerRadius, 0, 0));
  const assist = new SteeringAssist(7);
  assist.steer = steer;
  const world = new PhysicsWorld(donut, feel, new SlopeGround(0), [new Gravity(), assist]);
  let highest = 0;
  for (let i = 0; i < seconds * 240; i++) {
    world.step();
    highest = Math.max(highest, donut.position.y - shape.outerRadius);
  }
  return { speed: donut.speed, highest, side: donut.position.x };
}

describe("Outline", () => {
  it("goes through its points, and is smooth in between", () => {
    for (let i = 0; i < Outline.POINTS; i++) {
      const angle = (i / Outline.POINTS) * Math.PI * 2;
      expect(oval.at(angle)).toBeCloseTo(1 + 0.05 * Math.cos(2 * angle), 6);
      expect(oval.at(angle + 0.03)).toBeCloseTo(1 + 0.05 * Math.cos(2 * angle + 0.06), 3);
    }
    expect(oval.at(-Math.PI)).toBeCloseTo(oval.at(Math.PI), 9);
  });

  it("stands on the side that is nearest to the long end, like a real oval", () => {
    expect(Outline.ROUND.footing(1.234)).toBe(0);
    expect(oval.footing(0)).toBeCloseTo(0, 2);
    expect(oval.footing(0.6)).toBeLessThan(-0.05); // the long end is behind
    expect(oval.footing(-0.6)).toBeGreaterThan(0.05);
  });

  it("feels rounder when the dough gives way", () => {
    expect(oval.at(0, 0.5)).toBeCloseTo(1.025, 6);
    expect(oval.at(0, 0)).toBe(1);
  });

  it("can turn into another outline step by step", () => {
    expect(FIRST_SHAPE.towards(Outline.ROUND, 0).points).toEqual(FIRST_SHAPE.points);
    expect(FIRST_SHAPE.towards(Outline.ROUND, 1).isRound).toBe(true);
    const left = [0, 0.3, 0.6, 0.9].map((share) => FIRST_SHAPE.towards(Outline.ROUND, share).unevenness);
    left.slice(1).forEach((unevenness, i) => expect(unevenness).toBeLessThan(left[i]!));
  });
});

describe("a lumpy donut", () => {
  it("rolls like any other one when it is round", () => {
    const round = roll(Outline.ROUND, 14, 3);
    expect(round.speed).toBeCloseTo(14, 2);
    expect(round.highest).toBeLessThan(0.005);
  });

  it("hops, brakes and steers worse with the first shape", () => {
    const [round, first] = [roll(Outline.ROUND, 14, 3, 1), roll(FIRST_SHAPE, 14, 3, 1)];
    const straight = roll(FIRST_SHAPE, 14, 3);
    expect(straight.highest).toBeGreaterThan(0.04);
    expect(straight.speed).toBeLessThan(13.7);
    expect(first.side).toBeLessThan(round.side * 0.85);
    expect(first.side).toBeGreaterThan(round.side * 0.25); // bad, but not out of control
  });

  it("never throws the donut into the air, however fast it goes", () => {
    for (const speed of [5, 10, 20, 30, 40]) expect(roll(FIRST_SHAPE, speed, 2).highest).toBeLessThan(0.4);
  });

  it("gets smoother with every share of kneading", () => {
    const speeds = [0, 0.4, 0.8, 1].map((share) => roll(FIRST_SHAPE.towards(Outline.ROUND, share), 12, 4).speed);
    speeds.slice(1).forEach((speed, i) => expect(speed).toBeGreaterThanOrEqual(speeds[i]! - 0.02));
  });
});

describe("ShapeBench", () => {
  it("moves the dough under the finger, and a little beside it", () => {
    const bench = new ShapeBench(Outline.ROUND);
    bench.push(1, 0.08);
    expect(bench.outline.at(1)).toBeCloseTo(1.08, 2);
    expect(bench.outline.at(1.2)).toBeGreaterThan(1.02);
    expect(bench.outline.at(1 + Math.PI)).toBeCloseTo(1, 6);
  });

  it("works across the top, where the angles start again", () => {
    const bench = new ShapeBench(Outline.ROUND);
    bench.push(-Math.PI * 2, 0.08);
    expect(bench.outline.at(0.1)).toBeCloseTo(bench.outline.at(-0.1), 3);
  });

  it("never lets the donut get too thin or too big", () => {
    const bench = new ShapeBench(Outline.ROUND);
    for (let i = 0; i < 50; i++) bench.push(2, i % 2 ? 0.4 : 0.1);
    for (let i = 0; i < 50; i++) bench.push(5, -0.3);
    expect(Math.max(...bench.outline.points)).toBeLessThanOrEqual(ShapeBench.MOST);
    expect(Math.min(...bench.outline.points)).toBeGreaterThanOrEqual(ShapeBench.LEAST);
  });

  it("only has ideas that can be saved and read again", () => {
    for (const { title, outline } of ShapeBench.IDEAS) {
      const rounded = outline.points.map((radius) => Math.round(radius * 1000) / 1000);
      expect(ShapeBench.read(rounded).points, title).toEqual(rounded);
    }
  });

  it("says that only the round one rolls smoothly", () => {
    const [round, ...funny] = ShapeBench.IDEAS;
    expect(ShapeBench.smoothness(round!.outline)).toBe(1);
    for (const { title, outline } of funny) expect(ShapeBench.smoothness(outline), title).toBeLessThan(0.7);
    expect(ShapeBench.smoothness(FIRST_SHAPE)).toBeCloseTo(0, 6);
  });
});
