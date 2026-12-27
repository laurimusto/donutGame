import { Vector3 } from "three";
import { BoxCollider } from "../physics/Collider";
import { Bridge } from "./Bridge";
import { Driving, Hovering, Sweeping, Swinging, type Motion } from "./Motion";

export type ObstacleKind = "van" | "hatchback" | "bale" | "boat" | "stall" | "rock" | "cupcake" | "cheese" | "planter" | "pillar" | "roller" | "brick" | "cabinet" | FlyerKind;

/** What does not stay on the ground, or not in its place. */
export type FlyerKind = "ufo" | "gull" | "bee" | "ghost" | "snowball" | "tumbleweed" | "pendulum" | "storm";

export interface ObstaclePlan {
  kind: ObstacleKind;
  at: number;
  x: number;
  /** Turned around the vertical axis, radians. */
  yaw?: number;
  /** Speed down the street, m/s. Below 0 it comes towards the donut. Leave it out for something parked. */
  drive?: number;
  /** How far it drives, m. */
  way?: number;
  /** Rolls this far to the left and to the right, m. */
  sweep?: number;
  /** Highest speed of that, m/s. */
  sweepSpeed?: number;
  /** Goes up and down, up to this height, m. */
  hover?: number;
  /** Hangs on a rope of this length, m, and swings `sweep` to each side. */
  rope?: number;
  /** Always this high above the road, m. */
  lift?: number;
  /** Where on its way it starts, 0..1. */
  phase?: number;
}

/** Half width, half height, half length in metres. */
export const OBSTACLE_SIZES: Record<ObstacleKind, Vector3> = {
  van: new Vector3(1.05, 1.15, 2.6),
  hatchback: new Vector3(0.88, 0.75, 1.95),
  bale: new Vector3(0.72, 0.68, 0.72),
  boat: new Vector3(0.85, 0.42, 1.9),
  stall: new Vector3(0.95, 1.25, 1.3),
  rock: new Vector3(0.9, 0.72, 0.9),
  cupcake: new Vector3(0.95, 0.95, 0.95),
  cheese: new Vector3(0.95, 0.6, 1.15),
  /** A flower tub on the pavement. */
  planter: new Vector3(0.52, 0.55, 0.52),
  /** Carries a bridge. */
  pillar: new Vector3(0.24, (Bridge.HEIGHT - Bridge.THICKNESS) / 2, 0.24),
  /** A rolling pin that rolls across the road. Its handles point up and down the street. */
  roller: new Vector3(0.4, 0.4, 1.5),
  /** Three bricks of a toy, stacked. */
  brick: new Vector3(1, 0.62, 0.62),
  /** A slot machine, or something like it. */
  cabinet: new Vector3(0.62, 1.05, 0.6),
  ufo: new Vector3(0.95, 0.36, 0.95),
  gull: new Vector3(0.7, 0.2, 0.32),
  bee: new Vector3(0.36, 0.34, 0.5),
  ghost: new Vector3(0.5, 0.72, 0.42),
  snowball: new Vector3(0.72, 0.72, 0.72),
  tumbleweed: new Vector3(0.55, 0.55, 0.55),
  pendulum: new Vector3(0.62, 0.62, 0.62),
  storm: new Vector3(1.05, 0.5, 0.7),
};

/** A market stall would poke through the floor. */
export const fitsUnderBridge = (kind: ObstacleKind): boolean => OBSTACLE_SIZES[kind].y * 2 < Bridge.HEIGHT - Bridge.THICKNESS - 0.2;

/** Something heavy on the road. It stops the donut. Most of them are parked, some move. */
export class Obstacle {
  readonly half: Vector3;
  readonly collider: BoxCollider;
  /** The spot on the road under its middle. */
  readonly foot = new Vector3();
  /** Half of the road length it takes up, whichever way it is turned. */
  readonly halfDepth: number;
  readonly halfSpan: number;
  readonly motion: Motion | null;

  constructor(
    readonly plan: ObstaclePlan,
    private readonly placeAt: (x: number, s: number) => Vector3,
  ) {
    const { yaw = 0 } = plan;
    this.half = OBSTACLE_SIZES[plan.kind];
    this.collider = new BoxCollider(new Vector3(), this.half, yaw);
    this.motion = Obstacle.motionOf(plan);
    ({ halfDepth: this.halfDepth, halfSpan: this.halfSpan } = Obstacle.footprint(plan));
    this.settle();
  }

  private static motionOf({ drive, way, sweep = 0, sweepSpeed = 3, phase, hover, rope }: ObstaclePlan): Motion | null {
    if (drive) return new Driving(drive, way);
    if (rope) return new Swinging(rope, sweep, phase);
    if (hover) return new Hovering(hover, sweep, sweepSpeed, phase);
    return sweep ? new Sweeping(sweep, sweepSpeed, phase) : null;
  }

  /** Half of the road it takes up, along and across, whichever way it is turned. */
  static footprint({ kind, yaw = 0 }: ObstaclePlan): { halfDepth: number; halfSpan: number } {
    const { x, z } = OBSTACLE_SIZES[kind];
    const [c, s] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))];
    return { halfDepth: z * c + x * s, halfSpan: x * c + z * s };
  }

  /** The part of the road where it can ever be: along the street, and across. */
  static territory(plan: ObstaclePlan): { from: number; to: number; left: number; right: number } {
    const { halfDepth, halfSpan } = Obstacle.footprint(plan);
    const { at, x, drive = 0, way = Driving.LONGEST, sweep = 0 } = plan;
    const end = at + Math.sign(drive) * way;
    return { from: Math.min(at, end) - halfDepth, to: Math.max(at, end) + halfDepth, left: x - sweep - halfSpan, right: x + sweep + halfSpan };
  }

  /** Where it is right now: metres from the slingshot, and from the middle of the road. */
  get at(): number {
    return this.plan.at + (this.motion?.along ?? 0);
  }

  get x(): number {
    return this.plan.x + (this.motion?.across ?? 0);
  }

  /** Height of its lowest point above the road, m. */
  get up(): number {
    return (this.plan.lift ?? 0) + (this.motion?.up ?? 0);
  }

  /** The part of the street where its middle can turn up, metres from the slingshot. */
  get range(): { from: number; to: number } {
    const { at } = this.plan;
    const end = at + (this.motion?.reachAlong ?? 0);
    return { from: Math.min(at, end), to: Math.max(at, end) };
  }

  reset(): void {
    this.collider.enabled = true;
    if (!this.motion) return;
    this.motion.reset();
    this.settle();
  }

  /** @param donutAt metres from the slingshot */
  update(dt: number, donutAt: number): void {
    if (!this.collider.enabled || !this.motion) return; // flat, or parked
    if (this.motion.advance(dt, this.plan.at - donutAt)) this.settle();
  }

  private settle(): void {
    this.foot.copy(this.placeAt(this.x, this.at)).y += this.up;
    this.collider.centre.copy(this.foot).y += this.half.y;
  }
}
