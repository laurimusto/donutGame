// npx tsx tools/steering.ts   How well can a person steer? Compares the ways to do it.
import { Vector3 } from "three";
import { Run } from "../src/game/Run";
import { ButtonControl } from "../src/input/controls/ButtonControl";
import type { Control } from "../src/input/controls/Control";
import type { Ride } from "../src/input/controls/Helmsman";
import { SwipeControl } from "../src/input/controls/SwipeControl";
import { TiltControl } from "../src/input/controls/TiltControl";
import { Level } from "../src/level/Level";
import { donutSchool } from "../src/level/streets/donutSchool";
import { Surface } from "../src/physics/Surface";
import { MOD_CATALOGUE } from "../src/mods/catalogue";
import { ModLoadout } from "../src/mods/ModLoadout";

const TICK = 1 / 60;
/** A person sees the donut this much later than it rolls. */
const REACTION = 0.22;
const WAY = 2.5; // m to the right

/** Somebody who looks at the donut and moves the hand towards the goal. */
interface Hand {
  move(missing: number, time: number): void;
  steer(ride: Ride): number;
}

/** Up to version 0.6.0: the finger was the steering itself. */
class OldFinger implements Hand {
  private dx = 0;
  move(missing: number): void {
    this.dx += Math.max(-7, Math.min(7, missing * 34 - this.dx));
  }
  steer(): number {
    const share = Math.max(-1, Math.min(1, this.dx / 58));
    return Math.sign(share) * Math.abs(share) ** 0.8;
  }
}

class Swiper implements Hand {
  private readonly control = new SwipeControl();
  private dx = 0;
  constructor() {
    this.control.press();
  }
  move(_missing: number, time: number): void {
    if (this.dx >= WAY * 42 + 5) return;
    this.dx += 7;
    this.control.drag(time, this.dx, this.dx, 0);
  }
  steer(ride: Ride): number {
    return this.control.steer(ride);
  }
}

class Presser implements Hand {
  private readonly control = new ButtonControl({ steer: 0 });
  move(missing: number): void {
    this.control.hold("right", missing > 0.7);
    this.control.hold("left", missing < -0.7);
  }
  steer(ride: Ride): number {
    return this.control.steer(ride, TICK);
  }
}

class Tilter implements Hand {
  private readonly sensor = { steer: 0, calibrate: () => {} };
  private readonly control: Control = new TiltControl(this.sensor);
  move(missing: number): void {
    const wish = Math.max(-1, Math.min(1, missing * 0.45));
    this.sensor.steer += (wish - this.sensor.steer) * 0.16;
  }
  steer(ride: Ride): number {
    return this.control.steer(ride, TICK);
  }
}

const empty = { ...donutSchool, obstacles: [], props: [], bridges: [], walls: [], boards: [], gates: [], lanes: [], syrup: [], powerUps: [], coins: [], length: 900 };
const makers: Record<string, () => Hand> = { "old finger": () => new OldFinger(), swipe: () => new Swiper(), buttons: () => new Presser(), tilt: () => new Tilter() };
for (const [road, surface] of [["asphalt", Surface.Asphalt], ["snow", Surface.Snow], ["ice", Surface.Ice]] as const) {
  const level = new Level({ ...empty, road: surface });
  for (const studs of [0, 8]) {
    for (const [name, make] of Object.entries(makers)) {
      level.reset();
      const run = new Run(level, new ModLoadout(MOD_CATALOGUE, { pin: 6, studs }).build());
      run.hold(1, 0);
      run.release();
      const speed = Number(process.argv[2] ?? 24);
      const start = level.placeAt(-1.25, 90);
      run.donut.reset(start.setY(start.y + 0.55));
      run.donut.setMotion(new Vector3(0, level.hills.slopeAt(90), -1).setLength(speed), new Vector3(-speed / 0.55, 0, 0));
      const hand = make();
      const xs: number[] = [];
      const track: string[] = [];
      for (let t = 0; t < 5 && run.phase === "rolling"; t += TICK) {
        const late = xs[Math.max(0, xs.length - Math.round(REACTION / TICK))] ?? -1.25;
        hand.move(1.25 - late, t);
        run.steering.steer = hand.steer({ x: run.donut.position.x, drift: run.donut.velocity.x, power: run.steering.power });
        run.advance(TICK);
        xs.push(run.donut.position.x);
        if (xs.length % 20 === 0) track.push((run.donut.position.x + 1.25).toFixed(1));
      }
      const off = xs.map((x) => x - 1.25);
      const arrived = off.findIndex((one) => one > -0.35);
      const settled = off.length - [...off].reverse().findIndex((one) => Math.abs(one) > 0.35);
      const swings = off.slice(1).filter((one, i) => Math.sign(one) !== Math.sign(off[i]!)).length;
      const over = Math.max(...off);
      console.log(`${road.padEnd(8)} studs ${studs}  ${name.padEnd(11)} there ${(arrived * TICK).toFixed(2)} s  calm ${(settled * TICK).toFixed(2)} s  past it ${Math.max(0, over).toFixed(2)} m  crossings ${swings}  | ${track.join(" ")}`);
    }
  }
}
