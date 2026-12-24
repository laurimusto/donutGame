import { Group, Matrix4, type Vector3 } from "three";
import type { Level } from "../level/Level";
import type { Obstacle } from "../level/Obstacle";
import { seededRandom } from "../seededRandom";
import { LocalFrame } from "./LocalFrame";
import type { Materials } from "./Materials";
import { ObstacleBuilder } from "./scenery/ObstacleBuilder";
import { VIEW_DISTANCE } from "./Stage";
import { StaticBatch } from "./StaticBatch";
import type { Theme } from "./themes/Theme";

const CRUSH_TIME = 0.14; // s
const FLAT = 0.13; // share of the height that is left

/** One parked thing. A giant donut turns it into a pancake. */
class Pancake {
  private readonly stand: Matrix4;
  private readonly back: Matrix4;
  private readonly squeeze = new Matrix4();
  private time = -1;

  constructor(
    readonly group: Group,
    readonly z: number,
    frame: LocalFrame,
  ) {
    this.stand = frame.matrix.clone();
    this.back = this.stand.clone().invert();
    group.matrixAutoUpdate = false;
  }

  crush(): void {
    if (this.time < 0) this.time = 0;
  }

  reset(): void {
    if (this.time < 0) return;
    this.time = -1;
    this.shape(0);
  }

  update(dt: number): void {
    if (this.time < 0 || this.time >= CRUSH_TIME) return;
    this.time = Math.min(CRUSH_TIME, this.time + dt);
    this.shape(Math.sqrt(this.time / CRUSH_TIME));
  }

  /** 0 = as it was parked, 1 = flat. It gets wider while it gets lower. */
  private shape(share: number): void {
    this.squeeze.makeScale(1 + 0.3 * share, 1 - (1 - FLAT) * share, 1 + 0.14 * share);
    this.group.matrix.copy(this.stand).multiply(this.squeeze).multiply(this.back);
    this.group.matrixWorldNeedsUpdate = true;
  }
}

/** The solid things on the road. Each one is its own object, so it can be flattened. */
export class ObstacleView {
  readonly group = new Group();
  private readonly things = new Map<Obstacle, Pancake>();

  constructor(level: Level, theme: Theme, materials: Materials) {
    const batch = new StaticBatch();
    const builder = new ObstacleBuilder(batch, materials, theme, seededRandom(21));
    level.obstacles.forEach((obstacle, i) => {
      const { plan, foot } = obstacle;
      const slope = level.hills.slopeAt(plan.at);
      builder.place(obstacle, slope, i);
      const { group } = batch.build();
      this.things.set(obstacle, new Pancake(group, -plan.at, LocalFrame.onHill(foot, plan.yaw ?? 0, -slope)));
      this.group.add(group);
    });
  }

  crush(obstacle: Obstacle): void {
    this.things.get(obstacle)?.crush();
  }

  reset(): void {
    for (const thing of this.things.values()) thing.reset();
  }

  update(dt: number, viewer: Vector3): void {
    for (const thing of this.things.values()) {
      const ahead = viewer.z - thing.z;
      thing.group.visible = ahead > -8 && ahead < VIEW_DISTANCE * 0.6;
      if (thing.group.visible) thing.update(dt);
    }
  }
}
