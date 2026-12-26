import type { Run } from "../src/game/Run";
import { Bridge } from "../src/level/Bridge";
import { EclairWall } from "../src/level/EclairWall";
import type { Level } from "../src/level/Level";
import type { Obstacle } from "../src/level/Obstacle";
import { StreetSection } from "../src/level/StreetSection";
import { SugarPad } from "../src/level/SugarPad";

const EDGE = StreetSection.ROAD - 0.6; // m, how far from the middle the bot dares to go
const LANES = 29; // lines across the road the bot can choose from
const WIDTH = (EDGE * 2) / (LANES - 1);
const ROW = 3; // m between two choices along the road
const THINK_EVERY = 1 / 20; // s
const NEVER = -40;
const PLAY_SPEED = 1.35; // physics seconds in a second on the screen

const lineAt = (i: number) => -EDGE + i * WIDTH;
const rowsOf = (from: number, to: number, rate: (x: number, s: number) => number): Float32Array[] => {
  const rows: Float32Array[] = [];
  for (let s = from; s <= to; s += ROW) rows.push(Float32Array.from({ length: LANES }, (_, i) => rate(lineAt(i), s)));
  return rows;
};

/** How much the bot likes every spot of a street, and of the bridges over it. Made once for each street. */
class Wishes {
  private readonly street: readonly Float32Array[];
  private readonly floors = new Map<Bridge, readonly Float32Array[]>();

  constructor(
    private readonly level: Level,
    private readonly smashesThings: boolean,
  ) {
    this.street = rowsOf(0, level.plan.length + 60, (x, s) => this.onStreet(x, s));
    for (const bridge of level.bridges) this.floors.set(bridge, rowsOf(0, level.plan.length + 60, (x, s) => this.onFloor(bridge, x, s)));
  }

  /** @param bridge the one the bot is on, or wants to take */
  at(row: number, bridge: Bridge | null): Float32Array {
    const i = Math.max(0, Math.min(row, this.street.length - 1));
    return bridge?.covers(i * ROW) ? this.floors.get(bridge)![i]! : this.street[i]!;
  }

  private onFloor(bridge: Bridge, x: number, s: number): number {
    if (!bridge.covers(s)) return 0;
    const off = Math.abs(x - bridge.middleAt(s));
    if (off > bridge.halfWidthAt(s) - 0.2) return NEVER;
    return 0.7 - off * 0.35 + this.treats(x, s, true);
  }

  private onStreet(x: number, s: number): number {
    const { plan, obstacles, walls, bridges, syrup, lava } = this.level;
    const near = (at: number, length: number) => s > at - ROW && s < at + length + ROW;
    let wish = -0.02 * x * x + this.treats(x, s, false);
    for (const lane of plan.lanes) if (s > lane.from && s < lane.to && Math.abs(x - lane.x) < 0.55) wish += 0.5;
    for (const ramp of plan.ramps) if (near(ramp.at, ramp.length) && Math.abs(x - ramp.x) < 0.8) wish += 1.2;
    for (const pad of plan.pads) if (near(pad.at, SugarPad.LENGTH) && Math.abs(x - pad.x) < 0.8) wish += 2;
    for (const { plan: puddle } of syrup) if (plan.syrup.includes(puddle) && near(puddle.from, puddle.to - puddle.from) && Math.abs(x - puddle.x) < puddle.halfWidth + 0.2) wish -= 1.2;
    for (const { plan: puddle } of lava) if (near(puddle.from, puddle.to - puddle.from) && Math.abs(x - puddle.x) < puddle.halfWidth + 0.4) wish -= 6;
    for (const wall of walls) if (s > wall.from - ROW && s < wall.to + 1 && Math.abs(x - wall.plan.x) < EclairWall.HALF_WIDTH + 0.45) wish += NEVER;
    for (const bridge of bridges) {
      const isWayUp = s > bridge.from - ROW && s < bridge.top + 1;
      if (isWayUp && Math.abs(x - bridge.middleAt(s)) < bridge.halfWidthAt(s) + 0.45) wish += NEVER;
    }
    for (const { plan: solid, halfSpan, halfDepth, motion } of obstacles) {
      if (Math.abs(s - solid.at) < halfDepth + 2.5 && !motion && Math.abs(x - solid.x) < halfSpan + 0.55) wish += NEVER;
    }
    return wish;
  }

