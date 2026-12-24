import type { Run } from "../src/game/Run";
import type { Level } from "../src/level/Level";
import { SugarPad } from "../src/level/SugarPad";

const EDGE = 4.4; // m, how far from the middle the bot dares to go
const LANES = 23; // lines across the road the bot can choose from
const WIDTH = (EDGE * 2) / (LANES - 1);
const ROW = 3; // m between two choices along the road
const THINK_EVERY = 1 / 20; // s

const lineAt = (i: number) => -EDGE + i * WIDTH;

/** How much the bot likes every spot of a street. Made once for each street. */
class Wishes {
  private readonly rows: Float32Array[] = [];

  constructor(level: Level, smashesThings: boolean) {
    for (let s = 0; s <= level.plan.length + 60; s += ROW) this.rows.push(this.rate(level, s, smashesThings));
  }

  at(row: number): Float32Array {
    return this.rows[Math.max(0, Math.min(row, this.rows.length - 1))]!;
  }

  private rate({ plan, obstacles }: Level, s: number, smashesThings: boolean): Float32Array {
    return Float32Array.from({ length: LANES }, (_, i) => {
      const x = lineAt(i);
      const near = (at: number, length: number) => s > at - ROW && s < at + length + ROW;
      let wish = -0.02 * x * x;
      for (const lane of plan.lanes) if (s > lane.from && s < lane.to && Math.abs(x - lane.x) < 0.55) wish += 0.5;
      for (const ramp of plan.ramps) if (near(ramp.at, ramp.length) && Math.abs(x - ramp.x) < 0.8) wish += 1.2;
      for (const pad of plan.pads) if (near(pad.at, SugarPad.LENGTH) && Math.abs(x - pad.x) < 0.8) wish += 2;
      for (const row of plan.coins) {
        const t = (s - row.from) / (row.to - row.from);
        if (t >= 0 && t <= 1 && Math.abs(x - (row.fromX + (row.toX - row.fromX) * t)) < 0.6) wish += 0.35;
      }
      for (const bubble of plan.powerUps) if (Math.abs(s - bubble.at) < ROW * 0.7 && Math.abs(x - bubble.x) < 0.9) wish += 2.5;
      for (const { plan: solid, halfSpan, halfDepth } of obstacles) {
        if (Math.abs(s - solid.at) < halfDepth + 2.5 && Math.abs(x - solid.x) < halfSpan + 0.55) wish -= 40;
      }
      for (const prop of plan.props) {
        if (Math.abs(s - prop.at) < ROW * 0.7 && Math.abs(x - prop.x) < 0.8) wish += smashesThings ? 0.8 : -1.5;
      }
      return wish;
    });
  }
}

/**
 * Plays like a person who looks ahead: it picks the best line for the next two
 * seconds, then steers to it. Checks streets and prices, and plays in the clips.
 */
export class Bot {
  private readonly wishes: Wishes;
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
  ) {
    this.wishes = new Wishes(run.level, run.donut.mass > 100);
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
      this.goal = this.bestLine() + this.wobble;
    }
    this.steer();
    this.useFizz();
    this.hopOver();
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

  /** Where to be in half a second, for the best line further down the road. */
  private bestLine(): number {
    const { donut } = this.run;
    const speed = Math.max(4, donut.speed);
    const first = Math.ceil((-donut.position.z + 1) / ROW);
    const rows = Math.max(6, Math.ceil((speed * 2.2 + 6) / ROW));
    const perRow = ROW / speed; // s
    const mostSide = this.sidePull * 0.55 * perRow; // m/s of side speed gained per row, softened

    // Backwards: the best total from each spot to the end of the view.
    let ahead = new Float32Array(LANES);
    const plans: Uint8Array[] = [];
    for (let r = rows - 1; r >= 0; r--) {
      const wish = this.wishes.at(first + r);
      const now = new Float32Array(LANES);
      const plan = new Uint8Array(LANES);
      for (let i = 0; i < LANES; i++) {
        let best = -Infinity;
        for (let k = 0; k < LANES; k++) {
          const side = Math.abs(lineAt(k) - lineAt(i)) / perRow; // m/s
          const total = ahead[k]! - 0.16 * side * (1 + side / (mostSide * 6 + 1));
          if (total > best) [best, plan[i]] = [total, k];
        }
        now[i] = wish[i]! + best;
      }
      ahead = now;
      plans.unshift(plan);
    }

    let line = Math.round((Math.min(EDGE, Math.max(-EDGE, donut.position.x + donut.velocity.x * 0.15)) + EDGE) / WIDTH);
    const until = Math.min(rows, Math.max(1, Math.round((speed * 0.55) / ROW)));
    for (let r = 0; r < until; r++) line = plans[r]![line]!;
    return lineAt(line);
  }

  /** Hops when something solid is right in front. */
  private hopOver(): void {
    const { donut, level } = this.run;
    const s = -donut.position.z;
    for (const { plan, halfDepth, halfSpan } of level.obstacles) {
      const gap = plan.at - halfDepth - s;
      if (gap > 0 && gap < donut.speed * 0.38 && Math.abs(plan.x - donut.position.x) < halfSpan + 0.3) this.run.jump();
    }
  }

  /** Saves the soda for flat road, where the donut is about to stop. */
  private useFizz(): void {
    const { donut, fizz, level } = this.run;
    const s = -donut.position.z;
    if (s > 30 && donut.speed < 7 && level.hills.slopeAt(s) > -0.07) fizz.fire();
  }
}
