import type { BoardPlan, RoadMood } from "./BoardPlan";
import { Bridge, type BridgeGap, type BridgePlan } from "./Bridge";
import type { CoinRow } from "./CoinField";
import type { WallPlan } from "./EclairWall";
import type { LanePlan } from "./IcingLane";
import type { PropPlan } from "./LevelPlan";
import type { GatePlan } from "./LuckyGate";
import { fitsUnderBridge, Obstacle, type FlyerKind, type ObstacleKind, type ObstaclePlan } from "./Obstacle";
import { POWER_UP_KINDS, type PowerUpKind, type PowerUpPlan } from "./PowerUpField";
import type { PropKind } from "./Prop";
import type { RampPlan } from "./Ramp";
import { StreetSection } from "./StreetSection";
import type { PadPlan } from "./SugarPad";
import type { TunnelPlan } from "./Tunnel";
import type { SyrupPlan } from "./SyrupPuddle";

/** The things that belong on one kind of street. */
export interface StreetKit {
  /** Fall over at a touch. */
  light: readonly PropKind[];
  /** Cost a lot of speed, unless the dough is dense. */
  heavy: readonly PropKind[];
  /** Do not move at all. */
  solid: readonly ObstacleKind[];
  /** Can come towards the donut. Leave it out where nobody drives. */
  cars?: readonly ObstacleKind[];
  /** Things that fly, swing or roll around here. */
  flyers?: readonly FlyerKind[];
  /** Stands on the pavements. */
  pavement: readonly ObstacleKind[];
  /** How high the waffles are, 1 = normal. Less where every jump goes far anyway. */
  waffles?: number;
  /** Puddles on the way are lava instead of syrup. */
  isHot?: boolean;
}

/** What a bridge looks like, besides where it starts. Lengths in metres. */
export interface BridgeOrder {
  /** What the board over the way up says. */
  name: string;
  /** With the way up. */
  length: number;
  halfWidth: number;
  toX?: number;
  hasRails?: boolean;
  /** Holes. `at` is measured from the start of the bridge. */
  gaps?: readonly BridgeGap[];
}

/** Power-ups are dealt like cards, so they all come by. The espresso comes twice. */
const POWER_UP_CARDS: readonly PowerUpKind[] = [...POWER_UP_KINDS, "espresso"];
/** What can hang behind a lucky door. */
const GIFTS: readonly PowerUpKind[] = ["espresso", "shield", "giant", "double"];
/** Pieces are designed for a road that is 5 m wide on each side. */
const SPREAD = StreetSection.ROAD / 5;
const PILLAR_EVERY = 13; // m

/** Everything on the road while a street is being designed. */
export class StreetSketch {
  readonly lanes: LanePlan[] = [];
  readonly syrup: SyrupPlan[] = [];
  readonly ramps: RampPlan[] = [];
  readonly pads: PadPlan[] = [];
  readonly props: PropPlan[] = [];
  readonly obstacles: ObstaclePlan[] = [];
  readonly coinRows: CoinRow[] = [];
  readonly powerUps: PowerUpPlan[] = [];
  readonly bridges: BridgePlan[] = [];
  readonly gates: GatePlan[] = [];
  readonly walls: WallPlan[] = [];
  readonly boards: BoardPlan[] = [];
  readonly tunnels: TunnelPlan[] = [];
  private cards: PowerUpKind[] = ["espresso"];

  constructor(
    readonly random: () => number,
    private readonly kit: StreetKit,
    /** How narrow the bridges are, and how wide their holes. 0 = easy, 1 = hard. */
    public toughness = 0,
    /** Flights last this many times as long as on earth. */
    readonly airTime = 1,
  ) {}

