/** The fastest way to the coffee on one street. */
export interface TimeRecord {
  /** Seconds to the cup. */
  seconds: number;
  /** Seconds to a quarter, half and three quarters of the street. */
  splits: number[];
  /** Which layout of the streets this was. */
  edition?: number;
}

export type TimeRecords = Record<string, TimeRecord>;

/** Best times, street by street. Only a run that ends in the coffee counts. */
export class TimeBook {
  /** One more whenever streets change so much that old times mean nothing. */
  static readonly EDITION = 2;
  /** Where the clock is read on the way, as shares of the street. */
  static readonly GATES = [0.25, 0.5, 0.75] as const;
  private readonly records: Map<string, TimeRecord>;

  constructor(saved: TimeRecords = {}) {
    this.records = new Map(Object.entries(saved).filter(([, { edition }]) => edition === TimeBook.EDITION));
  }

  of(street: string): TimeRecord | null {
    return this.records.get(street) ?? null;
  }

  /** Writes a time down when it is the best. Returns by how much, 0 for the first one, and null when it is not. */
  add(street: string, record: TimeRecord): number | null {
    const before = this.of(street);
    if (before && before.seconds <= record.seconds) return null;
    this.records.set(street, { seconds: record.seconds, splits: [...record.splits], edition: TimeBook.EDITION });
    return before ? before.seconds - record.seconds : 0;
  }

  forget(street: string): void {
    this.records.delete(street);
  }

  toJSON(): TimeRecords {
    return Object.fromEntries(this.records);
  }
}