  /** Coins, power-ups and things to knock over, on one of the two floors. */
  private treats(x: number, s: number, isUp: boolean): number {
    const { plan } = this.level;
    let wish = 0;
    for (const row of plan.coins) {
      const t = (s - row.from) / (row.to - row.from);
      if (Boolean(row.isUp) === isUp && t >= 0 && t <= 1 && Math.abs(x - (row.fromX + (row.toX - row.fromX) * t)) < 0.6) wish += 0.35;
    }
    for (const bubble of plan.powerUps) if (Boolean(bubble.isUp) === isUp && Math.abs(s - bubble.at) < ROW * 0.7 && Math.abs(x - bubble.x) < 0.9) wish += 2.5;
    for (const prop of plan.props) {
      if (Boolean(prop.isUp) === isUp && Math.abs(s - prop.at) < ROW * 0.7 && Math.abs(x - prop.x) < 0.8) wish += this.smashesThings ? 0.8 : -1.5;
    }
    return wish;
  }
}

/**
 * Plays like a person who looks ahead: it picks the best line for the next two
 * seconds, then steers to it. Checks streets and prices, and plays in the clips.
 */
export class Bot {
  private readonly wishes: Wishes;
  private readonly movers: readonly Obstacle[];
  /** Bridges it has made up its mind about. */
  private readonly decided = new Map<Bridge, boolean>();
  private wobble = 0;
  private nextWobble = 0;
  private sinceThought = Infinity;
  private goal = 0;
  private time = 0;

  constructor(
    private readonly run: Run,
    /** 0 = wanders around, 1 = steers well. */
    private readonly skill = 1,
    private readonly random: () => number = Math.random,
    /** How often it takes a bridge, 0..1. */
    private readonly courage = 0.6,
  ) {
    this.wishes = new Wishes(run.level, run.donut.mass > 100);
    this.movers = run.level.obstacles.filter(({ motion }) => motion !== null);
  }

  play(pull = 1, maxSeconds = 300): Run {
    const { run } = this;
    run.hold(pull, 0);
    run.release();
    const dt = 1 / 60;
    for (let t = 0; t < maxSeconds && run.phase !== "over" && !run.reachedCup; t += dt) {
      this.think(dt);
      run.advance(dt);
    }
    return run;
  }

  /** One frame of playing: steer, and maybe hop or fire. */
  think(dt: number): void {
    this.time += dt;
    this.sinceThought += dt;
    if (this.time > this.nextWobble) {
      this.nextWobble = this.time + 1.2;
      this.wobble = (this.random() * 2 - 1) * 4.5 * (1 - this.skill);
    }
    if (this.sinceThought > THINK_EVERY) {
      this.sinceThought = 0;
      this.goal = this.bestLine() + this.wobble * (this.run.bridge ? 0.35 : 1); // people take more care up there
    }
    this.steer();
    this.useFizz();
    this.hopOver();
  }

  private get s(): number {
    return -this.run.donut.position.z;
  }

  private steer(): void {
    const { donut, steering } = this.run;
    const reach = 0.55; // s until the donut should be on the line
    const wanted = (2 * (this.goal - donut.position.x - donut.velocity.x * reach)) / reach ** 2;
    steering.steer = wanted / this.sidePull;
  }

  /** Sideways acceleration this donut can really get, m/s². */
  private get sidePull(): number {
    const { spec, world } = this.run;
    const { gripFactor } = world.footing.surface;
    const held = gripFactor + (1 - gripFactor) * spec.hold;
    return Math.max(1.5, Math.min(spec.steering, spec.grip * held * 9));
  }

