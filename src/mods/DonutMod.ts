import type { DonutSpec } from "./DonutSpec";

/** What an upgrade belongs to. The kitchen has one tab for each. */
export type ModPart = "donut" | "slingshot";

const LEVELS = 15;
const PRICE_GROWTH = 1.82;
/** The levels above this one are for collectors: half the effect, and a price that grows slowly. */
const MASTER = 10;
const MASTER_GROWTH = 1.25;

/**
 * One upgrade line with fifteen levels. Every level makes the donut a bit better,
 * and no upgrade makes anything worse. To add one, add a subclass.
 */
export abstract class DonutMod {
  readonly maxLevel: number = LEVELS;
  readonly part: ModPart = "donut";

  protected constructor(
    readonly id: string,
    readonly title: string,
    /** The annoying thing it fixes, as a short question. */
    readonly problem: string,
    /** What it does about it. */
    readonly fix: string,
    private readonly firstPrice: number,
  ) {}

  /** Changes the donut for the given level (0 = not bought). */
  abstract applyTo(spec: DonutSpec, level: number): void;

  /** The number this upgrade changes, with its unit. */
  abstract read(spec: DonutSpec): string;

  /** What a level is worth for `applyTo`. */
  strengthOf(level: number): number {
    return Math.min(level, MASTER) + Math.max(0, level - MASTER) / 2;
  }

  priceOf(level: number): number {
    const growth = PRICE_GROWTH ** (Math.min(level, MASTER) - 1) * MASTER_GROWTH ** Math.max(0, level - MASTER);
    return Math.round((this.firstPrice * growth) / 5) * 5;
  }
}
