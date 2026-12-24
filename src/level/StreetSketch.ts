import type { CoinRow } from "./CoinField";
import type { LanePlan } from "./IcingLane";
import type { PropPlan } from "./LevelPlan";
import type { ObstacleKind, ObstaclePlan } from "./Obstacle";
import type { PropKind } from "./Prop";
import type { RampPlan } from "./Ramp";
import type { PadPlan } from "./SugarPad";

/** The things that belong on one kind of street. */
export interface StreetKit {
  /** Fall over at a touch. */
  light: readonly PropKind[];
  /** Cost a lot of speed, unless the dough is dense. */
  heavy: readonly PropKind[];
  /** Do not move at all. */
  solid: readonly ObstacleKind[];
}

/** Everything on the road while a street is being designed. */
export class StreetSketch {
  readonly lanes: LanePlan[] = [];
  readonly ramps: RampPlan[] = [];
  readonly pads: PadPlan[] = [];
  readonly props: PropPlan[] = [];
  readonly obstacles: ObstaclePlan[] = [];
  readonly coinRows: CoinRow[] = [];

  constructor(
    readonly random: () => number,
    private readonly kit: StreetKit,
  ) {}

  between(low: number, high: number): number {
    return low + (high - low) * this.random();
  }

  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]!;
  }

  lane(from: number, to: number, x: number, halfWidth = 0.85): void {
    this.lanes.push({ from, to, x, halfWidth });
  }

  /** `size` 1 is a normal waffle. */
  ramp(at: number, x: number, size = 1): void {
    this.ramps.push({ at, x, length: 5.5 * Math.sqrt(size), height: 1.2 * size, width: 3 });
  }

  pad(at: number, x: number): void {
    this.pads.push({ at, x });
  }

  light(at: number, x: number): void {
    this.props.push({ kind: this.pick(this.kit.light), at, x });
  }

  heavy(at: number, x: number): void {
    this.props.push({ kind: this.pick(this.kit.heavy), at, x });
  }

  /** Something that does not move. `yaw` turns it across the road. */
  solid(at: number, x: number, yaw = 0): void {
    const kind = this.pick(this.kit.solid);
    this.obstacles.push({ kind, at, x, yaw });
  }

  coins(from: number, to: number, x: number, toX = x, lift = 0): void {
    const count = Math.max(4, Math.min(10, Math.round((to - from) / 4.4)));
    this.coinRows.push({ from, to, fromX: x, toX, count, lift });
  }
}
