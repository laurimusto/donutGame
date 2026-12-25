import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { DonutBody } from "../../src/physics/DonutBody";
import { SlopeGround, type Ground } from "../../src/physics/Ground";
import { PhysicsWorld } from "../../src/physics/PhysicsWorld";
import { TorusShape } from "../../src/physics/TorusShape";
import { BoxCollider, PostCollider, TubCollider } from "../../src/physics/Collider";
import { CrustBounce } from "../../src/physics/forces/CrustBounce";
import { ElasticBand } from "../../src/physics/forces/ElasticBand";
import { Gravity, GRAVITY } from "../../src/physics/forces/Gravity";
import { JellyHop } from "../../src/physics/forces/JellyHop";
import { Pool } from "../../src/physics/forces/Pool";
import { SteeringAssist } from "../../src/physics/forces/SteeringAssist";
import { SugarRush } from "../../src/physics/forces/SugarRush";
import { Yeast } from "../../src/physics/forces/Yeast";
import { Surface } from "../../src/physics/Surface";

const shape = new TorusShape(0.36, 0.19);
const MASS = 70;
const feel = { grip: 0.8, rollingResistance: 0, bounciness: 0, hold: 0, sideGrip: 1 };

function rollingDonut(speed: number): DonutBody {
  const donut = new DonutBody(shape, MASS);
  donut.reset(new Vector3(0, shape.outerRadius, 0));
  donut.setMotion(new Vector3(0, 0, -speed), new Vector3(-speed / shape.outerRadius, 0, 0));
  return donut;
}

function run(world: PhysicsWorld, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / PhysicsWorld.STEP); i++) world.step();
}

describe("a donut that grows", () => {
  it("rolls on at the same speed, gets heavier, and can shrink again", () => {
    const donut = rollingDonut(12);
    const yeast = new Yeast();
    const world = new PhysicsWorld(donut, feel, new SlopeGround(0), [new Gravity(), yeast]);
    yeast.goal = 1.7;
    run(world, 1.5);
    expect(donut.mass).toBeCloseTo(MASS * 1.7 ** 3, 6);
    expect(donut.speed).toBeCloseTo(12, 0);
    expect(world.footing.slipSpeed).toBeLessThan(0.05);
    yeast.goal = 1;
    run(world, 0.5);
    run(world, 1);
    expect(donut.mass).toBeCloseTo(MASS, 9);
    expect(donut.speed).toBeCloseTo(12, 0);
  });
});

describe("the cup", () => {
  it("catches a donut that comes in much too fast and much too high", () => {
    for (const high of [0.6, 12]) {
      const tub = new TubCollider(new Vector3(0, -1.3, -25), 7, -20, -0.1);
      const donut = rollingDonut(32);
      donut.position.y = high;
      const world = new PhysicsWorld(donut, feel, new SlopeGround(0), [new Gravity()], { near: () => [tub] });
      run(world, 0.95);
      expect(-donut.position.z).toBeGreaterThan(24);
      expect(-donut.position.z).toBeLessThan(32);
    }
  });
});

describe("ElasticBand", () => {
  it("turns stored spring energy into speed and spin: ½·k·x² = ½·m·v²·(1 + β)", () => {
    const k = 1200;
    const left = new Vector3(-1.35, 0, 0);
    const right = new Vector3(1.35, 0, 0);
    const band = new ElasticBand(left, right, k);
    const donut = new DonutBody(shape, MASS);
    donut.reset(new Vector3(0, 50, 3 - shape.backAt(shape.sweetSpot)));
    const noGround = new SlopeGround(0);
    left.y = right.y = 50 + shape.sweetSpot;
    run(new PhysicsWorld(donut, feel, noGround, [band]), 1);

    const stretch = Math.hypot(1.35, 3) - 1.35;
    const beta = shape.axialInertia(1) / shape.outerRadius ** 2;
    const speed = Math.sqrt((2 * k * stretch ** 2) / (MASS * (1 + beta)));
    expect(band.isHooked).toBe(false);
    expect(donut.speed / speed).toBeCloseTo(1, 1);
    // It leaves the band rolling, so the road has nothing to brake.
    expect((-donut.angularVelocity.x * shape.outerRadius) / donut.speed).toBeCloseTo(1, 1);
  });
});

describe("SteeringAssist", () => {
  const sidewaysAfter = (grip: number, steer: number) => {
    const assist = new SteeringAssist(5);
    assist.steer = steer;
    const world = new PhysicsWorld(rollingDonut(10), { ...feel, grip }, new SlopeGround(0), [new Gravity(), assist]);
    run(world, 1.2);
    return world.donut.position.x;
  };

  it("goes straight when nobody steers", () => {
    expect(Math.abs(sidewaysAfter(0.8, 0))).toBeLessThan(0.01);
  });

  it("turns to the side the player asks for, equally both ways", () => {
    expect(sidewaysAfter(0.8, 1)).toBeGreaterThan(1.5);
    expect(sidewaysAfter(0.8, -1)).toBeCloseTo(-sidewaysAfter(0.8, 1), 2);
  });

  it("steers worse when the donut is slippery", () => {
    expect(sidewaysAfter(0.15, 1)).toBeLessThan(sidewaysAfter(0.8, 1) * 0.6);
  });

  it("keeps the donut upright at speed", () => {
    const world = new PhysicsWorld(rollingDonut(8), feel, new SlopeGround(0), [new Gravity(), new SteeringAssist(5)]);
    world.donut.applyAngularImpulse(new Vector3(0, 0, 25));
    run(world, 1.5);
    expect(Math.abs(world.donut.axis.y)).toBeLessThan(0.05);
  });
});

