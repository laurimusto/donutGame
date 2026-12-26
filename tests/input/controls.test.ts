import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Run } from "../../src/game/Run";
import { ButtonControl } from "../../src/input/controls/ButtonControl";
import type { Control } from "../../src/input/controls/Control";
import { SwipeControl } from "../../src/input/controls/SwipeControl";
import { TiltControl } from "../../src/input/controls/TiltControl";
import { Level } from "../../src/level/Level";
import { donutSchool } from "../../src/level/streets/donutSchool";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { ModLoadout } from "../../src/mods/ModLoadout";
import { Surface } from "../../src/physics/Surface";
import { SaveReader } from "../../src/save/SaveReader";

const TICK = 1 / 60;
const empty = { ...donutSchool, obstacles: [], props: [], bridges: [], walls: [], boards: [], gates: [], lanes: [], syrup: [], powerUps: [], coins: [], length: 900 };

/** Rolls on an empty road. @param hand what the player does at this moment @returns the metres to the side */
function roll(control: Control, hand: (time: number) => void, { road = Surface.Asphalt as Surface, studs = 0, seconds = 4 } = {}): number[] {
  const level = new Level({ ...empty, road });
  const run = new Run(level, new ModLoadout(MOD_CATALOGUE, { pin: 6, studs }).build());
  run.hold(1, 0);
  run.release();
  const start = level.placeAt(0, 90);
  run.donut.reset(start.setY(start.y + 0.55));
  run.donut.setMotion(new Vector3(0, level.hills.slopeAt(90), -1).setLength(24), new Vector3(-24 / 0.55, 0, 0));
  const way: number[] = [];
  for (let t = 0; t < seconds; t += TICK) {
    hand(t);
    run.steering.steer = control.steer({ x: run.donut.position.x, drift: run.donut.velocity.x, power: run.steering.power }, TICK);
    run.advance(TICK);
    way.push(run.donut.position.x);
  }
  return way;
}

/** A finger that slides this far within a quarter of a second, and stays. */
function swipe(control: Control, px: number, isLifted = false) {
  control.press();
  return (time: number) => {
    if (time < 0.25) control.drag(time, px * (time / 0.25), px, 0);
    else if (isLifted) control.lift();
  };
}

describe("SwipeControl", () => {
  for (const [name, road] of [["asphalt", Surface.Asphalt], ["snow", Surface.Snow], ["ice", Surface.Ice]] as const) {
    for (const studs of [0, 10]) {
      it(`moves once and does not swing, on ${name} with ${studs} studs`, () => {
        const control = new SwipeControl();
        const way = roll(control, swipe(control, 110), { road, studs });
        const end = way.at(-1)!;
        expect(end).toBeGreaterThan(1.9);
        expect(end).toBeLessThan(3);
        expect(Math.max(...way)).toBeLessThan(end + 0.4);
        for (const x of way.slice(90)) expect(Math.abs(x - end)).toBeLessThan(0.3); // calm after 1.5 s
      });
    }
  }

  it("makes a small step for a small swipe, also when the finger is gone at once", () => {
    const control = new SwipeControl();
    const end = roll(control, swipe(control, 40, true)).at(-1)!;
    expect(end).toBeGreaterThan(0.4);
    expect(end).toBeLessThan(1.3);
  });

  it("ignores a finger that trembles", () => {
    const control = new SwipeControl();
    control.press();
    const way = roll(control, (time) => void control.drag(time, Math.sin(time * 40) * 4, 0, 0));
    expect(Math.max(...way.map(Math.abs))).toBeLessThan(0.25);
  });

  it("answers at once when the finger turns back, however far it went", () => {
    const control = new SwipeControl();
    control.press();
    const way = roll(control, (time) => void control.drag(time, time < 1 ? time * 600 : Math.max(200, 600 - (time - 1) * 800), 0, 0), { seconds: 3 });
    // The donut has to brake first. Within a second it comes back.
    expect(way.indexOf(Math.max(...way))).toBeLessThan(110);
    expect(way.at(-1)!).toBeLessThan(way[60]! - 1);
  });

  it("jumps with a flick", () => {
    const control = new SwipeControl();
    control.press();
    expect(control.drag(0, 0, 100, 400)).toBe(false);
    expect(control.drag(0.08, 4, 104, 340)).toBe(true);
  });

  it("moves less when it is calm", () => {
    const [calm, quick] = [0.7, 1.35].map((feel) => {
      const control = new SwipeControl();
      control.feel = feel;
      return roll(control, swipe(control, 80)).at(-1)!;
    }) as [number, number];
    expect(quick).toBeGreaterThan(calm * 1.6);
  });
});

describe("ButtonControl", () => {
  it("rolls straight on as soon as the button is free", () => {
    const control = new ButtonControl({ steer: 0 });
    const way = roll(control, (time) => control.hold("right", time < 0.6));
    const end = way.at(-1)!;
    expect(end).toBeGreaterThan(1);
    expect(end).toBeLessThan(3.2);
    for (const x of way.slice(90)) expect(Math.abs(x - end)).toBeLessThan(0.45);
  });

  it("makes a small step for a tap", () => {
    const control = new ButtonControl({ steer: 0 });
    const end = Math.abs(roll(control, (time) => control.hold("left", time < 0.1)).at(-1)!);
    expect(end).toBeGreaterThan(0.08);
    expect(end).toBeLessThan(0.8);
  });
});

describe("TiltControl", () => {
  it("rolls straight on when the phone is level again", () => {
    const sensor = { steer: 0, calibrate: () => {} };
    const way = roll(new TiltControl(sensor), (time) => (sensor.steer = time < 0.6 ? 0.7 : 0));
    const end = way.at(-1)!;
    expect(end).toBeGreaterThan(0.8);
    for (const x of way.slice(90)) expect(Math.abs(x - end)).toBeLessThan(0.45);
  });
});

describe("the chosen control", () => {
  const read = (extra: object) => SaveReader.read(JSON.stringify({ version: 2, ...extra }))!;
  it("is kept, and old saves that tilted still tilt", () => {
    expect(read({ control: "buttons", feel: 0 })).toMatchObject({ control: "buttons", feel: 0 });
    expect(read({ tilts: true })).toMatchObject({ control: "tilt", feel: 1 });
    expect(read({ control: "telepathy", feel: 9 })).toMatchObject({ control: "swipe", feel: 1 });
  });
});
