import type { Vector3 } from "three";

/** Something light enough for the donut to knock away. */
export interface Pushable {
  readonly mass: number;
  readonly velocity: Vector3;
  receive(impulse: Vector3): void;
}
