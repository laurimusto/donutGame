import { MathUtils, Vector3 } from "three";
import { LongWall, SideWall } from "./LongWall";

/** A hole in the floor of a bridge. */
export interface BridgeGap {
  /** Metres from the slingshot. */
  at: number;
  length: number;
}

export interface BridgePlan {
  /** Where the way up begins, metres from the slingshot. */
  at: number;
  /** From there to the open end, m. */
  length: number;
  x: number;
  /** Where the floor ends, when it swings over to another part of the road. */
  toX?: number;
  halfWidth: number;
  /** Nobody falls off a bridge with rails. */
  hasRails: boolean;
  gaps: readonly BridgeGap[];
}

/**
 * An upper floor over the street: a way up, a floor on stilts, and an open end.
 * The street goes on under it.
 */
export class Bridge {
  /** From the street to the floor, m. */
  static readonly HEIGHT = 2.9;
  /** Length of the way up, m. */
  static readonly RISE = 26;
  static readonly THICKNESS = 0.32;
  /** The way up is this much broader at its foot, on each side. Metres. */
  static readonly MOUTH = 0.55;
  /** A donut that arrives this much too low still gets onto the floor, m. */
  static readonly STEP = 0.2;
  /** Behind a hole the floor begins this much lower, m. A donut that dropped a bit rolls up instead of hitting an edge. */
  private static readonly DIP = 0.08;
  /** And this many metres later it is at its full height again. */
  private static readonly DIP_LENGTH = 4.5;
  /** The floor does not swing on its last metres, so you see where you land. */
  private static readonly STRAIGHT_END = 8;

  readonly from: number;
  readonly to: number;
  /** Where the full height begins, metres from the slingshot. */
  readonly top: number;
  readonly walls: readonly LongWall[];

  /** @param streetAt height of the street, for a distance from the slingshot */
  constructor(
    readonly plan: BridgePlan,
    private readonly streetAt: (s: number) => number,
  ) {
    this.from = plan.at;
    this.to = plan.at + plan.length;
    this.top = plan.at + Bridge.RISE;
    this.walls = [new Flank(this), new Ceiling(this), ...(plan.hasRails ? [new Railing(this)] : [])];
  }

  covers(s: number): boolean {
    return s >= this.from && s <= this.to;
  }

  /** How many points the way over it is worth. Who can fall off gets more. */
  get worth(): number {
    return this.plan.hasRails ? 1 : 3;
  }

  /** Coins for the way over it. */
  get reward(): number {
    return this.plan.hasRails ? 10 : 40;
  }

  /** Is there a floor to roll on, and not a hole? */
  carries(x: number, s: number): boolean {
    return this.isOverFloor(x, s) && !this.isOverHole(x, s);
  }

  isOverHole(x: number, s: number): boolean {
    return this.isOverFloor(x, s) && this.holeAt(s) !== null;
  }

  /** The hole at this distance from the slingshot. Null where there is floor. */
  holeAt(s: number): BridgeGap | null {
    return this.plan.gaps.find(({ at, length }) => s > at && s < at + length) ?? null;
  }

  /** Is this spot between the two edges? The floor may have a hole here. */
  private isOverFloor(x: number, s: number): boolean {
    return this.covers(s) && Math.abs(x - this.middleAt(s)) < this.halfWidthAt(s);
  }

  /** Is a donut with its lowest point at this height upstairs, or over a hole in the floor? */
  isUpstairs(x: number, s: number, feet: number): boolean {
    return this.isOverFloor(x, s) && this.isHighEnough(s, feet);
  }

  /** Does a donut with its lowest point at this height get onto the floor, or is it too low already? */
  isHighEnough(s: number, feet: number): boolean {
    return feet > this.streetAt(s) + this.liftAt(s) - Bridge.STEP;
  }

  /** Height above the street, m, without the dips behind the holes. */
  liftAt(s: number): number {
    return Bridge.HEIGHT * MathUtils.smoothstep(s, this.from, this.top);
  }

  /** What the way up, and the way out of a dip, add to the slope of the street. */
  slopeAt(s: number): number {
    const t = MathUtils.clamp((s - this.from) / Bridge.RISE, 0, 1);
    return (Bridge.HEIGHT * 6 * t * (1 - t)) / Bridge.RISE + (this.dipAt(s) > 0 ? Bridge.DIP / Bridge.DIP_LENGTH : 0);
  }

