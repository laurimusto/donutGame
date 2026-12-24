import { STREETS } from "../../level/streets";
import { RunTape } from "./RunTape";

/** Brings the runs of Bagel, Pretzel and Croissant. `npm run ghosts` records them. */
export class RivalTapes {
  private readonly shelf = new Map<string, readonly RunTape[]>();

  /** @param folder address of the folder with one file for each street */
  constructor(private readonly folder: string) {}

  /** Only the streets of the list have them. Without its file, a street is still fun to roll, so nothing here can fail. */
  async load(street: string): Promise<void> {
    if (this.shelf.has(street) || !STREETS.some(({ id }) => id === street)) return;
    try {
      const answer = await fetch(`${this.folder}${street}.json`);
      const runs: unknown = answer.ok ? await answer.json() : [];
      const tapes = (Array.isArray(runs) ? runs : []).map((run) => RunTape.read(run?.marks));
      if (tapes.every((tape) => tape !== null)) this.shelf.set(street, tapes);
    } catch {
      // No connection, or no file.
    }
  }

  /** Bronze, silver and gold, or nothing as long as they are not loaded. */
  of(street: string): readonly RunTape[] {
    return this.shelf.get(street) ?? [];
  }
}
