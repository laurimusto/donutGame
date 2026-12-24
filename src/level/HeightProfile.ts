export type HillPoint = readonly [distance: number, height: number];

const TABLE_STEP = 0.5; // m

/**
 * Smooth hill line through a few control points (natural cubic spline).
 * Smooth matters: a sharp corner would kick the donut into the air.
 */
export class HeightProfile {
  private readonly start: number;
  private readonly heights: Float64Array;
  private readonly slopes: Float64Array;

  constructor(points: readonly HillPoint[]) {
    const bend = HeightProfile.solveBends(points);
    const last = points[points.length - 1]!;
    this.start = points[0]![0];
    const size = Math.ceil((last[0] - this.start) / TABLE_STEP) + 1;
    this.heights = new Float64Array(size);
    this.slopes = new Float64Array(size);

    let i = 0;
    for (let k = 0; k < size; k++) {
      const s = Math.min(this.start + k * TABLE_STEP, last[0]);
      while (i < points.length - 2 && s > points[i + 1]![0]) i++;
      const [s0, h0] = points[i]!;
      const [s1, h1] = points[i + 1]!;
      const w = s1 - s0;
      const a = (s1 - s) / w;
      const b = (s - s0) / w;
      const m0 = bend[i]!;
      const m1 = bend[i + 1]!;
      this.heights[k] = a * h0 + b * h1 + (((a ** 3 - a) * m0 + (b ** 3 - b) * m1) * w * w) / 6;
      this.slopes[k] = (h1 - h0) / w + (((1 - 3 * a * a) * m0 + (3 * b * b - 1) * m1) * w) / 6;
    }
  }

  heightAt(distance: number): number {
    const { k, t } = this.locate(distance);
    const h0 = this.heights[k]!;
    const h1 = this.heights[k + 1]!;
    const m0 = this.slopes[k]! * TABLE_STEP;
    const m1 = this.slopes[k + 1]! * TABLE_STEP;
    const t2 = t * t;
    const t3 = t2 * t;
    return h0 * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + h1 * (3 * t2 - 2 * t3) + m1 * (t3 - t2);
  }

  /** Height change per metre travelled. Negative = downhill. */
  slopeAt(distance: number): number {
    const { k, t } = this.locate(distance);
    return this.slopes[k]! * (1 - t) + this.slopes[k + 1]! * t;
  }

  private locate(distance: number): { k: number; t: number } {
    const position = Math.max(0, (distance - this.start) / TABLE_STEP);
    const k = Math.min(Math.floor(position), this.heights.length - 2);
    return { k, t: Math.min(1, position - k) };
  }

  /** Second derivative at every control point (Thomas algorithm). */
  private static solveBends(points: readonly HillPoint[]): Float64Array {
    const n = points.length;
    const bend = new Float64Array(n);
    const upper = new Float64Array(n);
    const right = new Float64Array(n);
    for (let i = 1; i < n - 1; i++) {
      const [s0, h0] = points[i - 1]!;
      const [s1, h1] = points[i]!;
      const [s2, h2] = points[i + 1]!;
      const lower = s1 - s0;
      const next = s2 - s1;
      const pivot = 2 * (lower + next) - lower * upper[i - 1]!;
      upper[i] = next / pivot;
      right[i] = (6 * ((h2 - h1) / next - (h1 - h0) / lower) - lower * right[i - 1]!) / pivot;
    }
    for (let i = n - 2; i > 0; i--) bend[i] = right[i]! - upper[i]! * bend[i + 1]!;
    return bend;
  }
}
