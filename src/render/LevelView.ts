import { Group, type Vector3 } from "three";
import type { Level } from "../level/Level";
import type { Materials } from "./Materials";
import { Scenery } from "./Scenery";
import { StaticBatch, type StaticStreet } from "./StaticBatch";
import { VIEW_DISTANCE } from "./Stage";
import { StreetView } from "./StreetView";
import type { Theme } from "./themes/Theme";

/** Road and scenery: everything that never changes during a run. */
export class LevelView {
  readonly group = new Group();
  private readonly blocks: StaticStreet;
  private readonly scenery: Scenery;

  constructor(level: Level, theme: Theme, materials: Materials) {
    const batch = new StaticBatch();
    const street = new StreetView(level, theme, materials, batch);
    this.scenery = new Scenery(level, theme, materials, batch);
    this.blocks = batch.build();
    this.group.add(street.group, this.blocks.group, this.scenery.group);
  }

  update(dt: number, viewer: Vector3): void {
    this.blocks.showNear(viewer, VIEW_DISTANCE);
    this.scenery.update(dt, viewer);
  }
}
