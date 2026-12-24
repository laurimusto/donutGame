import type { DonutSpec } from "./DonutSpec";

/** What an upgrade belongs to. The kitchen has one tab for each. */
export type ModPart = "donut" | "slingshot";

const LEVELS = 10;
const PRICE_GROWTH = 1.82;

/**
 * One upgrade line with ten levels. Every level makes the donut a bit better,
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

  priceOf(level: number): number {
    return Math.round((this.firstPrice * PRICE_GROWTH ** (level - 1)) / 5) * 5;
  }
}
