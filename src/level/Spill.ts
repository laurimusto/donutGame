export interface SpillPlan {
  from: number;
  to: number;
  x: number;
  halfWidth: number;
}

/** Something thick that was poured on the road. It has a wavy edge and round ends. */
export abstract class Spill {
  constructor(readonly plan: SpillPlan) {}

  /** `side` is -1 or 1. The picture and the physics use the same outline. */
  halfWidthAt(s: number, side: number): number {
    const { from, to, halfWidth, x } = this.plan;
    const toEnd = Math.min(s - from, to - s) / halfWidth;
    if (toEnd <= 0) return 0;
    const round = toEnd >= 1 ? 1 : Math.sqrt(1 - (1 - toEnd) ** 2);
    const phase = x * 3.1 + from * 0.37 + side * 1.9;
    const wave = 0.1 * Math.sin(s * 0.62 + phase) + 0.07 * Math.sin(s * 1.7 + phase * 2.3) + 0.03 * Math.sin(s * 4.1 + phase);
    return halfWidth * round * (1 + wave);
  }

  contains(x: number, s: number): boolean {
    const { from, to } = this.plan;
    if (s < from || s > to) return false;
    const offset = x - this.plan.x;
    return Math.abs(offset) < this.halfWidthAt(s, Math.sign(offset) || 1);
  }
}
