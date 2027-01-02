import { Bridge } from "./Bridge";
import type { LevelPlan } from "./LevelPlan";
import { LuckyGate } from "./LuckyGate";
import { fitsUnderBridge, Obstacle, type FlyerKind, type ObstacleKind, type ObstaclePlan } from "./Obstacle";
import { StreetSection } from "./StreetSection";
import type { StreetKit } from "./StreetSketch";
import { SugarPad } from "./SugarPad";
import type { SyrupPlan } from "./SyrupPuddle";
import { WayFinder } from "./WayFinder";

/** Things on a kilometre of road: at the start of the street, and at its end. */
export type Rise = readonly [start: number, end: number];

/** How hard a street is, besides its pieces. */
export interface Trouble {
  /** Parked things. */
  parked: Rise;
  /** Rolling pins that sweep across the road. */
  rollers: Rise;
  /** Cars that come towards the donut. */
  traffic: Rise;
  syrup: Rise;
  /** What flies, swings and rolls. */
  flyers: Rise;
  /** Metres between two things on the same pavement, or nobody would need the road. */
  pavement: Rise;
  /** Free road on each side of the way that always stays open, m. Less is harder. */
  clearance: number;
  /** Nothing is added before this, metres from the slingshot. */
  quiet: number;
}

const FIRST = 105; // m from the slingshot

/** How hard a street is, as numbers. Grade 0 is the first street, 9 the last one, and there is no end. Below 0 there is less of everything. */
export const troubleOf = (grade: number): Trouble => {
  const g = Math.max(0, grade);
  const share = Math.max(0.25, 1 + Math.min(0, grade) * 0.45);
  return {
    parked: [(2 + g * 1.6) * share, (30 + g * 6.5) * share],
    rollers: [g * 0.5, (3 + g) * share],
    traffic: g < 1 ? [0, 0] : [g * 0.4, 1.6 + g * 0.8],
    flyers: g < 1 ? [0, 1.5 * share] : [0.6 + g * 0.3, 2.5 + g * 0.75],
    syrup: [(1.5 + g * 0.4) * share, (6 + g * 0.6) * share],
    pavement: [38 - g, 24 - g],
    clearance: Math.max(0.42, 0.95 - g * 0.06),
    quiet: Math.max(FIRST, 300 - g * 195),
  };
};

const LAST = 72; // m before the cup
const FURTHEST_OUT = StreetSection.ROAD - 1.1; // m from the middle
const TRIES = 12; // for each thing
const APART = 0.7; // m between two things
/** So many things side by side are a narrow passage. Nothing else belongs there. */
const FULL_ROW = 5;
/** Power-ups closer than this to the last one are taken away, m. Too many of them make a run boring. */
const BUBBLES_APART = 95;
/** But the next one must not be further than this, m. */
const LONGEST_WAIT = 235;
/** Where things stand on the pavement, metres from the middle of the road. */
const [KERB_SIDE, HOUSE_SIDE] = [StreetSection.ROAD + 1, StreetSection.WALL - 0.75];

/**
 * Puts more and more in the way, the further down the street. It never closes the
 * road: a way past everything stays free, for a donut that can only steer.
 */
export class TroubleMaker {
  private readonly obstacles: ObstaclePlan[];
  private readonly syrup: SyrupPlan[];
  private readonly way: WayFinder;
  /** Narrow passages, metres from the slingshot. */
  private readonly passages: readonly number[];

  constructor(
    private readonly street: LevelPlan,
    private readonly kit: StreetKit,
    private readonly trouble: Trouble,
    private readonly random: () => number,
  ) {
    this.obstacles = [...street.obstacles];
    this.syrup = [...street.syrup];
    this.way = WayFinder.on(street, trouble.clearance);
    this.passages = street.obstacles.map(({ at }) => at).filter((at) => street.obstacles.filter((other) => Math.abs(other.at - at) < 0.6).length >= FULL_ROW);
  }

