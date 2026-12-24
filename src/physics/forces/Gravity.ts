import { Vector3 } from "three";
import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

export const GRAVITY = 9.81;

export class Gravity implements Force {
  private readonly pull = new Vector3();

  apply(body: DonutBody, _footing: Footing, dt: number): void {
    body.applyForce(this.pull.set(0, -GRAVITY * body.mass, 0), dt);
  }
}
