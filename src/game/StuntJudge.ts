import { Vector3 } from "three";
import type { Level } from "../level/Level";
import type { Obstacle } from "../level/Obstacle";
import type { DonutBody } from "../physics/DonutBody";
import type { Footing } from "../physics/Footing";
import type { Feat } from "./ScoreSheet";

export interface Stunt {
  feat: Extract<Feat, "close" | "over" | "air">;
  /** 1 for most stunts. Longer flights count more. */
  amount: number;
}

const CLOSE = 0.75; // m between the donut and the car
const TOUCH = 0.05; // m
const FAST_ENOUGH = 6; // m/s
const HALF_SECOND = 0.5;
const WATCH_FROM = 1.5; // m before the front bumper
const WATCH_UNTIL = 0.3; // m after the rear bumper

const outward = new Vector3();

/** The donut going past one car, from bumper to bumper. */
class Passing {
  private nearest = Infinity;
  private wasAbove = false;
  private touched = false;

  constructor(readonly obstacle: Obstacle) {}

  measure({ position, shape }: DonutBody): void {
    const gap = this.obstacle.collider.distanceTo(position, outward);
    const above = outward.y > 0.9 && gap > 0;
    if (above) this.wasAbove = true;
    // A rolling donut is thin sideways, but tall.
    this.nearest = Math.min(this.nearest, gap - (above ? shape.outerRadius : shape.tubeRadius));
  }

  spoil(): void {
    if (this.nearest < 0.4) this.touched = true;
  }

  /** The donut rolls on a bridge over it. That is no stunt. */
  ignore(): void {
    this.touched = true;
  }

  judge(speed: number): Stunt | null {
    if (this.touched || speed < FAST_ENOUGH) return null;
    if (this.wasAbove) return { feat: "over", amount: 1 };
    return this.nearest > TOUCH && this.nearest < CLOSE ? { feat: "close", amount: 1 } : null;
  }
}

/** Watches the donut and spots near misses, jumps over cars and long flights. */
export class StuntJudge {
  private readonly passings: Passing[];
  private flight = 0;

  constructor(
    level: Level,
    private readonly donut: DonutBody,
    private readonly footing: Footing,
  ) {
    this.passings = level.obstacles.map((obstacle) => new Passing(obstacle));
  }

  /** The donut hit something solid: no near miss for that one. */
  spoil(): void {
    for (const passing of this.nearby()) passing.spoil();
  }

  /**
   * Call after every physics step. Returns the stunts that just ended.
   * @param isUpstairs the donut is on a bridge, and everything parked is under it
   */
  watch(isUpstairs: boolean): Stunt[] {
    const done: (Stunt | null)[] = [this.landing()];
    for (const passing of this.nearby()) {
      if (isUpstairs) passing.ignore();
      passing.measure(this.donut);
      const { at, halfDepth } = passing.obstacle;
      if (-this.donut.position.z - at < halfDepth + WATCH_UNTIL) continue;
      done.push(passing.judge(this.donut.speed));
      this.passings.splice(this.passings.indexOf(passing), 1);
    }
    return done.filter((stunt) => stunt !== null);
  }

  private nearby(): Passing[] {
    const s = -this.donut.position.z;
    return this.passings.filter(({ obstacle: { at, halfDepth } }) => at - s < halfDepth + WATCH_FROM);
  }

  private landing(): Stunt | null {
    const { airTime } = this.footing;
    if (airTime > 0) {
      this.flight = airTime;
      return null;
    }
    const seconds = this.flight;
    this.flight = 0;
    return seconds >= HALF_SECOND ? { feat: "air", amount: seconds / HALF_SECOND } : null;
  }
}
