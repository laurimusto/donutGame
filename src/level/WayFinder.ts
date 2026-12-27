import { Bridge } from "./Bridge";
import { EclairWall } from "./EclairWall";
import type { LevelPlan } from "./LevelPlan";
import { LuckyGate } from "./LuckyGate";
import { Obstacle, type ObstaclePlan } from "./Obstacle";
import { StreetSection } from "./StreetSection";

const ROW = 2; // m along the street
const COLUMN = 0.3; // m across
/** Columns to the side on one row: 0.3 m on 2 m of road. Even a donut without upgrades can steer that. */
const SLIDE = 1;
/** Every street should leave this much room on each side, m. */
const LEAST = 0.42;
const EDGE = StreetSection.ROAD - 0.3; // m, a donut rolls this close to the curb
const COLUMNS = Math.floor((EDGE * 2) / COLUMN) + 1;

/** Something nobody can roll through: metres from the slingshot, and from the middle of the road. */
interface Block {
  from: number;
  to: number;
  left: number;
  right: number;
}

/**
 * Knows whether a donut can get through a street without jumping, falling or crashing.
 * It looks at the road like at a chessboard, and goes from row to row.
 */
export class WayFinder {
  private readonly blocked: Uint8Array;
  /** Squares that a donut can get to. */
  private readonly open: Uint8Array;
  private readonly rows: number;

  /** @param clearance free road that a donut wants to have on each side, m */
  constructor(
    street: LevelPlan,
    private readonly clearance: number,
  ) {
    this.rows = Math.ceil(street.length / ROW) + 1;
    this.blocked = new Uint8Array(this.rows * COLUMNS);
    this.open = new Uint8Array(this.rows * COLUMNS);
    for (const block of WayFinder.blocksOf(street)) this.paint(block);
    this.open.fill(1, 0, COLUMNS);
    for (let row = 1; row < this.rows; row++) this.open.set(this.reachedFrom(row), row * COLUMNS);
  }

  /** For a street that is full already: with as much of the wished clearance as there is. */
  static on(street: LevelPlan, wished: number): WayFinder {
    const finder = new WayFinder(street, wished);
    if (finder.isOpen || wished < 0.4) return finder;
    return WayFinder.on(street, wished > LEAST ? Math.max(LEAST, wished - 0.1) : wished - 0.1);
  }

  /** Is there a way from the slingshot to the cup? */
  get isOpen(): boolean {
    return this.open.includes(1, (this.rows - 1) * COLUMNS);
  }

  /** Puts one more thing on the road, if there is still a way past it. Returns whether it could. */
  add(plan: ObstaclePlan): boolean {
    const block = Obstacle.territory(plan);
    const [first, last] = [this.rowAt(block.from), this.rowAt(block.to) + 1];
    const oldRoad = this.blocked.slice(first * COLUMNS, (last + 1) * COLUMNS);
    this.paint(block);

    const changed: Uint8Array[] = [];
    const start = Math.max(1, first);
    for (let row = start; row < this.rows; row++) {
      const before = this.open.slice(row * COLUMNS, (row + 1) * COLUMNS);
      const now = this.reachedFrom(row);
      if (row > last && now.every((square, c) => square === before[c])) return true; // from here on nothing changes
      changed.push(before);
      this.open.set(now, row * COLUMNS);
      if (now.includes(1)) continue;
      changed.forEach((old, i) => this.open.set(old, (start + i) * COLUMNS));
      this.blocked.set(oldRoad, first * COLUMNS);
      return false;
    }
    return true;
  }

  private rowAt(s: number): number {
    return Math.min(this.rows - 1, Math.max(0, Math.floor(s / ROW)));
  }

  private paint({ from, to, left, right }: Block): void {
    const first = Math.max(0, Math.ceil((left - this.clearance + EDGE) / COLUMN));
    const last = Math.min(COLUMNS - 1, Math.floor((right + this.clearance + EDGE) / COLUMN));
    if (first > last) return;
    for (let row = this.rowAt(from); row <= this.rowAt(to) + 1 && row < this.rows; row++) this.blocked.fill(1, row * COLUMNS + first, row * COLUMNS + last + 1);
  }

  /** The free squares of a row that a donut gets to from the row before. */
  private reachedFrom(row: number): Uint8Array {
    const reached = new Uint8Array(COLUMNS);
    const [here, before] = [row * COLUMNS, (row - 1) * COLUMNS];
    for (let c = 0; c < COLUMNS; c++) {
      if (this.blocked[here + c]) continue;
      for (let k = Math.max(0, c - SLIDE); k <= Math.min(COLUMNS - 1, c + SLIDE); k++) if (this.open[before + k]) reached[c] = 1;
    }
    return reached;
  }

  private static blocksOf({ obstacles, bridges, gates, walls }: LevelPlan): Block[] {
    const { HALF_WIDTH } = EclairWall;
    const wall = (from: number, to: number, x: number): Block => ({ from, to, left: x - HALF_WIDTH, right: x + HALF_WIDTH });
    return [
      ...obstacles.map((plan) => Obstacle.territory(plan)),
      ...walls.map(({ from, to, x }) => wall(from, to, x)),
      ...gates.flatMap(({ at }) => [-0.5, 0.5].map((side) => wall(at, at + LuckyGate.LENGTH, side * LuckyGate.SPACING))),
      ...bridges.map(({ at, x, halfWidth }) => ({ from: at, to: at + Bridge.RISE, left: x - halfWidth - Bridge.MOUTH, right: x + halfWidth + Bridge.MOUTH })),
    ];
  }
}
