import type { CoinRow } from "./CoinField";
import type { LanePlan } from "./IcingLane";
import type { PropPlan } from "./LevelPlan";
import type { ObstacleKind, ObstaclePlan } from "./Obstacle";
import { POWER_UP_KINDS, type PowerUpKind, type PowerUpPlan } from "./PowerUpField";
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
  /** How high the waffles are, 1 = normal. Less where every jump goes far anyway. */
  waffles?: number;
}

/** Power-ups are dealt like cards, so they all come by. The espresso comes twice. */
const POWER_UP_CARDS: readonly PowerUpKind[] = [...POWER_UP_KINDS, "espresso"];

/** Everything on the road while a street is being designed. */
export class StreetSketch {
  readonly lanes: LanePlan[] = [];
  readonly ramps: RampPlan[] = [];
  readonly pads: PadPlan[] = [];
  readonly props: PropPlan[] = [];
  readonly obstacles: ObstaclePlan[] = [];
  readonly coinRows: CoinRow[] = [];
  readonly powerUps: PowerUpPlan[] = [];
  private cards: PowerUpKind[] = ["espresso"];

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
    this.ramps.push({ at, x, length: 5.5 * Math.sqrt(size), height: 1.2 * size * (this.kit.waffles ?? 1), width: 3 });
  }

  pad(at: number, x: number): void {
    this.pads.push({ at, x });
  }

  /**
   * A power-up in a bubble. Without a `kind`, the next card decides.
   * It hangs on the other side of the road when something solid stands here.
   */
  bubble(at: number, wishedX: number, kind = this.nextCard()): void {
    const isBlocked = this.obstacles.some((solid) => Math.abs(solid.at - at) < 6 && Math.abs(solid.x - wishedX) < 2.6);
    this.powerUps.push({ kind, at, x: isBlocked ? -wishedX : wishedX });
  }

  private nextCard(): PowerUpKind {
    if (this.cards.length === 0) {
      const last = this.powerUps.length ? this.powerUps[this.powerUps.length - 1]!.kind : null;
      const rest = [...POWER_UP_CARDS];
      while (rest.length) this.cards.push(rest.splice(Math.floor(this.random() * rest.length), 1)[0]!);
      if (this.cards[0] === last) this.cards.push(this.cards.shift()!); // never the same one twice in a row
    }
    return this.cards.shift()!;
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
