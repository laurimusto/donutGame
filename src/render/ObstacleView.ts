import { Group, Matrix4, type Vector3 } from "three";
import type { Level } from "../level/Level";
import type { Obstacle } from "../level/Obstacle";
import { Swinging } from "../level/Motion";
import { seededRandom } from "../seededRandom";
import { LocalFrame } from "./LocalFrame";
import type { Materials } from "./Materials";
import { FlyerBuilder } from "./scenery/FlyerBuilder";
import { ObstacleBuilder } from "./scenery/ObstacleBuilder";
import { VIEW_DISTANCE } from "./Stage";
import { StaticBatch, type StaticStreet } from "./StaticBatch";
import type { Theme } from "./themes/Theme";

const CRUSH_TIME = 0.14; // s
const FLAT = 0.13; // share of the height that is left
const RANGE = VIEW_DISTANCE * 0.6; // m
const spin = new Matrix4();
const axle = new Matrix4();

/** One thing on the road. A giant donut turns it into a pancake. */
abstract class Pancake {
  protected readonly stand = new Matrix4();
  private readonly back: Matrix4;
  private readonly squeeze = new Matrix4();
  private readonly matrix = new Matrix4();
  private time = -1;

  constructor(
    readonly obstacle: Obstacle,
    private readonly level: Level,
  ) {
    this.back = this.settle().clone().invert();
  }

  crush(): void {
    if (this.time < 0) this.time = 0;
  }

  reset(): void {
    if (this.time < 0) return;
    this.time = -1;
    this.shape();
  }

  update(dt: number): void {
    const isFalling = this.time >= 0 && this.time < CRUSH_TIME;
    if (isFalling) this.time = Math.min(CRUSH_TIME, this.time + dt);
    if (isFalling || this.hasMoved()) this.shape();
  }

  protected hasMoved(): boolean {
    return false;
  }

  /** Moves the picture of the thing, measured from where it was built. */
  protected abstract show(matrix: Matrix4): void;

  /** Stands where the obstacle is now, tilted with the hill. */
  protected settle(): Matrix4 {
    const { at, foot, plan } = this.obstacle;
    return this.stand.copy(LocalFrame.onHill(foot, plan.yaw ?? 0, -this.level.hills.slopeAt(at)).matrix);
  }

  /** It gets wider while it gets lower. */
  private shape(): void {
    const share = Math.sqrt(Math.max(0, this.time) / CRUSH_TIME); // 0 = as it was built, 1 = flat
    this.squeeze.makeScale(1 + 0.3 * share, 1 - (1 - FLAT) * share, 1 + 0.14 * share);
    this.show(this.matrix.copy(this.settle()).multiply(this.squeeze).multiply(this.back));
  }
}

/** Parked: a part of the big meshes of its street block, so it costs no extra draw call. */
class Parked extends Pancake {
  private readonly slice;

  constructor(obstacle: Obstacle, level: Level, batch: StaticBatch, draw: () => void) {
    super(obstacle, level);
    this.slice = batch.slice(draw);
  }

  protected show(matrix: Matrix4): void {
    this.slice.shape(matrix);
  }
}

/** Moves: it has meshes of its own. */
class Moving extends Pancake {
  private drawnAt: number;
  private drawnX: number;
  private drawnUp = 0;

  constructor(
    obstacle: Obstacle,
    level: Level,
    private readonly group: Group,
  ) {
    super(obstacle, level);
    [this.drawnAt, this.drawnX] = [obstacle.at, obstacle.x];
    group.matrixAutoUpdate = false;
  }

  override update(dt: number, ahead = 0): void {
    this.group.visible = ahead > -8 && ahead < RANGE;
    if (this.group.visible) super.update(dt);
  }

  protected override hasMoved(): boolean {
    const { at, x, up } = this.obstacle;
    if (at === this.drawnAt && x === this.drawnX && up === this.drawnUp) return false;
    [this.drawnAt, this.drawnX, this.drawnUp] = [at, x, up];
    return true;
  }

  /** A rolling pin turns as far as it has rolled. */
  protected override settle(): Matrix4 {
    super.settle();
    const { half } = this.obstacle;
    const turned = this.turn();
    if (!turned) return this.stand;
    this.stand.multiply(axle.makeTranslation(0, half.y, 0));
    return this.stand.multiply(turned).multiply(axle.makeTranslation(0, -half.y, 0));
  }

  private turn(): Matrix4 | null {
    const { plan, x, at, half, motion } = this.obstacle;
    if (plan.kind === "roller" || plan.kind === "tumbleweed") return spin.makeRotationZ(-x / half.y);
    if (plan.kind === "snowball") return spin.makeRotationX(-at / half.y);
    if (plan.kind === "ufo") return spin.makeRotationY(x * 1.5);
    return motion instanceof Swinging ? spin.makeRotationZ(motion.lean) : null;
  }

  protected show(matrix: Matrix4): void {
    this.group.matrix.copy(matrix);
    this.group.matrixWorldNeedsUpdate = true;
  }
}

/** The solid things on the road. */
export class ObstacleView {
  readonly group = new Group();
  private readonly things = new Map<Obstacle, Pancake>();
  private readonly blocks: StaticStreet;

  constructor(level: Level, theme: Theme, materials: Materials) {
    const [parked, moving] = [new StaticBatch(), new StaticBatch()];
    const random = seededRandom(21);
    const parkedBuilder = new ObstacleBuilder(parked, materials, theme, random);
    const movingBuilder = new ObstacleBuilder(moving, materials, theme, random);
    level.obstacles.forEach((obstacle, i) => {
      const slope = level.hills.slopeAt(obstacle.at);
      if (!obstacle.motion) {
        this.things.set(obstacle, new Parked(obstacle, level, parked, () => parkedBuilder.place(obstacle, slope, i)));
        return;
      }
      movingBuilder.place(obstacle, slope, i);
      const { group } = moving.build();
      this.things.set(obstacle, new Moving(obstacle, level, group));
      this.group.add(group);
    });
    for (const { plan, at, half } of level.obstacles) {
      const { rope, lift = 0, x } = plan;
      if (rope) new FlyerBuilder(parked, materials).gantry(LocalFrame.onHill(level.placeAt(x, at), 0, 0), at, x, lift + half.y + rope);
    }
    this.blocks = parked.build();
    this.group.add(this.blocks.group);
  }

  crush(obstacle: Obstacle): void {
    this.things.get(obstacle)?.crush();
  }

  reset(): void {
    for (const thing of this.things.values()) thing.reset();
  }

  update(dt: number, viewer: Vector3): void {
    this.blocks.showNear(viewer, RANGE);
    for (const thing of this.things.values()) {
      if (thing instanceof Moving) thing.update(dt, viewer.z + thing.obstacle.at);
      else thing.update(dt);
    }
  }
}