describe("JellyHop", () => {
  it("reaches h = v² / 2g and then needs time to recharge", () => {
    const hop = new JellyHop(4);
    const donut = rollingDonut(0);
    const world = new PhysicsWorld(donut, feel, new SlopeGround(0), [new Gravity(), hop]);
    run(world, 0.1);
    hop.request();
    let top = 0;
    for (let i = 0; i < 240; i++) {
      world.step();
      top = Math.max(top, donut.position.y - shape.outerRadius);
    }
    expect(top).toBeCloseTo(16 / (2 * GRAVITY), 1);
    expect(hop.charge).toBeLessThan(0.7);
  });
});

describe("SugarRush", () => {
  it("pushes the donut only while it is on the pad", () => {
    const pad = { contains: (_x: number, s: number) => s > 1 && s < 6 };
    const rush = new SugarRush([pad], 18);
    const world = new PhysicsWorld(rollingDonut(8), feel, new SlopeGround(0), [new Gravity(), rush]);
    run(world, 0.1);
    expect(rush.active).toBeNull();
    run(world, 0.2);
    expect(rush.active).toBe(pad);
    run(world, 0.8);
    expect(rush.active).toBeNull();
    expect(world.donut.speed).toBeGreaterThan(11);
  });
});

describe("CrustBounce", () => {
  it("goes over the roof with the promised share of the speed, and only as often as allowed", () => {
    const crust = new CrustBounce(1, 0.6);
    const donut = rollingDonut(0);
    const world = new PhysicsWorld(donut, feel, new SlopeGround(0), [new Gravity(), crust]);
    const roof = 1.5;
    expect(crust.catch(donut, 15, roof)).toBe(true);
    let heightWhenPassing = 0;
    for (let i = 0; i < 240 && !heightWhenPassing; i++) {
      world.step();
      if (-donut.velocity.z > 5) heightWhenPassing = donut.position.y;
    }
    expect(heightWhenPassing).toBeGreaterThan(roof + shape.outerRadius);
    expect(-donut.velocity.z).toBeCloseTo(9, 0);
    expect(crust.catch(donut, 15, roof)).toBe(false);
  });
});

describe("slippery ground", () => {
  const ice: Ground = {
    sample(_x, _z, out) {
      out.height = 0;
      out.surface = Surface.Icing;
      return out;
    },
  };
  const sidewaysOn = (hold: number) => {
    const assist = new SteeringAssist(9);
    assist.steer = 1;
    const world = new PhysicsWorld(rollingDonut(10), { ...feel, hold }, ice, [new Gravity(), assist]);
    run(world, 1.2);
    return world.donut.position.x;
  };

  it("gives sprinkle studs their grip back", () => {
    expect(sidewaysOn(0.75)).toBeGreaterThan(sidewaysOn(0) * 2);
  });
});

describe("Pool", () => {
  it("lets a light donut float half under, lying flat", () => {
    const donut = new DonutBody(shape, 270 * shape.volume);
    donut.reset(new Vector3(0, 1, 0));
    donut.setMotion(new Vector3(0, 0, -4), new Vector3(-7, 0.4, 0.3));
    const deepFloor: Ground = {
      sample(_x, _z, out) {
        out.height = -20;
        return out;
      },
    };
    const coffee = new Pool(new Vector3(0, 0, 0), 30);
    run(new PhysicsWorld(donut, feel, deepFloor, [new Gravity(), coffee]), 15);
    expect(coffee.isTouched).toBe(true);
    expect(Math.abs(donut.position.y)).toBeLessThan(shape.tubeRadius);
    expect(Math.abs(donut.axis.y)).toBeGreaterThan(0.97);
    expect(donut.speed).toBeLessThan(0.05);
  });
});

describe("solid things", () => {
  it("stops at a parked car instead of passing through", () => {
    const car = new BoxCollider(new Vector3(0, 1, -10), new Vector3(1, 1, 2), 0.4);
    const donut = rollingDonut(25);
    const world = new PhysicsWorld(donut, { ...feel, bounciness: 0.2 }, new SlopeGround(0), [new Gravity()], { near: () => [car] });
    let furthest = 0;
    for (let i = 0; i < 480; i++) {
      world.step();
      furthest = Math.min(furthest, donut.position.z);
    }
    expect(furthest).toBeGreaterThan(-9);
  });

  it("knocks a light cone away and loses only a little speed", () => {
    const cone = {
      mass: 4,
      velocity: new Vector3(),
      receive(impulse: Vector3) {
        this.velocity.addScaledVector(impulse, 1 / this.mass);
      },
    };
    const post = new PostCollider(new Vector3(0, 0.4, -4), 0.26, 0.4);
    post.target = cone;
    const donut = rollingDonut(10);
    const world = new PhysicsWorld(donut, feel, new SlopeGround(0), [new Gravity()], {
      near: () => (cone.velocity.lengthSq() > 1 ? [] : [post]),
    });
    run(world, 0.6);
    expect(-cone.velocity.z).toBeGreaterThan(6);
    expect(donut.speed).toBeGreaterThan(8.5);
  });
});