  fill(): LevelPlan {
    const { parked, rollers, traffic, syrup, flyers } = this.trouble;
    const { solid, cars = [], flyers: kinds = [] } = this.kit;
    // What needs the most room comes first.
    if (cars.length) this.scatter(traffic, (at) => this.stand(this.car(at, cars)));
    this.scatter(rollers, (at) => this.stand(this.roller(at)));
    if (kinds.length) this.scatter(flyers, (at) => this.stand(this.flyer(at, this.pick(kinds))));
    this.scatter(syrup, (at) => this.pour(at));
    this.scatter(parked, (at) => this.stand(this.parked(at, solid)));
    for (const side of [-1, 1]) this.furnish(side);
    const own = this.street.syrup.length;
    const puddles = this.kit.isHot ? { syrup: this.syrup.slice(0, own), lava: this.syrup.slice(own) } : { syrup: this.syrup };
    return { ...this.street, obstacles: this.obstacles, powerUps: this.fewerBubbles(), ...puddles };
  }

  /** The ones on a bridge always stay. They are the prize for getting there. */
  private fewerBubbles(): LevelPlan["powerUps"] {
    const all = [...this.street.powerUps].sort((a, b) => a.at - b.at);
    let last = -Infinity;
    return all.filter(({ at, isUp, kind }, i) => {
      const isOnlyOne = all.every((other, k) => k === i || other.kind !== kind);
      const isNeeded = isUp || isOnlyOne || at - last > BUBBLES_APART || (all[i + 1]?.at ?? this.street.length) - last > LONGEST_WAIT;
      if (isNeeded) last = at;
      return isNeeded;
    });
  }

  /** Tries places until enough of them have worked. More of them are near the end. */
  private scatter([start, end]: Rise, put: (at: number) => boolean): void {
    const { quiet } = this.trouble;
    const length = this.street.length - quiet - LAST;
    let wanted = Math.round((((start + end) / 2) * length) / 1000);
    for (let left = wanted * TRIES; left > 0 && wanted > 0; left--) {
      const share = this.random();
      if (this.random() * Math.max(start, end) > start + (end - start) * share) continue;
      if (put(quiet + share * length)) wanted--;
    }
  }

  /** Puts things on one pavement, closer and closer. */
  private furnish(side: number): void {
    const [start, end] = this.trouble.pavement;
    const { length } = this.street;
    for (let at = this.between(48, 74); at < length - LAST; ) {
      const isFree = (this.street.tunnels ?? []).every(({ from, to }) => at < from - 1 || at > to + 1);
      const plan: ObstaclePlan = { kind: this.pick(this.kit.pavement), at, x: side * this.between(KERB_SIDE, HOUSE_SIDE), yaw: this.between(0, 1.5) };
      // A broad one leans over the kerb, and the only way may lead along there.
      if (isFree && this.way.add(plan)) this.obstacles.push(plan);
      at += (start + ((end - start) * at) / length) * this.between(0.7, 1.3);
    }
  }

  private between(low: number, high: number): number {
    return low + (high - low) * this.random();
  }

