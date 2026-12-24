import type { Run } from "../Run";
import { RunTape, type TapeMark } from "./RunTape";

/** Longer than any run. Nobody needs a tape of a donut that lies around. */
const MOST_MARKS = 600;

/** Writes a run down while it happens. */
export class TapeRecorder {
  private readonly marks: TapeMark[] = [];

  constructor(private readonly run: Run) {}

  /** Call it after every step. */
  watch(): void {
    const { phase, seconds } = this.run;
    const isDue = seconds >= this.marks.length * RunTape.EVERY && this.marks.length < MOST_MARKS;
    if (phase === "rolling" && isDue) this.marks.push(this.look());
  }

  /** The tape so far, up to this moment. */
  get tape(): RunTape {
    return new RunTape([...this.marks, this.look()]);
  }

  private look(): TapeMark {
    const { donut, level } = this.run;
    const { x, y, z } = donut.position;
    const lift = y - donut.shape.outerRadius - level.placeAt(x, -z).y;
    // A donut that lies on its side is not under the road. Behind the door it falls into the coffee.
    return { s: -z, x, lift: -z > level.plan.length ? lift : Math.max(0, lift) };
  }
}
