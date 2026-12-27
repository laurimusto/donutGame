import { Group, type Vector3 } from "three";
import type { Level } from "../level/Level";
import type { Materials } from "./Materials";
import { ArchBuilder } from "./roads/ArchBuilder";
import { BoardBuilder } from "./roads/BoardBuilder";
import { BridgeBuilder } from "./roads/BridgeBuilder";
import { EclairBuilder } from "./roads/EclairBuilder";
import { TunnelBuilder } from "./roads/TunnelBuilder";
import { RoadPaint } from "./roads/RoadPaint";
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
    LevelView.buildSpecialRoads(level, materials, batch);
    this.blocks = batch.build();
    this.group.add(street.group, this.blocks.group, this.scenery.group);
  }

  private static buildSpecialRoads(level: Level, materials: Materials, batch: StaticBatch): void {
    const paint = new RoadPaint(level, batch);
    const bridges = new BridgeBuilder(level, materials, batch);
    for (const bridge of level.bridges) bridges.build(bridge);
    const eclairs = new EclairBuilder(level, materials, batch);
    for (const wall of level.walls) eclairs.build(wall);
    const arches = new ArchBuilder(level, materials, batch, paint);
    for (const gate of level.gates) arches.build(gate);
    const rolls = new TunnelBuilder(level, materials, batch);
    for (const tunnel of level.tunnels) rolls.build(tunnel);
    const { boards } = level.plan;
    if (boards.length === 0) return;
    const builder = new BoardBuilder(level, materials, batch, paint, boards);
    for (const board of boards) builder.build(board);
  }

  update(dt: number, viewer: Vector3): void {
    this.blocks.showNear(viewer, VIEW_DISTANCE);
    this.scenery.update(dt, viewer);
  }
}
