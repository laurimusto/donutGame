import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { DonutFeel } from "../../src/physics/ContactFinder";
import { DonutBody } from "../../src/physics/DonutBody";
import { SlopeGround } from "../../src/physics/Ground";
import { PhysicsWorld } from "../../src/physics/PhysicsWorld";
import { TorusShape } from "../../src/physics/TorusShape";
import { Gravity, GRAVITY } from "../../src/physics/forces/Gravity";

const shape = new TorusShape(0.36, 0.19);
const MASS = 70;
/** Share of the energy that goes into spin: I / (m · wheel²). */
const beta = shape.axialInertia(MASS) / (MASS * shape.outerRadius ** 2);
const deg = Math.PI / 180;

function onSlope(angle: number, feel: Partial<DonutFeel>): PhysicsWorld {
  const donut = new DonutBody(shape, MASS);
  donut.reset(new Vector3(0, shape.outerRadius / Math.cos(angle), 0));
  const fullFeel: DonutFeel = { grip: 0.8, rollingResistance: 0, bounciness: 0, hold: 0, sideGrip: 1, ...feel };
  return new PhysicsWorld(donut, fullFeel, new SlopeGround(angle), [new Gravity()]);
}

function run(world: PhysicsWorld, seconds: number): void {
  const steps = Math.round(seconds / PhysicsWorld.STEP);
  for (let i = 0; i < steps; i++) world.step();
}

describe("rolling donut against textbook formulas", () => {
  it("rolls down a hill with a = g·sinθ / (1 + β)", () => {
    const angle = 10 * deg;
    const world = onSlope(angle, {});
    run(world, 3);
    const expected = (GRAVITY * Math.sin(angle) * 3) / (1 + beta);
    expect(world.donut.speed).toBeCloseTo(expected, 1);
    expect(world.footing.slipSpeed).toBeLessThan(0.02);
  });

  it("loses speed to rolling resistance: a = g·(sinθ − c·cosθ) / (1 + β)", () => {
    const angle = 10 * deg;
    const c = 0.05;
    const world = onSlope(angle, { rollingResistance: c });
    run(world, 3);
    const expected = (GRAVITY * (Math.sin(angle) - c * Math.cos(angle)) * 3) / (1 + beta);
    expect(world.donut.speed).toBeCloseTo(expected, 1);
  });

  it("slides instead of rolls when it is very slippery: a = g·(sinθ − μ·cosθ)", () => {
    const angle = 20 * deg;
    const mu = 0.03;
    const world = onSlope(angle, { grip: mu });
    run(world, 2);
    const expected = GRAVITY * (Math.sin(angle) - mu * Math.cos(angle)) * 2;
    expect(world.donut.speed).toBeCloseTo(expected, 1);
    expect(world.footing.slipSpeed).toBeGreaterThan(4);
  });

  it("turns part of the launch speed into spin: v = v₀ / (1 + β)", () => {
    const world = onSlope(0, {});
    world.donut.setMotion(new Vector3(0, 0, -12), new Vector3());
    run(world, 3);
    expect(world.donut.speed).toBeCloseTo(12 / (1 + beta), 1);
  });

  it("keeps launch speed longer when it is slippery", () => {
    const distanceAfterLaunch = (grip: number) => {
      const world = onSlope(0, { grip });
      world.donut.setMotion(new Vector3(0, 0, -12), new Vector3());
      run(world, 3);
      return -world.donut.position.z;
    };
    expect(distanceAfterLaunch(0.1)).toBeGreaterThan(distanceAfterLaunch(0.8) + 5);
  });
});

describe("free flight", () => {
  it("keeps energy and spin while tumbling", () => {
    const donut = new DonutBody(shape, MASS);
    donut.reset(new Vector3());
    donut.setMotion(new Vector3(), new Vector3(-30, 6, 4));
    const energy = donut.kineticEnergy;
    for (let i = 0; i < 240 * 20; i++) donut.integrate(PhysicsWorld.STEP);
    expect(donut.kineticEnergy / energy).toBeCloseTo(1, 6);
  });
});

describe("landing", () => {
  /** A rolling donut comes down on a street that goes up in front of it. */
  const land = (forward: number, fall: number, grade: number, bounciness: number) => {
    const world = onSlope(-Math.atan(grade), { bounciness });
    const { donut } = world;
    donut.reset(new Vector3(0, 3, 0));
    donut.setMotion(new Vector3(0, -fall, -forward), new Vector3(-forward / shape.outerRadius, 0, 0));
    while (world.footing.airTime > 0 || !world.footing.grounded) world.step();
    return donut.velocity;
  };

  it("only takes the speed that goes into the road, however fast it comes in", () => {
    const [forward, fall, grade] = [40, 16, 0.19];
    const flat = 1 / Math.hypot(1, grade);
    const into = (fall + forward * grade) * flat;
    const after = land(forward, fall, grade, 0.28);
    // Into the road it bounces back with 28 %. Along the road only a little friction works.
    expect(after.y * flat + after.z * grade * flat).toBeCloseTo(into * 0.28, 0);
    expect(after.length()).toBeGreaterThan(36);
    expect(after.y).toBeLessThan(14);
  });

  it("loses almost nothing where the street goes down as steeply as the donut falls", () => {
    expect(land(30, 9, -0.3, 0).length()).toBeGreaterThan(Math.hypot(30, 9) * 0.99);
  });
});

describe("falling over", () => {
  it("wobbles, falls flat and comes to rest", () => {
    const world = onSlope(0, { rollingResistance: 0.05, bounciness: 0.2 });
    world.donut.setMotion(new Vector3(0, 0, -1.5), new Vector3(-1.5 / shape.outerRadius, 0.3, 0.2));
    run(world, 25);
    expect(Math.abs(world.donut.axis.y)).toBeGreaterThan(0.995);
    expect(world.donut.position.y).toBeCloseTo(shape.tubeRadius, 1);
    expect(world.donut.speed).toBeLessThan(0.05);
  });

  it("never gains energy from the ground", () => {
    const world = onSlope(0, { bounciness: 0.6 });
    const { donut } = world;
    donut.reset(new Vector3(0, 3, 0));
    donut.setMotion(new Vector3(1, 0, -6), new Vector3(3, 5, -4));
    const total = () => donut.kineticEnergy + donut.mass * GRAVITY * donut.position.y;
    let last = total();
    for (let i = 0; i < 240 * 12; i++) {
      world.step();
      const now = total();
      expect(now).toBeLessThan(last * 1.002 + 2);
      last = now;
    }
  });
});
