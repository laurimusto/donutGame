import type { DonutSpec } from "./DonutSpec";
import { DonutMod } from "./DonutMod";
import { GRAVITY } from "../physics/forces/Gravity";

export class ButterGlaze extends DonutMod {
  constructor() {
    super("glaze", "Butter glaze", "Slides past friction. Harder to steer.", "Friction", "", 20);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.grip *= 0.85 ** level;
    spec.rollingResistance *= 0.88 ** level;
  }

  read(spec: DonutSpec): string {
    return spec.grip.toFixed(2);
  }
}

export class LiquoriceBand extends DonutMod {
  constructor() {
    super("band", "Liquorice band", "Stiffer slingshot. Faster start.", "Stiffness", "N/m", 20);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.bandStiffness *= 1.24 ** level;
  }

  read(spec: DonutSpec): string {
    return String(Math.round(spec.bandStiffness));
  }
}

export class DenseDough extends DonutMod {
  constructor() {
    super("dough", "Dense dough", "Smashes through things. Slower off the band.", "Weight", "kg", 35);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.density *= 1.13 ** level;
    spec.rollingResistance *= 0.95 ** level; // firm dough bends less
  }

  read(spec: DonutSpec): string {
    return String(Math.round(spec.mass));
  }
}

export class JellyCore extends DonutMod {
  constructor() {
    super("jelly", "Jelly core", "Tap to hop over cars and crates.", "Hop height", "m", 30);
  }

  applyTo(spec: DonutSpec, level: number): void {
    if (level === 0) return;
    spec.bounciness += 0.04 * level;
    spec.hopSpeed = 2.6 + 0.4 * level;
  }

  read(spec: DonutSpec): string {
    const height = spec.hopSpeed ** 2 / (2 * GRAVITY);
    return height.toFixed(2);
  }
}

export class SprinkleStuds extends DonutMod {
  constructor() {
    super("studs", "Sprinkle studs", "Bites into the road, so you turn faster.", "Turning", "m/s²", 25);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.grip += 0.05 * level;
    spec.steering += 0.7 * level;
  }

  read(spec: DonutSpec): string {
    return Math.min(spec.steering, spec.grip * GRAVITY).toFixed(1);
  }
}

export class FizzBottle extends DonutMod {
  override readonly maxLevel = 5;

  constructor() {
    super("fizz", "Fizz bottle", "Tap to fire a soda jet.", "Bursts", "", 50);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.fizzCharges += level;
  }

  read(spec: DonutSpec): string {
    return String(spec.fizzCharges);
  }
}

/** Every mod in the game, in the order they are applied and shown. */
export const MOD_CATALOGUE: readonly DonutMod[] = [
  new ButterGlaze(),
  new LiquoriceBand(),
  new SprinkleStuds(),
  new JellyCore(),
  new DenseDough(),
  new FizzBottle(),
];
