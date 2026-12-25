import { Vector3 } from "three";
import { Collider } from "../physics/Collider";
import { Surface } from "../physics/Surface";

const FAR = 100; // m

/**
 * Something smooth that runs along the street and follows the hills: a wall, a railing,
 * the ceiling under a bridge. A donut slides along it, and does not crash into it.
 */
export abstract class LongWall extends Collider {
  private readonly aim = new Vector3();

  protected constructor(
    /** Where it starts and ends, metres from the slingshot. */
    readonly from: number,
    readonly to: number,
  ) {
    super(new Vector3(0, 0, -(from + to) / 2), 0); // `from` and `to` say where it is
    this.surface = Surface.Flour;
  }

  /** Can a donut at `point` touch it? `feet` is the height of its lowest point. */
  protected abstract blocks(point: Vector3, s: number, feet: number, margin: number): boolean;

  /** From the donut to the wall. Any length. */
  protected abstract towards(point: Vector3, out: Vector3): Vector3;

  override isNear(point: Vector3, margin: number, feet: number): boolean {
    const s = -point.z;
    return s > this.from - margin && s < this.to + margin && this.blocks(point, s, feet, margin);
  }

  override guess(point: Vector3): Vector3 {
    return this.towards(point, this.aim).setLength(FAR).add(point);
  }

  protected covers(s: number): boolean {
    return s >= this.from && s <= this.to;
  }
}

/** Something long that is measured sideways from a line in its middle. */
export abstract class SideWall extends LongWall {
  /** Middle line, metres from the middle of the road. */
  protected abstract middleAt(s: number): number;
  /** Change of that line per metre down the street. */
  protected abstract bendAt(s: number): number;
  /** From the middle line to the surface, m. */
  protected abstract halfWidthAt(s: number): number;
  protected abstract flareAt(s: number): number;
  /** 1 = keeps the donut out, -1 = keeps it in. */
  protected abstract readonly facing: 1 | -1;

  protected towards(point: Vector3, out: Vector3): Vector3 {
    return out.set(this.sideOf(point) * -this.facing, 0, 0);
  }

  override distanceTo(point: Vector3, normal: Vector3): number {
    const s = -point.z;
    if (!this.covers(s)) return Infinity;
    const side = this.sideOf(point);
    const lean = side * this.bendAt(s) + this.flareAt(s);
    const length = Math.hypot(1, lean);
    normal.set((side * this.facing) / length, 0, (this.facing * lean) / length);
    return ((Math.abs(point.x - this.middleAt(s)) - this.halfWidthAt(s)) * this.facing) / length;
  }

  private sideOf(point: Vector3): 1 | -1 {
    return point.x < this.middleAt(-point.z) ? -1 : 1;
  }
}