  between(low: number, high: number): number {
    return low + (high - low) * this.random();
  }

  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]!;
  }

  lane(from: number, to: number, x: number, halfWidth = 0.85): void {
    this.lanes.push({ from, to, x: x * SPREAD, halfWidth });
  }

  puddle(from: number, to: number, x: number, halfWidth = 1.4): void {
    this.syrup.push({ from, to, x: x * SPREAD, halfWidth });
  }

  /** `size` 1 is a normal waffle. */
  ramp(at: number, x: number, size = 1): void {
    this.ramps.push({ at, x: x * SPREAD, length: 5.5 * Math.sqrt(size), height: 1.2 * size * (this.kit.waffles ?? 1), width: 3 });
  }

  pad(at: number, x: number): void {
    this.pads.push({ at, x: x * SPREAD });
  }

  /**
   * A power-up in a bubble. Without a `kind`, the next card decides.
   * It hangs on the other side of the road when something solid stands here.
   */
  bubble(at: number, wishedX: number, kind = this.nextCard()): void {
    const x = wishedX * SPREAD;
    const isBlocked = this.obstacles.some((solid) => Math.abs(solid.at - at) < 6 && Math.abs(solid.x - x) < 2.6);
    this.powerUps.push({ kind, at, x: isBlocked ? -x : x });
  }

  /** Where the last power-up hangs, metres from the slingshot. The first one may come a bit earlier. */
  get lastBubble(): number {
    return Math.max(-35, ...this.powerUps.map(({ at }) => at));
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
    this.props.push({ kind: this.pick(this.kit.light), at, x: x * SPREAD });
  }

  heavy(at: number, x: number): void {
    this.props.push({ kind: this.pick(this.kit.heavy), at, x: x * SPREAD });
  }

  /** Something that does not move. `yaw` turns it across the road. */
  solid(at: number, x: number, yaw = 0): void {
    const isUnder = this.bridges.some((bridge) => at > bridge.at && at < bridge.at + bridge.length);
    const kind = this.pick(isUnder ? this.kit.solid.filter(fitsUnderBridge) : this.kit.solid);
    this.obstacles.push({ kind, at, x: x * SPREAD, yaw });
  }

  /** Parked things side by side from house to house, with one gap. `half` is half of its width, m. */
  blockade(at: number, hole: number, half: number): void {
    const kind = this.pick(this.kit.solid);
    const { halfSpan } = Obstacle.footprint({ kind, at, x: 0 });
    const step = halfSpan * 2 + 0.22;
    for (const side of [-1, 1]) {
      for (let x = hole * SPREAD + side * (half + halfSpan); Math.abs(x) < StreetSection.WALL - halfSpan * 0.6; x += side * step) {
        this.obstacles.push({ kind, at: at + this.between(-0.25, 0.25), x, yaw: 0 });
      }
    }
  }

  /** A rolling pin that rolls `sweep` metres to each side. */
  roller(at: number, x: number, sweep: number, sweepSpeed = 3): void {
    this.obstacles.push({ kind: "roller", at, x: x * SPREAD, sweep, sweepSpeed, phase: this.random() });
  }

  coins(from: number, to: number, x: number, toX = x, lift = 0): void {
    this.coinRows.push({ from, to, fromX: x * SPREAD, toX: toX * SPREAD, count: StreetSketch.countFor(to - from), lift });
  }

  /** An upper floor on stilts. Put things on it with the methods below. */
  bridge(at: number, x: number, { name, length, halfWidth, toX = x, hasRails = false, gaps = [] }: BridgeOrder): Bridge {
    const plan: BridgePlan = { at, length, x: x * SPREAD, toX: toX * SPREAD, halfWidth, hasRails, gaps: gaps.map((gap) => ({ ...gap, at: at + gap.at })) };
    const bridge = new Bridge(plan, () => 0);
    this.bridges.push(plan);
    this.boards.push({ at: at + 1, x: plan.x, width: (halfWidth + Bridge.MOUTH) * 2, text: name, mood: hasRails ? "safe" : "risk" });
    for (let s = bridge.top + 2; s < bridge.to - 1; s += PILLAR_EVERY) {
      if (plan.gaps.some((gap) => s > gap.at - 0.6 && s < gap.at + gap.length + 0.6)) continue;
      const middle = bridge.middleAt(s);
      const feet = halfWidth > 1.5 ? [halfWidth - 0.3, 0.3 - halfWidth] : [0];
      for (const foot of feet) this.obstacles.push({ kind: "pillar", at: s, x: middle + foot });
    }
    return bridge;
  }

  /** Coins on every piece of floor, and an arc of them over each hole for those who jump. */
  coinsOver(bridge: Bridge, from: number, to: number): void {
    let floor = from;
    for (const { at, length } of bridge.plan.gaps) {
      this.coinsOn(bridge, floor, at - 2);
      this.coinsOn(bridge, at + 0.8, at + length - 0.8, 0, 1.1);
      floor = at + length + 2;
    }
    // The last piece pays double.
    if (to > floor) for (const side of [-0.45, 0.45]) this.coinsOn(bridge, floor, to, side);
  }

  /** Coins along the floor of a bridge, `side` metres from its middle. They follow its bends. */
  coinsOn(bridge: Bridge, from: number, to: number, side = 0, lift = 0): void {
    const steps = bridge.plan.toX === bridge.plan.x ? 1 : Math.ceil((to - from) / 12);
    for (let i = 0; i < steps; i++) {
      const [a, b] = [from + ((to - from) * i) / steps, from + ((to - from) * (i + 1)) / steps - (i < steps - 1 ? 2.6 : 0)];
      const count = Math.round((b - a) / 2.6) + 1;
      this.coinRows.push({ from: a, to: b, fromX: bridge.middleAt(a) + side, toX: bridge.middleAt(b) + side, count, lift, isUp: true });
    }
  }

  bubbleOn(bridge: Bridge, at: number, kind = this.nextCard()): void {
    this.powerUps.push({ kind, at, x: bridge.middleAt(at), isUp: true });
  }

  lightOn(bridge: Bridge, at: number, side: number): void {
    this.props.push({ kind: this.pick(this.kit.light), at, x: bridge.middleAt(at) + side, isUp: true });
  }

  /** Three roads. Only luck decides what is on them. */
  gate(at: number): void {
    this.gates.push({ at, gifts: [this.pick(GIFTS), this.pick(GIFTS), this.pick(GIFTS)] });
  }

  /** A board over the start of a road, `width` metres broad. */
  board(at: number, x: number, width: number, text: string, mood: RoadMood): void {
    this.boards.push({ at, x: x * SPREAD, width, text, mood });
  }

  tunnel(from: number, to: number): void {
    this.tunnels.push({ from, to });
  }

  /** Under the floor of a bridge, where nobody looks. */
  treasure(bridge: Bridge, at: number): void {
    // Beside the pillars, not behind one.
    const x = bridge.middleAt(at) + (bridge.plan.halfWidth > 1.5 ? 0 : Math.sign(bridge.middleAt(at)) * -0.95);
    this.props.push({ kind: "chest", at, x });
    this.coinRows.push({ from: at - 9, to: at - 3, fromX: x, toX: x, count: 4 });
  }

  /** A wall along the road. */
  wall(from: number, to: number, x: number): void {
    this.walls.push({ from, to, x: x * SPREAD });
  }

  private static countFor(length: number): number {
    return Math.max(4, Math.min(10, Math.round(length / 4.4)));
  }
}