  private pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]!;
  }

  private parked(at: number, kinds: readonly ObstacleKind[]): ObstaclePlan {
    const isAcross = this.random() < 0.18;
    return { kind: this.pick(kinds), at, x: this.between(-FURTHEST_OUT, FURTHEST_OUT), yaw: isAcross ? this.between(0.9, 1.5) : this.between(-0.5, 0.5) };
  }

  private roller(at: number): ObstaclePlan {
    const sweep = this.between(1.3, 2.7);
    const free = StreetSection.ROAD - sweep - 0.6;
    return { kind: "roller", at, x: this.between(-free, free), sweep, sweepSpeed: this.between(2.2, 4.4), phase: this.random() };
  }

  private car(at: number, kinds: readonly ObstacleKind[]): ObstaclePlan {
    const side = this.random() < 0.5 ? -1 : 1;
    return { kind: this.pick(kinds), at, x: side * this.between(1.8, 4.6), drive: -this.between(6, 10), way: 34 };
  }

  /** Each kind moves in its own way. All of them leave a gap beside them, below them, or after them. */
  private flyer(at: number, kind: FlyerKind): ObstaclePlan {
    const phase = this.random();
    const x = this.between(-3.2, 3.2);
    const sweeping = (sweep: number, sweepSpeed: number) => ({ kind, at, x: Math.sign(x) * Math.min(Math.abs(x), StreetSection.ROAD - sweep - 1), sweep, sweepSpeed, phase });
    switch (kind) {
      case "ufo":
        return { ...sweeping(this.between(1.2, 2.2), this.between(1.8, 3)), hover: 2.6 };
      case "storm":
        return { ...sweeping(this.between(0.6, 1.4), 1.4), hover: 2.8 };
      case "bee":
        return { ...sweeping(this.between(1.2, 2), this.between(3, 4.5)), hover: 1.6, lift: 0.1 };
      case "ghost":
        return { ...sweeping(this.between(1.8, 2.8), this.between(1.6, 2.6)), lift: 0.12 };
      case "tumbleweed":
        return { ...sweeping(this.between(2, 3.2), this.between(3.6, 5.2)), hover: 0.9 };
      case "pendulum":
        return { kind, at, x: x * 0.4, rope: 6.4, sweep: this.between(2.4, 3.3), phase, lift: 0.12 };
      case "gull":
        return { kind, at, x, drive: -this.between(7, 11), way: 40, lift: 0.45 };
      case "snowball":
        return { kind, at, x, drive: this.between(5, 8), way: 60 };
    }
  }

  private stand(plan: ObstaclePlan): boolean {
    const mine = Obstacle.territory(plan);
    const touches = this.obstacles.some((other) => {
      const theirs = Obstacle.territory(other);
      return mine.from < theirs.to + APART && mine.to > theirs.from - APART && mine.left < theirs.right + APART && mine.right > theirs.left - APART;
    });
    const { bridges } = this.street;
    const isTooHigh = (!fitsUnderBridge(plan.kind) || plan.hover || plan.rope) && bridges.some(({ at, length }) => mine.to > at && mine.from < at + length);
    const isInTunnel = (plan.rope || plan.hover) && (this.street.tunnels ?? []).some(({ from, to }) => mine.to > from - 2 && mine.from < to + 2);
    if (touches || isTooHigh || isInTunnel || !this.isFree(mine.from, mine.to, mine.left, mine.right, Boolean(plan.drive)) || !this.way.add(plan)) return false;
    this.obstacles.push(plan);
    return true;
  }

  private pour(at: number): boolean {
    const halfWidth = this.between(1, 1.7);
    const to = at + this.between(7, 11);
    const x = this.between(-FURTHEST_OUT + 0.6, FURTHEST_OUT - 0.6);
    const isNew = this.syrup.every((other) => at > other.to + 14 || to < other.from - 14);
    if (!isNew || !this.isFree(at, to, x - halfWidth, x + halfWidth)) return false;
    this.syrup.push({ from: at, to, x, halfWidth });
    return true;
  }

  /**
   * Nothing the donut wants to roll over is here, and none of the special roads.
   * @param isPassing it does not stay, so it may cross a stripe of icing
   */
  private isFree(from: number, to: number, left: number, right: number, isPassing = false): boolean {
    const { lanes, ramps, pads, powerUps, bridges, gates, walls } = this.street;
    /** Does it stand on a strip of road? `before` and `after` are free metres at the ends of the strip. */
    const isOn = (start: number, end: number, x: number, half: number, before: number, after: number) =>
      to > start - before && from < end + after && right > x - half && left < x + half;
    return !(
      this.passages.some((at) => to > at - 8 && from < at + 6) ||
      (!isPassing && lanes.some((lane) => isOn(lane.from, lane.to, lane.x, lane.halfWidth + 0.45, 3, 3))) ||
      ramps.some((ramp) => isOn(ramp.at, ramp.at + ramp.length, ramp.x, ramp.width / 2 + 0.5, 12, 14)) ||
      pads.some((pad) => isOn(pad.at, pad.at + SugarPad.LENGTH, pad.x, SugarPad.HALF_WIDTH + 0.4, 9, 8)) ||
      powerUps.some((bubble) => isOn(bubble.at, bubble.at, bubble.x, 1.4, 7, 7)) ||
      bridges.some(({ at, length, x, toX = x, halfWidth, gaps }) => {
        const half = halfWidth + Bridge.MOUTH + 0.5;
        // The way up, the place where the donut lands, and what you see through a hole.
        const isUnderHole = gaps.some((gap) => isOn(gap.at, gap.at + gap.length, (x + toX) / 2, half + Math.abs(toX - x) / 2, 3, 6));
        return isUnderHole || isOn(at, at + Bridge.RISE, x, half, 22, 0) || isOn(at + length, at + length, toX, half, 0, 30);
      }) ||
      gates.some(({ at }) => to > at - 24 && from < at + LuckyGate.LENGTH + 8) ||
      walls.some((wall) => to > wall.from - 20 && from < wall.to + 4)
    );
  }
}
