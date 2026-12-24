import { Vector3 } from "three";
import { BoxCollider } from "../physics/Collider";

export type ObstacleKind = "van" | "hatchback" | "bale" | "boat" | "stall" | "rock" | "cupcake" | "cheese";

export interface ObstaclePlan {
  kind: ObstacleKind;
  at: number;
  x: number;
  /** Turned around the vertical axis, radians. */
  yaw?: number;
  /** Speed down the street, m/s. Below 0 it comes towards the donut. Leave it out for something parked. */
  drive?: number;
}

/** Drives off when the donut is this close, m. */
const WAKE_UP = 105;
/** And stops for good after this distance, m. */
const LONGEST_DRIVE = 130;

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
};

/** Something heavy on the road. It stops the donut. Most of them are parked, some drive. */
export class Obstacle {
  readonly half: Vector3;
  readonly collider: BoxCollider;
  /** The spot on the road under its middle. */
  readonly foot = new Vector3();
  /** Half of the road length it takes up, whichever way it is turned. */
  readonly halfDepth: number;
  readonly halfSpan: number;
  private driven = 0;

  constructor(
    readonly plan: ObstaclePlan,
    private readonly placeAt: (x: number, s: number) => Vector3,
  ) {
    const { yaw = 0 } = plan;
    this.half = OBSTACLE_SIZES[plan.kind];
    this.collider = new BoxCollider(new Vector3(), this.half, yaw);
    this.settle();
    ({ halfDepth: this.halfDepth, halfSpan: this.halfSpan } = Obstacle.footprint(plan));
  }

  /** Half of the road it takes up, along and across, whichever way it is turned. */
  static footprint({ kind, yaw = 0 }: ObstaclePlan): { halfDepth: number; halfSpan: number } {
    const { x, z } = OBSTACLE_SIZES[kind];
    const [c, s] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))];
    return { halfDepth: z * c + x * s, halfSpan: x * c + z * s };
  }

  /** Where it is right now, metres from the slingshot. */
  get at(): number {
    return this.plan.at + this.driven;
  }

  get canDrive(): boolean {
    return Boolean(this.plan.drive);
  }

  /** The part of the street where it can turn up, metres from the slingshot. */
  get range(): { from: number; to: number } {
    const { at, drive = 0 } = this.plan;
    const end = at + Math.sign(drive) * LONGEST_DRIVE;
    return { from: Math.min(at, end), to: Math.max(at, end) };
  }

  reset(): void {
    this.collider.enabled = true;
    if (this.driven === 0) return;
    this.driven = 0;
    this.settle();
  }

  /** @param donutAt metres from the slingshot. Nothing drives off before the donut can see it. */
  update(dt: number, donutAt: number): void {
    const { at, drive = 0 } = this.plan;
    if (!this.collider.enabled || Math.abs(this.driven) >= LONGEST_DRIVE) return; // flat, or there
    if (this.driven === 0 && at - donutAt > WAKE_UP) return;
    this.driven += drive * dt;
    this.settle();
  }

  private settle(): void {
    this.foot.copy(this.placeAt(this.plan.x, this.at));
    this.collider.centre.copy(this.foot).y += this.half.y;
  }
}
