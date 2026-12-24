import { GRAVITY } from "../physics/forces/Gravity";
import { DonutMod } from "./DonutMod";
import { DonutSpec } from "./DonutSpec";

const STANDARD = new DonutSpec();
const percent = (value: number) => `${Math.round(value * 100)}%`;

export class LiquoriceBand extends DonutMod {
  constructor() {
    super("band", "Liquorice band", "Weak start?", "Stronger slingshot, faster launch.", 20);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.bandStiffness *= (1 + 0.1 * level) ** 2; // energy grows with the square of speed
  }

  read(spec: DonutSpec): string {
    return `Power ${percent(Math.sqrt(spec.bandStiffness / STANDARD.bandStiffness))}`;
  }
}

export class SprinkleStuds extends DonutMod {
  constructor() {
    super("studs", "Sprinkle studs", "Bad steering?", "Turns sharper and grips on snow and icing.", 20);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.steering += 1.05 * level;
    spec.grip += 0.09 * level;
    spec.hold = 0.075 * level;
  }

  read(spec: DonutSpec): string {
    return `Steering ${percent(spec.steering / STANDARD.steering)}`;
  }
}

export class ButterGlaze extends DonutMod {
  constructor() {
    super("glaze", "Butter glaze", "Stops too early?", "Slippery: rolls longer, and slides on after a fall.", 25);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.rollingResistance *= 0.92 ** level;
    spec.sideGrip *= 0.82 ** level;
  }

  read(spec: DonutSpec): string {
    return `Rolling drag ${percent(spec.rollingResistance / STANDARD.rollingResistance)}`;
  }
}

export class HoneyCoat extends DonutMod {
  constructor() {
    super("honey", "Honey coat", "Missing coins?", "Sticky: coins jump to the donut.", 25);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.coinReach += 0.32 * level;
  }

  read(spec: DonutSpec): string {
    return `Coin reach ${spec.coinReach.toFixed(1)} m`;
  }
}

export class JellyCore extends DonutMod {
  constructor() {
    super("jelly", "Jelly core", "Car in the way?", "Tap to hop over it.", 30);
  }

  applyTo(spec: DonutSpec, level: number): void {
    if (level === 0) return;
    spec.bounciness += 0.025 * level;
    spec.hopSpeed = Math.sqrt(2 * GRAVITY * (0.6 + 0.2 * level));
  }

  read(spec: DonutSpec): string {
    return `Hop height ${(spec.hopSpeed ** 2 / (2 * GRAVITY)).toFixed(1)} m`;
  }
}

export class DenseDough extends DonutMod {
  constructor() {
    super("dough", "Dense dough", "Crates slow you down?", "Heavier: smashes through and keeps its speed.", 30);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.density *= 1.13 ** level;
    spec.rollingResistance *= 0.95 ** level; // firm dough bends less
  }

  read(spec: DonutSpec): string {
    return `Weight ${Math.round(spec.mass)} kg`;
  }
}

export class CrispyCrust extends DonutMod {
  constructor() {
    super("crust", "Crispy crust", "Crashes end your run?", "Bounces over the car instead.", 40);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.crustSaves = Math.ceil(level / 3);
    spec.crustKeeps = level === 0 ? 0 : 0.35 + 0.05 * level;
  }

  read({ crustSaves, crustKeeps }: DonutSpec): string {
    return crustSaves === 0 ? "No saves" : `${crustSaves} ${crustSaves === 1 ? "save" : "saves"}, keeps ${percent(crustKeeps)} speed`;
  }
}

export class FizzBottle extends DonutMod {
  constructor() {
    super("fizz", "Fizz bottle", "Stuck on flat road?", "Tap to fire a soda jet.", 40);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.fizzCharges = Math.ceil(level / 2);
    spec.fizzThrust = level === 0 ? 0 : 5 + 0.3 * level;
  }

  read({ fizzCharges, fizzThrust }: DonutSpec): string {
    if (fizzCharges === 0) return "No jets";
    return `${fizzCharges} ${fizzCharges === 1 ? "jet" : "jets"}, power ${percent(fizzThrust / 5.3)}`;
  }
}

/** Every upgrade in the game, in the order they are applied and shown. */
export const MOD_CATALOGUE: readonly DonutMod[] = [
  new LiquoriceBand(),
  new SprinkleStuds(),
  new ButterGlaze(),
  new CrispyCrust(),
  new JellyCore(),
  new DenseDough(),
  new HoneyCoat(),
  new FizzBottle(),
];
