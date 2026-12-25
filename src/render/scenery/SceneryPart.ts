import type { Object3D, Vector3 } from "three";
import type { Level } from "../../level/Level";
import { StreetSection } from "../../level/StreetSection";
import type { HouseBuilder } from "../HouseBuilder";
import type { Materials } from "../Materials";
import type { SignPainter } from "../SignPainter";
import type { StaticBatch } from "../StaticBatch";
import type { Theme } from "../themes/Theme";
import type { TreeBuilder } from "../TreeBuilder";

/** Where houses and fences begin, metres from the middle of the road. */
export const FRONT = StreetSection.WALL + 0.55;

/** The tools and the place that every part of the scenery works with. */
export interface Site {
  level: Level;
  theme: Theme;
  materials: Materials;
  batch: StaticBatch;
  random: () => number;
  signs: SignPainter;
  houses: HouseBuilder;
  trees: TreeBuilder;
  /** For things that move, or that are too big for the street blocks. */
  add: (object: Object3D, move?: (dt: number, viewer: Vector3) => void) => void;
}

/** One kind of thing beside or above the road. A theme is a list of these. */
export abstract class SceneryPart {
  /** Words this part wants to paint on signs. */
  words(_length: number): readonly string[] {
    return [];
  }

  abstract build(site: Site): void;

  protected height({ level }: Site, s: number): number {
    return level.hills.heightAt(s);
  }

  protected pick<T>({ random }: Site, list: readonly T[]): T {
    return list[Math.floor(random() * list.length)]!;
  }
}

