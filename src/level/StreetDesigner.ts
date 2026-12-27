import { GRAVITY } from "../physics/forces/Gravity";
import type { HillPoint } from "./HeightProfile";
import type { LevelPlan } from "./LevelPlan";
import { SugarClimb } from "./pieces/SugarClimb";
import type { StreetPiece } from "./pieces/StreetPiece";
import { StreetSketch, type StreetKit } from "./StreetSketch";
import { seededRandom } from "../seededRandom";

/** What a street is called, looks like and is made of. */
export type StreetTitle = Pick<LevelPlan, "id" | "name" | "about" | "theme" | "medals" | "road" | "gravity" | "air" | "sight" | "wind" | "lift" | "coinWorth" | "spareCrashes" | "isEndless"> & {
  seed: number;
  kit: StreetKit;
  /** Of the first special roads. 0 = easy, 1 = hard. They get harder on the way down. */
  toughness?: number;
};

/** How steep the next hill is. Grades are metres down per metre forward. */
export interface HillShape {
  steep: number;
  flat: number;
  /** Metres the road climbs after the flat part. A slow donut does not get over it. */
  climb: number;
  /** How steep that climb is. */
  climbGrade?: number;
}

/** Bends at both ends of a hill. Only a really fast donut takes off here. */
const LEAD_IN = 24;
const LEAD_OUT = 18;
const GAP = 6; // m of free road between two pieces
const LAUNCH = 18; // m of free road after the slingshot
const RUN_IN = 46; // m of open road before the cup
/** After this many metres, an easy street would be as hard as they get. */
const TOUGHER_AFTER = 4500;
/** A power-up hangs between two pieces, but only this far after the last one. Metres. */
export const BUBBLE_EVERY = 105;

/**
 * Builds a street from hills and pieces, from top to bottom.
 * Same seed, same street, on every phone.
 */
export class StreetDesigner {
  private readonly sketch: StreetSketch;
  private readonly hills: HillPoint[] = [[-40, 1.4], [-14, 0.45], [4, 0]];
  private readonly paving: LevelPlan["paving"][number][] = [];
  private end = 4;
  private height = 0;
  private side: number;
  private last: [HillShape, StreetPiece, ...StreetPiece[]] | null = null;

  constructor(private readonly title: StreetTitle) {
    const random = seededRandom(title.seed);
    this.sketch = new StreetSketch(random, title.kit, title.toughness, Math.sqrt(GRAVITY / (title.gravity ?? GRAVITY)));
    this.side = random() < 0.5 ? -1 : 1;
    this.fall(LAUNCH, 0.12);
  }

  /** How narrow and how wide things are from here on, 0..1. */
  set toughness(toughness: number) {
    this.sketch.toughness = toughness;
  }

  /** Length so far. */
  get length(): number {
    return this.end;
  }

  /** Down a steep hill, along a flat part, and up again. The pieces decide how long it gets. */
  hill(shape: HillShape, steepPiece: StreetPiece, ...flatPieces: StreetPiece[]): this {
    this.last = [shape, steepPiece, ...flatPieces];
    const { steep, flat, climb, climbGrade = 0.13 } = shape;
    const top = this.end;
    const steepLength = Math.max(24, steepPiece.length - LEAD_IN - LEAD_OUT);
    this.fall(LEAD_IN, steep * 0.5);
    this.fall(steepLength, steep);
    this.fall(LEAD_OUT, steep * 0.5);
    this.lay(steepPiece, top + 2);

    for (const piece of flatPieces) {
      const from = this.junction();
      this.fall(piece.length + GAP, flat);
      this.lay(piece, from + GAP / 2);
    }

    const foot = this.junction();
    const up = new SugarClimb(climb / climbGrade);
    this.fall(up.length, -climbGrade);
    this.lay(up, foot);
    this.junction();
    return this;
  }

  /** The last hill once more, with everything in other places. Something to reach for. */
  encore(): this {
    return this.last ? this.hill(...this.last) : this;
  }

  /** Paves the part that was built last, from `from` to here. */
  pave(from: number, surface: LevelPlan["road"]): this {
    this.paving.push({ from, to: this.end, surface });
    return this;
  }

  /**
   * Open road, one last strip of icing, and the cup.
   * @param spare more road at the end, for a tunnel, m
   */
  finish(spare = 0): LevelPlan {
    const from = this.end;
    this.fall(RUN_IN + spare, 0.05);
    const length = Math.round(this.end);
    this.sketch.lane(from + 6, length - 4, 0, 1);
    this.sketch.coins(from + 8, length - 8, 0);
    this.hills.push([length + 30, this.height - 1]);

    const { seed: _, kit: __, toughness: ___, ...title } = this.title;
    const { lanes, syrup, ramps, pads, powerUps, props, obstacles, coinRows, bridges, gates, walls, boards, tunnels } = this.sketch;
    return { ...title, length, hills: this.hills, paving: this.paving, lanes, syrup, ramps, pads, powerUps, props, obstacles, coins: coinRows, bridges, gates, walls, boards, tunnels };
  }

  /** The free road between two pieces. Sometimes a power-up hangs there. */
  private junction(): number {
    const { sketch, end } = this;
    if (end - sketch.lastBubble > BUBBLE_EVERY) sketch.bubble(end + 0.5, (sketch.random() < 0.5 ? -1 : 1) * sketch.between(0.4, 2.4));
    return end;
  }

  private fall(length: number, grade: number): void {
    this.end += length;
    this.height -= length * grade;
    this.hills.push([this.end, this.height]);
  }

  private lay(piece: StreetPiece, from: number): void {
    this.sketch.toughness = Math.min(1, (this.title.toughness ?? 0) + from / TOUGHER_AFTER);
    piece.lay(this.sketch, from, this.side);
    this.side = -this.side;
  }
}
