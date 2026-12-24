export interface ScoreEntry {
  score: number;
  /** Metres. */
  distance: number;
  /** Day of the run, such as "2026-12-24". */
  day: string;
}

/** Best runs on one street. */
export interface StreetRecord {
  furthest: number;
  top: ScoreEntry[];
}

export type StreetRecords = Record<string, StreetRecord>;

const KEPT = 5;

/** The player's own best runs, street by street. */
export class ScoreBook {
  private readonly records = new Map<string, StreetRecord>();

  constructor(saved: StreetRecords = {}) {
    for (const [street, { furthest, top }] of Object.entries(saved)) this.records.set(street, { furthest, top: [...top] });
  }

  best(street: string): number {
    return this.top(street)[0]?.score ?? 0;
  }

  furthest(street: string): number {
    return this.records.get(street)?.furthest ?? 0;
  }

  /** Best first. */
  top(street: string): readonly ScoreEntry[] {
    return this.records.get(street)?.top ?? [];
  }

  /** Writes a run down. Returns its place, 1 to 5, or null when it was not good enough. */
  add(street: string, entry: ScoreEntry): number | null {
    const record = this.records.get(street) ?? { furthest: 0, top: [] };
    this.records.set(street, record);
    record.furthest = Math.max(record.furthest, entry.distance);
    record.top.push(entry);
    record.top.sort((a, b) => b.score - a.score);
    record.top.length = Math.min(record.top.length, KEPT);
    const place = record.top.indexOf(entry);
    return place < 0 ? null : place + 1;
  }

  /** The Daily Street starts empty every day. */
  keepOnly(street: string, day: string): void {
    const record = this.records.get(street);
    if (record && record.top.some((entry) => entry.day !== day)) this.records.delete(street);
  }

  toJSON(): StreetRecords {
    return Object.fromEntries(this.records);
  }
}
