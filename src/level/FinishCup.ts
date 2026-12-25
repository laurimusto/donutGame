import { Vector3 } from "three";
import { TubCollider } from "../physics/Collider";
import { Pool } from "../physics/forces/Pool";

/** The goal: a giant cup of coffee. The street runs in through a doorway. */
export class FinishCup {
  static readonly RADIUS = 8.3;
  static readonly DOOR_HALF_WIDTH = 6.7;
  private static readonly DROP = 1.3; // coffee level below the road
  private static readonly DEPTH = 3;

  /** Middle of the coffee surface. */
  readonly centre: Vector3;
  readonly collider: TubCollider;

  constructor(streetEnd: number, roadHeight: number) {
    const doorDistance = Math.sqrt(FinishCup.RADIUS ** 2 - FinishCup.DOOR_HALF_WIDTH ** 2);
    this.centre = new Vector3(0, roadHeight - FinishCup.DROP, -(streetEnd + doorDistance));
    this.collider = new TubCollider(this.centre, FinishCup.RADIUS, -streetEnd, roadHeight - 0.1);
  }

  get floorHeight(): number {
    return this.centre.y - FinishCup.DEPTH;
  }

  /** A fresh pool of coffee for one run. */
  pour(gravity?: number): Pool {
    return new Pool(this.centre, FinishCup.RADIUS, gravity);
  }
}
