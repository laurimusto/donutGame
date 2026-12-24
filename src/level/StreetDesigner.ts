import type { HillPoint } from "./HeightProfile";
import type { LevelPlan } from "./LevelPlan";
import type { StreetPiece } from "./pieces/StreetPiece";
import { StreetSketch, type StreetKit } from "./StreetSketch";
import { seededRandom } from "../seededRandom";

/** What a street is called, looks like and is made of. */
export type StreetTitle = Pick<LevelPlan, "id" | "name" | "about" | "theme" | "medals" | "road"> & {
  seed: number;
  kit: StreetKit;
};

/** How steep the next hill is. Grades are metres down per metre forward. */
export interface HillShape {
  steep: number;
  flat: number;
}

/** Way out of a hill: long enough that the donut never flies off the bend. */
const LEAD_IN = 16;
const LEAD_OUT = 20;
const GAP = 6; // m of free road between two pieces
const LAUNCH = 18; // m of free road after the slingshot
const RUN_IN = 46; // m of open road before the cup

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

  constructor(private readonly title: StreetTitle) {
    const random = seededRandom(title.seed);
    this.sketch = new StreetSketch(random, title.kit);
    this.side = random() < 0.5 ? -1 : 1;
    this.fall(LAUNCH, 0.12);
  }

  /** Length so far. */
  get length(): number {
    return this.end;
  }

  /** One steep hill, then a flat part. The pieces decide how long both are. */
  hill(shape: HillShape, steepPiece: StreetPiece, ...flatPieces: StreetPiece[]): this {
    const top = this.end;
    const steepLength = Math.max(20, steepPiece.length - LEAD_IN - LEAD_OUT);
    this.fall(LEAD_IN, shape.steep * 0.62);
    this.fall(steepLength, shape.steep);
    this.fall(LEAD_OUT, shape.steep * 0.55);
    this.lay(steepPiece, top + 2);

    for (const piece of flatPieces) {
      const from = this.end;
      this.fall(piece.length + GAP, shape.flat);
      this.lay(piece, from + GAP / 2);
    }
    return this;
  }

  /** Paves the part that was built last, from `from` to here. */
  pave(from: number, surface: LevelPlan["road"]): this {
    this.paving.push({ from, to: this.end, surface });
    return this;
  }

  /** Open road, one last strip of icing, and the cup. */
  finish(): LevelPlan {
    const from = this.end;
    this.fall(RUN_IN, 0.05);
    const length = Math.round(this.end);
    this.sketch.lane(from + 6, length - 4, 0, 1);
    this.sketch.coins(from + 8, length - 8, 0);
    this.hills.push([length + 30, this.height - 1]);

    const { seed: _, kit: __, ...title } = this.title;
    const { lanes, ramps, pads, props, obstacles, coinRows } = this.sketch;
    return { ...title, length, hills: this.hills, paving: this.paving, lanes, ramps, pads, props, obstacles, coins: coinRows };
  }

  private fall(length: number, grade: number): void {
    this.end += length;
    this.height -= length * grade;
    this.hills.push([this.end, this.height]);
  }

  private lay(piece: StreetPiece, from: number): void {
    piece.lay(this.sketch, from, this.side);
    this.side = -this.side;
  }
}
