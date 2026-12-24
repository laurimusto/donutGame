import type { DonutBody } from "../DonutBody";
import type { Footing } from "../Footing";
import type { Force } from "./Force";

const GROW_TIME = 0.28; // s

/** Makes the dough rise, and lets it sink again. */
export class Yeast implements Force {
  /** 1 = normal size. */
  goal = 1;

  apply(body: DonutBody, footing: Footing, dt: number): void {
    const left = this.goal - body.size;
    if (left === 0) return;
    const before = body.shape.outerRadius;
    body.resize(Math.abs(left) < 0.002 ? this.goal : body.size + left * Math.min(1, (2 * dt) / GROW_TIME));
    // It stands on the road the whole time, so its middle goes up and down.
    if (footing.isRolling) body.position.addScaledVector(footing.normal, body.shape.outerRadius - before);
  }
}
