import { Vector3 } from "three";
import { BoxCollider } from "../physics/Collider";
import { Surface } from "../physics/Surface";
import { FinishCup } from "./FinishCup";
import { StreetSection } from "./StreetSection";

const LENGTH = 10; // m of street
const WIDEST = StreetSection.WALL + 0.4; // m from the middle of the road
const NARROWEST = FinishCup.DOOR_HALF_WIDTH - 0.05;
const NARROWING = WIDEST - NARROWEST;
const FACE = Math.hypot(LENGTH, NARROWING);
const SPARE = 0.5; // m, the street goes down a little along a row

/** Two slanted rows of flour sacks. A donut that comes down the pavement is led to the door. */
export class FinishFunnel {
  static readonly HEIGHT = 1.9; // m
  static readonly THICKNESS = 1.1; // m

  readonly colliders: readonly BoxCollider[];
  /** Length of one row, m. */
  readonly length = FACE;

  constructor(
    private readonly streetEnd: number,
    private readonly placeAt: (x: number, s: number) => Vector3,
  ) {
    const half = new Vector3(FACE / 2, FinishFunnel.HEIGHT / 2 + SPARE, FinishFunnel.THICKNESS / 2);
    this.colliders = [-1, 1].map((side) => {
      const centre = this.spot(side, 0.5);
      centre.y += FinishFunnel.HEIGHT / 2;
      const row = new BoxCollider(centre, half, this.yaw(side));
      row.surface = Surface.Flour;
      return row;
    });
  }

  /** On the ground under the middle of a row. `share` runs from 0 (far out) to 1 (at the door). */
  spot(side: number, share: number): Vector3 {
    const out = FinishFunnel.THICKNESS / 2 / FACE;
    const x = side * (WIDEST - NARROWING * share + LENGTH * out);
    return this.placeAt(x, this.streetEnd - LENGTH * (1 - share) + NARROWING * out);
  }

  /** How far a row is turned around the vertical axis. */
  yaw(side: number): number {
    return Math.atan2(LENGTH, -side * NARROWING);
  }
}
