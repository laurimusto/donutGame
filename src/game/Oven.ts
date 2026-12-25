const BURNT = 1.35; // s in the lava without a break
const COOLING = 0.55; // of the heat in one second
/** From this heat on it starts to smoke, 0..1. */
const SMOKING = 0.35;

/** How hot the donut is. In lava it bakes, and everywhere else it cools down again. */
export class Oven {
  private heatNow = 0;

  /** 0 = cool, 1 = burnt. */
  get heat(): number {
    return this.heatNow;
  }

  get isSmoking(): boolean {
    return this.heatNow > SMOKING;
  }

  get isBurnt(): boolean {
    return this.heatNow >= 1;
  }

  pass(dt: number, isInLava: boolean): void {
    if (this.isBurnt) return;
    const change = isInLava ? dt / BURNT : -COOLING * dt;
    this.heatNow = Math.min(1, Math.max(0, this.heatNow + change));
  }
}
