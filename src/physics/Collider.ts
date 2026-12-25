import { Vector3 } from "three";
import type { Pushable } from "./Pushable";
import { Surface } from "./Surface";

const local = new Vector3();
const outside = new Vector3();

/** A solid thing standing on the street. */
export abstract class Collider {
  /** Set when the thing can be knocked away. Null means it does not move. */
  target: Pushable | null = null;
  enabled = true;
  surface = Surface.Wall;

  protected constructor(
    readonly centre: Vector3,
    /** Nothing of this shape is further from its centre than this. */
    readonly reach: number,
  ) {}

  /**
   * Quick check, so the solver can skip things that are far away.
   * @param _feet height of the lowest point of the donut, for things that only stop it upstairs or downstairs
   */
  isNear(point: Vector3, margin: number, _feet: number): boolean {
    return point.distanceTo(this.centre) <= this.reach + margin;
  }

  /** In which direction a ring around `point` touches first. The search for the exact spot starts there. */
  guess(_point: Vector3): Vector3 {
    return this.centre;
  }

  /**
   * Distance from `point` to the surface (negative = inside).
   * Writes the direction that leads out of the shape into `normal`.
   */
  abstract distanceTo(point: Vector3, normal: Vector3): number;
}

/** A box that can be turned around the vertical axis. */
export class BoxCollider extends Collider {
  private readonly cos: number;
  private readonly sin: number;

  constructor(
    centre: Vector3,
    private readonly half: Vector3,
    yaw = 0,
  ) {
    super(centre, half.length());
    this.cos = Math.cos(yaw);
    this.sin = Math.sin(yaw);
  }

  distanceTo(point: Vector3, normal: Vector3): number {
    const dx = point.x - this.centre.x;
    const dz = point.z - this.centre.z;
    local.set(dx * this.cos - dz * this.sin, point.y - this.centre.y, dx * this.sin + dz * this.cos);

    const ex = Math.abs(local.x) - this.half.x;
    const ey = Math.abs(local.y) - this.half.y;
    const ez = Math.abs(local.z) - this.half.z;
    outside.set(Math.max(ex, 0), Math.max(ey, 0), Math.max(ez, 0));
    let distance = outside.length();

    if (distance > 1e-9) {
      outside.divideScalar(distance);
    } else {
      distance = Math.max(ex, ey, ez);
      outside.set(+(distance === ex), +(distance === ey), +(distance === ez)).normalize();
    }
    const nx = outside.x * Math.sign(local.x);
    const nz = outside.z * Math.sign(local.z);
    normal.set(nx * this.cos + nz * this.sin, outside.y * Math.sign(local.y), nz * this.cos - nx * this.sin);
    return distance;
  }
}

/** An upright post, cup or cone. */
export class PostCollider extends Collider {
  constructor(
    centre: Vector3,
    private readonly radius: number,
    private readonly halfHeight: number,
  ) {
    super(centre, Math.hypot(radius, halfHeight));
  }

  distanceTo(point: Vector3, normal: Vector3): number {
    const dx = point.x - this.centre.x;
    const dy = point.y - this.centre.y;
    const dz = point.z - this.centre.z;
    const flat = Math.hypot(dx, dz) || 1e-9;
    const side = flat - this.radius;
    const end = Math.abs(dy) - this.halfHeight;

    if (side > 0 && end > 0) {
      const distance = Math.hypot(side, end);
      const out = side / distance / flat;
      normal.set(dx * out, (Math.sign(dy) * end) / distance, dz * out);
      return distance;
    }
    if (side > end) {
      normal.set(dx / flat, 0, dz / flat);
      return side;
    }
    normal.set(0, Math.sign(dy) || 1, 0);
    return end;
  }
}

/**
 * The inside of a round tub with a doorway cut into its front (+z) side.
 * Keeps the donut in, instead of out.
 */
export class TubCollider extends Collider {
  constructor(
    centre: Vector3,
    private readonly radius: number,
    /** World z of the doorway. */
    private readonly doorZ: number,
    /** Above this height the doorway is open. */
    private readonly sillHeight: number,
  ) {
    super(centre, radius + 1);
    this.surface = Surface.Porcelain;
  }

  /** The back of the tub is as high as it takes: nobody flies over the finish. */
  override isNear(point: Vector3, margin: number): boolean {
    return Math.hypot(point.x - this.centre.x, point.z - this.centre.z) <= this.reach + margin;
  }

  distanceTo(point: Vector3, normal: Vector3): number {
    const toDoor = point.z - this.doorZ;
    const open = point.y > this.sillHeight;
    if (open && toDoor > 0) return Infinity;

    const dx = point.x - this.centre.x;
    const dz = point.z - this.centre.z;
    const flat = Math.hypot(dx, dz) || 1e-9;
    const toWall = this.radius - flat;
    if (!open && -toDoor < toWall) {
      normal.set(0, 0, -1);
      return -toDoor;
    }
    normal.set(-dx / flat, 0, -dz / flat);
    return toWall;
  }
}
