import { GRAVITY } from "../physics/forces/Gravity";
import { DonutMod } from "./DonutMod";
import { DonutSpec } from "./DonutSpec";

const STANDARD = new DonutSpec();
const percent = (value: number) => `${Math.round(value * 100)}%`;

export class RollingPin extends DonutMod {
  /** A round donut cannot get rounder. */
  override readonly maxLevel = 10;

  constructor() {
    super("pin", "Rolling pin", "Bumpy ride?", "Rolls the lumps out. Shape the dough by hand.", 20);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.kneading = level / this.maxLevel;
  }

  read(spec: DonutSpec): string {
    return `Shape holds ${percent(spec.kneading)}`;
  }
}

/** The slingshot is one thing made of three parts. */
abstract class SlingshotMod extends DonutMod {
  override readonly part = "slingshot";
}

export class LiquoriceBand extends SlingshotMod {
  constructor() {
    super("band", "Liquorice band", "Weak start?", "A stronger band shoots faster.", 20);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.bandStiffness *= (1 + 0.035 * level) ** 2; // energy grows with the square of speed
  }

  read(spec: DonutSpec): string {
    return `Power ${percent(Math.sqrt(spec.bandStiffness / STANDARD.bandStiffness))}`;
  }
}

export class TallPosts extends SlingshotMod {
  constructor() {
    super("posts", "Bigger posts", "Short pull?", "Pull the band further back. New posts at level 3, 6 and 9.", 20);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.pull += 0.15 * level;
  }

  read(spec: DonutSpec): string {
    return `Pull ${spec.pull.toFixed(2)} m`;
  }
}

export class CaramelRunway extends SlingshotMod {
  constructor() {
    super("runway", "Caramel runway", "Slow first metres?", "Hot caramel right after the band pushes on.", 25);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.runway = 0.9 * level;
  }

  read(spec: DonutSpec): string {
    return spec.runway === 0 ? "No runway" : `Runway ${spec.runway.toFixed(1)} m`;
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

export class GoldenSprinkles extends DonutMod {
  constructor() {
    super("gold", "Golden sprinkles", "Too few coins?", "Every coin counts more, as money and as points.", 30);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.coinWorth = 1 + 0.1 * level;
  }

  read(spec: DonutSpec): string {
    return `Coins ${spec.coinWorth.toFixed(2).replace(/0$/, "")}x`;
  }
}

export class JellyCore extends DonutMod {
  constructor() {
    super("jelly", "Jelly core", "Car in the way?", "Jumps higher, until it clears the roof.", 30);
  }

  applyTo(spec: DonutSpec, level: number): void {
    if (level === 0) return;
    spec.bounciness += 0.01 * level;
    spec.hopSpeed = Math.sqrt(2 * GRAVITY * (0.9 + 0.17 * level));
  }

  read(spec: DonutSpec): string {
    return `Jump height ${(spec.hopSpeed ** 2 / (2 * GRAVITY)).toFixed(2)} m`;
  }
}

export class DenseDough extends DonutMod {
  constructor() {
    super("dough", "Dense dough", "Crates slow you down?", "Heavier: smashes through and keeps its speed.", 30);
  }

  applyTo(spec: DonutSpec, level: number): void {
    spec.density *= 1.07 ** level;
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
  new TallPosts(),
  new CaramelRunway(),
  new RollingPin(),
  new SprinkleStuds(),
  new ButterGlaze(),
  new CrispyCrust(),
  new JellyCore(),
  new DenseDough(),
  new HoneyCoat(),
  new GoldenSprinkles(),
  new FizzBottle(),
];
