import { MathUtils } from "three";
import type { Run } from "./Run";

/** Looks this far ahead, seconds on the road. */
const SIGHT = 1.5;
/** Room that the donut wants next to a wall or a car, m. */
const ROOM = 0.75;
/** So much room is missing when the push is at its strongest, m. */
const CLOSE = 0.5;

/** Something that stands on the road, in metres from the start and from the middle. */
interface Block {
  readonly from: number;
  readonly to: number;
  readonly x: number;
  readonly half: number;
}

/**
 * Pulls softly at the wheel of a new player when something solid is right ahead.
 * The player can always steer against it.
 */
export class Guide {
  /** @param strength 0 = does nothing, 1 = pulls as hard as it may */
  constructor(private readonly strength: number) {}

  /** What it adds to the steering, -1..1. */
  nudge(run: Run): number {
    if (this.strength === 0 || run.phase !== "rolling") return 0;
    const { x } = run.donut.position;
    const block = this.nextBlock(run, x);
    if (!block) return 0;
    // The shorter way around, and never off the road.
    const side = block.x === 0 ? Math.sign(x) || 1 : x === block.x ? -Math.sign(block.x) : Math.sign(x - block.x);
    const missing = block.half + ROOM - Math.abs(x - block.x);
    return side * this.strength * MathUtils.clamp(missing / CLOSE, 0, 1);
  }

  private nextBlock(run: Run, x: number): Block | null {
    const s = run.here;
    const end = s + Math.max(8, run.donut.speed * SIGHT);
    let next: Block | null = null;
    for (const block of Guide.blocksOf(run)) {
      const isAhead = block.to > s && block.from < end;
      if (isAhead && Math.abs(x - block.x) < block.half + ROOM && (!next || block.from < next.from)) next = block;
    }
    return next;
  }

  private static *blocksOf({ level, donut }: Run): Generator<Block> {
    // Up on a bridge the cars are far below.
    if (level.bridges.some((bridge) => bridge.covers(-donut.position.z))) return;
    for (const { at, x, halfSpan, halfDepth, collider } of level.obstacles) {
      if (collider.enabled) yield { from: at - halfDepth, to: at + halfDepth, x, half: halfSpan };
    }
  }
}
