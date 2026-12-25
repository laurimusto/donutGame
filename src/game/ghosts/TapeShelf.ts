import { RunTape } from "./RunTape";

export interface TapeSave {
  /** Day of the run, such as "2026-12-24". */
  day: string;
  /** Which version of the streets it was recorded on. */
  edition: number;
  marks: number[];
}

/** Goes up whenever the streets are rebuilt. A ghost of the old street would roll through walls. */
const EDITION = 2;

/** The player's best run on every street, to race against. */
export class TapeShelf {
  private readonly tapes = new Map<string, { day: string; tape: RunTape }>();

  constructor(saved: Record<string, TapeSave> = {}) {
    for (const [street, { day, edition, marks }] of Object.entries(saved)) {
      const tape = edition === EDITION ? RunTape.read(marks) : null;
      if (tape) this.tapes.set(street, { day, tape });
    }
  }

  of(street: string): RunTape | null {
    return this.tapes.get(street)?.tape ?? null;
  }

  keep(street: string, tape: RunTape, day: string): void {
    this.tapes.set(street, { day, tape });
  }

  /** The Daily Street is another street tomorrow. */
  keepOnly(street: string, day: string): void {
    if (this.tapes.get(street)?.day !== day) this.tapes.delete(street);
  }

  toJSON(): Record<string, TapeSave> {
    return Object.fromEntries([...this.tapes].map(([street, { day, tape }]) => [street, { day, edition: EDITION, marks: tape.toJSON() }]));
  }
}
