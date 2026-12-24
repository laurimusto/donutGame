import { Group, type Vector3 } from "three";
import type { Level } from "../level/Level";
import type { Materials } from "./Materials";
import { Scenery } from "./Scenery";
import { StaticBatch, type StaticStreet } from "./StaticBatch";
import { VIEW_DISTANCE } from "./Stage";
import { StreetView } from "./StreetView";

/** The whole street as one object. */
export class LevelView {
  readonly group = new Group();
  private readonly blocks: StaticStreet;

  constructor(level: Level, materials: Materials) {
    const batch = new StaticBatch();
    const street = new StreetView(level, materials, batch);
    new Scenery(level, materials, batch);
    this.blocks = batch.build();
    this.group.add(street.group, this.blocks.group);
  }

  update(viewer: Vector3): void {
    this.blocks.showNear(viewer, VIEW_DISTANCE);
  }
}
