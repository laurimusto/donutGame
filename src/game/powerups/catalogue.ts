import type { PowerUpKind } from "../../level/PowerUpField";
import type { Run } from "../Run";
import { PowerUp } from "./PowerUp";

/** Pushes for a few seconds. */
export class Espresso extends PowerUp {
  constructor() {
    super("espresso", "Espresso rush!", 1.9);
  }

  begin({ turbo }: Run, seconds: number): void {
    turbo.light(seconds);
  }
}

/** Coins from both sides of the road jump to the donut. */
export class HoneyMagnet extends PowerUp {
  private static readonly REACH = 9; // m

  constructor() {
    super("magnet", "Honey magnet!", 11);
  }

  begin(run: Run): void {
    run.magnetReach = HoneyMagnet.REACH;
  }

  override end(run: Run): void {
    run.magnetReach = 0;
  }
}

/** One crash that costs almost nothing. It waits until it is needed. */
export class SugarGlass extends PowerUp {
  constructor() {
    super("shield", "Sugar glass shield!", Infinity);
  }

  begin({ crust }: Run): void {
    crust.isShielded = true;
  }

  override isUsedUp({ crust }: Run): boolean {
    return !crust.isShielded;
  }
}

/** Grows, and flattens everything that stands in the way. */
export class GiantYeast extends PowerUp {
  static readonly SIZE = 1.75;
  /** A donut that was baked big does not grow without end. */
  private static readonly BIGGEST = 2.9;

  constructor() {
    super("giant", "Giant donut!", 8.5);
  }

  begin({ yeast, bakedSize }: Run): void {
    yeast.goal = Math.max(1, Math.min(GiantYeast.SIZE, GiantYeast.BIGGEST / bakedSize));
  }

  override end({ yeast }: Run): void {
    yeast.goal = 1;
  }
}

/** Throws the donut high over the street. */
export class Marshmallow extends PowerUp {
  private static readonly LIFT = 9; // m/s, about 4 m high

  constructor() {
    super("bounce", "Marshmallow bounce!", 0);
  }

  begin({ donut }: Run): void {
    donut.leap(Marshmallow.LIFT);
  }
}

/** Everything counts twice. */
export class DoubleSugar extends PowerUp {
  constructor() {
    super("double", "Double points!", 11);
  }

  begin({ sheet }: Run): void {
    sheet.boost = 2;
  }

  override end({ sheet }: Run): void {
    sheet.boost = 1;
  }
}

/** Every power-up in the game. To add one: a subclass, a line here, and a model for the bubble. */
export const POWER_UPS: Readonly<Record<PowerUpKind, PowerUp>> = {
  espresso: new Espresso(),
  magnet: new HoneyMagnet(),
  shield: new SugarGlass(),
  giant: new GiantYeast(),
  bounce: new Marshmallow(),
  double: new DoubleSugar(),
};
