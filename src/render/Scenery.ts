import { Group, type Object3D, type Vector3 } from "three";
import type { Level } from "../level/Level";
import { seededRandom } from "../seededRandom";
import { HouseBuilder } from "./HouseBuilder";
import type { Materials } from "./Materials";
import { SignPainter } from "./SignPainter";
import type { StaticBatch } from "./StaticBatch";
import type { Theme } from "./themes/Theme";
import { TreeBuilder } from "./TreeBuilder";

type Move = (dt: number, viewer: Vector3) => void;

/** Everything beside and above the road. The theme decides which parts there are. */
export class Scenery {
  /** Things that move, such as a windmill. The rest is in the street blocks. */
  readonly group = new Group();
  private readonly moves: Move[] = [];

  constructor(level: Level, theme: Theme, materials: Materials, batch: StaticBatch) {
    const random = seededRandom(20);
    const parts = theme.parts();
    const signs = new SignPainter([...new Set(parts.flatMap((part) => part.words(level.plan.length)))]);
    const site = {
      level,
      theme,
      materials,
      batch,
      random,
      signs,
      houses: new HouseBuilder(batch, materials, signs, theme.houses, random),
      trees: new TreeBuilder(batch, materials, theme.plants, random),
      add: (object: Object3D, move?: Move) => {
        this.group.add(object);
        if (move) this.moves.push(move);
      },
    };
    for (const part of parts) part.build(site);
  }

  update(dt: number, viewer: Vector3): void {
    for (const move of this.moves) move(dt, viewer);
  }
}
