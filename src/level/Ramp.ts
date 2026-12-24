const SIDE_STEEPNESS = 2;

export interface RampPlan {
  at: number;
  x: number;
  length: number;
  height: number;
  width: number;
}

/** A waffle that bends up and throws the donut into the air. */
export class Ramp {
  readonly end: number;
  slopeX = 0;
  slopeS = 0;

  constructor(readonly plan: RampPlan) {
    this.end = plan.at + plan.length;
  }

  /** Height above the street. Also updates `slopeX` and `slopeS`. */
  heightAt(x: number, s: number): number {
    const { at, length, height, width } = this.plan;
    this.slopeX = 0;
    this.slopeS = 0;
    const t = (s - at) / length;
    const fromSide = width / 2 - Math.abs(x - this.plan.x);
    if (t <= 0 || t > 1 || fromSide <= 0) return 0;

    const top = height * t * t;
    const side = fromSide * SIDE_STEEPNESS;
    if (side < top) {
      this.slopeX = -Math.sign(x - this.plan.x) * SIDE_STEEPNESS;
      return side;
    }
    this.slopeS = (2 * height * t) / length;
    return top;
  }
}