  floorAt(s: number): number {
    return this.streetAt(s) + this.liftAt(s) - this.dipAt(s);
  }

  /** How much lower the floor is, right behind a hole. */
  private dipAt(s: number): number {
    const hole = this.plan.gaps.find(({ at, length }) => s >= at + length && s < at + length + Bridge.DIP_LENGTH);
    return hole ? Bridge.DIP * (1 - (s - hole.at - hole.length) / Bridge.DIP_LENGTH) : 0;
  }

  /** Where the middle of the floor is, metres from the middle of the road. */
  middleAt(s: number): number {
    const { x, toX = x } = this.plan;
    return x + (toX - x) * MathUtils.smoothstep(s, this.top, this.to - Bridge.STRAIGHT_END);
  }

  /** Change of the middle line per metre down the street. */
  bendAt(s: number): number {
    const { x, toX = x } = this.plan;
    const length = this.to - Bridge.STRAIGHT_END - this.top;
    const t = MathUtils.clamp((s - this.top) / length, 0, 1);
    return ((toX - x) * 6 * t * (1 - t)) / length;
  }

  halfWidthAt(s: number): number {
    return this.plan.halfWidth + Bridge.MOUTH * (1 - MathUtils.smoothstep(s, this.from, this.top));
  }

  flareAt(s: number): number {
    const t = MathUtils.clamp((s - this.from) / Bridge.RISE, 0, 1);
    return (-Bridge.MOUTH * 6 * t * (1 - t)) / Bridge.RISE;
  }
}

/** The solid sides of the way up. They only stop a donut that rolls on the street. */
class Flank extends SideWall {
  protected readonly facing = 1;

  constructor(private readonly bridge: Bridge) {
    super(bridge.from, bridge.top);
  }

  protected blocks({ x }: Vector3, s: number, feet: number, margin: number): boolean {
    const { bridge } = this;
    return Math.abs(x - bridge.middleAt(s)) < bridge.halfWidthAt(s) + margin && !bridge.isHighEnough(s, feet);
  }

  protected middleAt(s: number): number {
    return this.bridge.middleAt(s);
  }

  protected bendAt(s: number): number {
    return this.bridge.bendAt(s);
  }

  protected halfWidthAt(s: number): number {
    return this.bridge.halfWidthAt(s);
  }

  protected flareAt(s: number): number {
    return this.bridge.flareAt(s);
  }
}

/** Keeps the donut on a safe bridge, unless it jumps over. */
class Railing extends SideWall {
  static readonly HEIGHT = 0.9; // m
  protected readonly facing = -1;

  constructor(private readonly bridge: Bridge) {
    super(bridge.from + Bridge.RISE * 0.35, bridge.to);
  }

  protected blocks({ x }: Vector3, s: number, feet: number): boolean {
    const { bridge } = this;
    return bridge.isUpstairs(x, s, feet) && feet < bridge.floorAt(s) + Railing.HEIGHT;
  }

  protected middleAt(s: number): number {
    return this.bridge.middleAt(s);
  }

  protected bendAt(s: number): number {
    return this.bridge.bendAt(s);
  }

  protected halfWidthAt(s: number): number {
    return this.bridge.halfWidthAt(s);
  }

  protected flareAt(s: number): number {
    return this.bridge.flareAt(s);
  }
}

/** The floor of the bridge, for a donut that jumps right under it. */
class Ceiling extends LongWall {
  constructor(private readonly bridge: Bridge) {
    super(bridge.top, bridge.to);
  }

  protected blocks({ x }: Vector3, s: number, feet: number, margin: number): boolean {
    const { bridge } = this;
    const doesFit = margin * 2 < Bridge.HEIGHT - Bridge.THICKNESS; // or a giant of a giant would get stuck
    return doesFit && bridge.carries(x, s) && !bridge.isHighEnough(s, feet);
  }

  protected towards(_point: Vector3, out: Vector3): Vector3 {
    return out.set(0, 1, 0);
  }

  override distanceTo({ x, y, z }: Vector3, normal: Vector3): number {
    const s = -z;
    if (!this.covers(s) || !this.bridge.carries(x, s)) return Infinity;
    normal.set(0, -1, 0);
    return this.bridge.floorAt(s) - Bridge.THICKNESS - y;
  }
}
