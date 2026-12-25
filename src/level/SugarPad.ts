import type { PushZone } from "../physics/forces/SugarRush";

export interface PadPlan {
  at: number;
  x: number;
}

/** Caramel arrows that push the donut down the street. */
export class SugarPad implements PushZone {
  static readonly LENGTH = 5;
  static readonly HALF_WIDTH = 1.05;
  /** Caramel behind a lucky gate is only there when the luck is good. */
  isThere = true;

  constructor(readonly plan: PadPlan) {}

  contains(x: number, distance: number): boolean {
    const along = distance - this.plan.at;
    return this.isThere && along >= 0 && along <= SugarPad.LENGTH && Math.abs(x - this.plan.x) <= SugarPad.HALF_WIDTH + 0.15;
  }
}
