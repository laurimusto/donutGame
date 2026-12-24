import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

/** On Earth, m/s². */
export const GRAVITY = 9.81;

export class Gravity implements Force {
  private readonly pull = new Vector3();

  /** @param strength m/s² */
  constructor(private readonly strength = GRAVITY) {}

  apply(body: DonutBody, _footing: Footing, dt: number): void {
    body.applyForce(this.pull.set(0, -this.strength * body.mass, 0), dt);
  }
}
