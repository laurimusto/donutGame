/** One moment of a run. */
export interface TapeMark {
  /** Metres from the slingshot. */
  s: number;
  /** Metres from the middle of the road. */
  x: number;
  /** Metres between the street and the lowest point of the donut. */
  lift: number;
}

const CM = 100;

/** The way a donut took, written down four times a second. Small enough to keep one for every street. */
export class RunTape {
  /** Seconds between two marks, as seen on the screen. */
  static readonly EVERY = 0.25;

  constructor(private readonly marks: readonly TapeMark[]) {}

  /** Broken or empty data gives null. */
  static read(value: unknown): RunTape | null {
    if (!Array.isArray(value) || value.length < 6 || value.length % 3 !== 0 || !value.every(Number.isFinite)) return null;
    const marks: TapeMark[] = [];
    let s = 0;
    for (let i = 0; i < value.length; i += 3) {
      s += value[i] / CM;
      marks.push({ s, x: value[i + 1] / CM, lift: value[i + 2] / CM });
    }
    return new RunTape(marks);
  }

  get seconds(): number {
    return (this.marks.length - 1) * RunTape.EVERY;
  }

  /** Where the run ended, metres from the slingshot. */
  get distance(): number {
    return this.marks[this.marks.length - 1]!.s;
  }

  /** Where the donut was at this time, on a smooth line through the marks. */
  readAt(seconds: number, out: TapeMark): TapeMark {
    const last = this.marks.length - 1;
    const at = Math.min(last, Math.max(0, seconds / RunTape.EVERY));
    const i = Math.min(last - 1, Math.floor(at));
    const t = at - i;
    const [a, b, c, d] = [Math.max(0, i - 1), i, i + 1, Math.min(last, i + 2)].map((k) => this.marks[k]!) as [TapeMark, TapeMark, TapeMark, TapeMark];
    out.s = RunTape.curve(a.s, b.s, c.s, d.s, t);
    out.x = RunTape.curve(a.x, b.x, c.x, d.x, t);
    out.lift = RunTape.curve(a.lift, b.lift, c.lift, d.lift, t);
    return out;
  }

  /** Whole centimetres, three numbers for each mark. The first one is the way since the mark before. */
  toJSON(): number[] {
    let before = 0;
    return this.marks.flatMap(({ s, x, lift }) => {
      const here = Math.round(s * CM);
      const step = here - before;
      before = here;
      return [step, Math.round(x * CM), Math.round(lift * CM)];
    });
  }

  /** Catmull-Rom: goes through `b` and `c`. */
  private static curve(a: number, b: number, c: number, d: number, t: number): number {
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  }
}