  /** The bridge it is on, or the next one, if it wants to take that. */
  private chosenBridge(speed: number): Bridge | null {
    const { run, s } = this;
    if (run.bridge) return run.bridge;
    const next = run.level.bridges.find((bridge) => s < bridge.from + 6 && s > bridge.from - 75);
    if (!next) return null;
    if (!this.decided.has(next)) this.decided.set(next, this.random() < this.courage);
    return this.decided.get(next) && speed > 9 ? next : null;
  }

  /** Where to be in half a second, for the best line further down the road. */
  private bestLine(): number {
    const { donut } = this.run;
    const speed = Math.max(4, donut.speed);
    const first = Math.ceil((this.s + 1) / ROW);
    const rows = Math.max(6, Math.ceil((speed * 2.2 + 6) / ROW));
    const perRow = ROW / speed; // s
    const mostSide = this.sidePull * 0.55 * perRow; // m/s of side speed gained per row, softened
    const bridge = this.chosenBridge(speed);
    const moving = this.run.bridge ? [] : this.predict(speed, rows);

    // Backwards: the best total from each spot to the end of the view.
    let ahead = new Float32Array(LANES);
    const plans: Uint8Array[] = [];
    for (let r = rows - 1; r >= 0; r--) {
      const wish = this.wishes.at(first + r, bridge);
      const s = (first + r) * ROW;
      const near = moving.filter((one) => Math.abs(one.s - s) < one.halfDepth + 3);
      const now = new Float32Array(LANES);
      const plan = new Uint8Array(LANES);
      for (let i = 0; i < LANES; i++) {
        let best = -Infinity;
        for (let k = 0; k < LANES; k++) {
          const side = Math.abs(lineAt(k) - lineAt(i)) / perRow; // m/s
          const total = ahead[k]! - 0.16 * side * (1 + side / (mostSide * 6 + 1));
          if (total > best) [best, plan[i]] = [total, k];
        }
        now[i] = wish[i]! + best + (near.some((one) => Math.abs(one.x - lineAt(i)) < one.halfSpan + 0.6) ? NEVER : 0);
      }
      ahead = now;
      plans.unshift(plan);
    }

    let line = Math.round((Math.min(EDGE, Math.max(-EDGE, donut.position.x + donut.velocity.x * 0.15)) + EDGE) / WIDTH);
    const until = Math.min(rows, Math.max(1, Math.round((speed * 0.55) / ROW)));
    for (let r = 0; r < until; r++) line = plans[r]![line]!;
    return lineAt(line);
  }

  /** Where everything that moves will be when the donut gets there. */
  private predict(speed: number, rows: number): { s: number; x: number; halfDepth: number; halfSpan: number }[] {
    const { s, time } = this;
    return this.movers
      .filter(({ at, collider }) => collider.enabled && at > s - 4 && at < s + rows * ROW * 1.6)
      .map(({ plan, at, x, halfDepth, halfSpan }) => {
        const { drive = 0, sweep = 0, sweepSpeed = 3, phase = 0 } = plan;
        const seconds = Math.max(0, at - s) / (speed - drive);
        if (drive) return { s: s + speed * seconds, x, halfDepth: halfDepth + 2, halfSpan };
        const then = time * PLAY_SPEED + seconds;
        return { s: at, x: plan.x + sweep * Math.sin(phase * Math.PI * 2 + (then * sweepSpeed) / sweep), halfDepth, halfSpan: halfSpan + 0.35 };
      });
  }

  /** Hops when something solid is right in front, and over a hole in a bridge. */
  private hopOver(): void {
    const { donut, level, bridge } = this.run;
    const { s } = this;
    if (bridge) {
      if (this.run.canClearHole) this.run.jump();
      return;
    }
    for (const { at, x, halfDepth, halfSpan } of level.obstacles) {
      const gap = at - halfDepth - s;
      if (gap > 0 && gap < donut.speed * 0.38 && Math.abs(x - donut.position.x) < halfSpan + 0.3) this.run.jump();
    }
  }

  /** Saves the soda for flat road, where the donut is about to stop. */
  private useFizz(): void {
    const { donut, fizz, level } = this.run;
    if (this.s > 30 && donut.speed < 7 && level.hills.slopeAt(this.s) > -0.07) fizz.fire();
  }
}
