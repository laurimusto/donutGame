const TAU = Math.PI * 2;
/** Fine steps between two points of the outline. */
const FINE = 4;

/**
 * The edge of the donut seen from the side, as a share of its normal radius.
 * 1 everywhere is a perfect circle. Angles belong to the dough: they turn with it.
 */
export class Outline {
  /** Points around the edge. The dough is smooth between them. */
  static readonly POINTS = 60;
  static readonly ROUND = Outline.from(() => 1);

  readonly isRound: boolean;
  private readonly radius: Float64Array;
  private readonly steps: number;

  constructor(readonly points: readonly number[]) {
    this.isRound = points.every((radius) => Math.abs(radius - points[0]!) < 1e-4);
    this.steps = points.length * FINE;
    this.radius = new Float64Array(this.steps + 1);
    for (let k = 0; k <= this.steps; k++) this.radius[k] = this.smooth(k / FINE);
  }

  static from(radiusAt: (angle: number) => number): Outline {
    return new Outline(Array.from({ length: Outline.POINTS }, (_, i) => radiusAt((i / Outline.POINTS) * TAU)));
  }


  /** This outline on its way to another one. 0 = still this one, 1 = there. */
  towards(goal: Outline, share: number): Outline {
    return new Outline(this.points.map((radius, i) => radius + (goal.points[i]! - radius) * share));
  }

  /** How far the edge is from a circle, on average. 0 = perfect. */
  get unevenness(): number {
    const middle = this.points.reduce((sum, radius) => sum + radius, 0) / this.points.length;
    return Math.sqrt(this.points.reduce((sum, radius) => sum + (radius - middle) ** 2, 0) / this.points.length);
  }

  /** @param firmness 1 = the real outline, 0 = all lumps are pressed flat */
  at(angle: number, firmness = 1): number {
    const { k, t } = this.locate(angle);
    return 1 + (this.radius[k]! * (1 - t) + this.radius[k + 1]! * t - 1) * firmness;
  }

  /**
   * Where the edge reaches furthest in direction `down`, as a turn away from it.
   * An oval does not stand on the point right under its middle.
   */
  footing(down: number, firmness = 1): number {
    if (this.isRound) return 0;
    const step = TAU / this.steps;
    const depth = (i: number) => this.at(down + i * step, firmness) * Math.cos(i * step);
    let best = 0;
    let furthest = -Infinity;
    // Nothing further than 60 degrees away can touch flat ground first.
    const reach = Math.round(this.steps / 6);
    for (let i = -reach; i <= reach; i++) {
      const here = depth(i);
      if (here > furthest) [furthest, best] = [here, i];
    }
    // The top of the curve lies between two steps.
    const [before, after] = [depth(best - 1), depth(best + 1)];
    const bend = before - 2 * furthest + after;
    return (best + (bend < 0 ? (0.5 * (before - after)) / bend : 0)) * step;
  }

  private locate(angle: number): { k: number; t: number } {
    const turns = angle / TAU;
    const position = (turns - Math.floor(turns)) * this.steps;
    const k = Math.min(this.steps - 1, Math.floor(position));
    return { k, t: position - k };
  }

  /** Catmull-Rom curve through the points. `at` counts points. */
  private smooth(at: number): number {
    const n = this.points.length;
    const i = Math.floor(at) % n;
    const t = at - Math.floor(at);
    const [a, b, c, d] = [-1, 0, 1, 2].map((step) => this.points[(i + step + n) % n]!) as [number, number, number, number];
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  }
}
