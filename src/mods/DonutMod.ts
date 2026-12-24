import type { DonutSpec } from "./DonutSpec";

/** One upgrade line. To add a mod, add a subclass: nothing else changes. */
export abstract class DonutMod {
  readonly maxLevel: number = 8;

  protected constructor(
    readonly id: string,
    readonly title: string,
    /** One plain sentence: what it does, and what it costs you. */
    readonly summary: string,
    /** Name of the number this mod changes. */
    readonly measure: string,
    readonly unit: string,
    private readonly firstPrice: number,
  ) {}

  /** Changes the donut for the given level (0 = not bought). */
  abstract applyTo(spec: DonutSpec, level: number): void;

  /** The number this mod changes, without its unit. */
  abstract read(spec: DonutSpec): string;

  priceOf(level: number): number {
    return Math.round((this.firstPrice * 1.7 ** (level - 1)) / 5) * 5;
  }
}
