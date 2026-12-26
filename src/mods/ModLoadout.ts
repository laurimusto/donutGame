import { Outline } from "../physics/Outline";
import type { DonutMod } from "./DonutMod";
import { DonutSpec } from "./DonutSpec";

export type ModLevels = Record<string, number>;

/** Which mods the player owns, and the donut they add up to. */
export class ModLoadout {
  private readonly levels = new Map<string, number>();

  constructor(
    readonly catalogue: readonly DonutMod[],
    saved: ModLevels = {},
    /** The outline the player drew. */
    public wish: Outline = Outline.ROUND,
  ) {
    for (const mod of catalogue) {
      const level = Math.floor(Number(saved[mod.id]) || 0);
      this.levels.set(mod.id, Math.min(mod.maxLevel, Math.max(0, level)));
    }
  }

  levelOf(mod: DonutMod): number {
    return this.levels.get(mod.id) ?? 0;
  }

  isMaxed(mod: DonutMod): boolean {
    return this.levelOf(mod) >= mod.maxLevel;
  }

  nextPrice(mod: DonutMod): number | null {
    return this.isMaxed(mod) ? null : mod.priceOf(this.levelOf(mod) + 1);
  }

  upgrade(mod: DonutMod): void {
    if (!this.isMaxed(mod)) this.levels.set(mod.id, this.levelOf(mod) + 1);
  }

  /** The finished donut. Pass a mod to preview it one level higher. */
  build(preview?: DonutMod): DonutSpec {
    const spec = new DonutSpec();
    spec.wish = this.wish;
    for (const mod of this.catalogue) {
      const extra = mod === preview && !this.isMaxed(mod) ? 1 : 0;
      mod.applyTo(spec, mod.strengthOf(this.levelOf(mod) + extra));
    }
    return spec;
  }

  toJSON(): ModLevels {
    return Object.fromEntries(this.levels);
  }
}
