import { Spill, type SpillPlan } from "./Spill";

export type SyrupPlan = SpillPlan;

/** Sticky syrup. It does not stop the donut, but it eats its speed. */
export class SyrupPuddle extends Spill {
  /** Syrup behind a lucky gate is only there when the luck is bad. */
  isThere = true;

  override contains(x: number, s: number): boolean {
    return this.isThere && super.contains(x, s);
  }
}
