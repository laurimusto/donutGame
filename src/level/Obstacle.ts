import { Vector3 } from "three";
import { BoxCollider } from "../physics/Collider";

export type ObstacleKind = "van" | "hatchback" | "bale" | "boat" | "stall" | "rock" | "cupcake" | "cheese";

export interface ObstaclePlan {
  kind: ObstacleKind;
  at: number;
  x: number;
  /** Turned around the vertical axis, radians. */
  yaw?: number;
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
};

/** Something heavy on the road. It stops the donut and does not move. */
export class Obstacle {
  readonly half: Vector3;
  readonly collider: BoxCollider;
  /** Half of the road length it takes up, whichever way it is turned. */
  readonly halfDepth: number;
  readonly halfSpan: number;

  constructor(
    readonly plan: ObstaclePlan,
    readonly foot: Vector3,
  ) {
    const { yaw = 0 } = plan;
    this.half = OBSTACLE_SIZES[plan.kind];
    this.collider = new BoxCollider(foot.clone().setY(foot.y + this.half.y), this.half, yaw);
    const [c, s] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))];
    this.halfDepth = this.half.z * c + this.half.x * s;
    this.halfSpan = this.half.x * c + this.half.z * s;
  }
}
