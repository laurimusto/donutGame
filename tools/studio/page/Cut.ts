/** Which parts of a run go into the clip, in seconds of the run. */
export interface Cut {
  from: number;
  to: number;
}

const OPENING = 4.6; // s, from the slingshot
const ENDING = 3.4; // s, up to the splash and a bit more
/** Seconds that the film shows of the splash. */
export const AFTER_SPLASH = 1.9;

/** Picks the launch, the parts with the most points, and the end of a run. */
export class Editor {
  constructor(
    /** Score at every step of the run. */
    private readonly scores: readonly number[],
    private readonly step: number,
  ) {}

  /** @param seconds length of the clip without the end card */
  cuts(seconds: number): Cut[] {
    const end = (this.scores.length - 1) * this.step;
    const splash = end - AFTER_SPLASH;
    if (end <= seconds) return [{ from: 0, to: end }];
    const chosen: Cut[] = [
      { from: 0, to: OPENING },
      { from: splash - (ENDING - AFTER_SPLASH), to: end },
    ];
    const middle = seconds - OPENING - ENDING;
    const pieces = Math.max(1, Math.round(middle / 4));
    for (let i = 0; i < pieces; i++) {
      const best = this.bestWindow(middle / pieces, chosen);
      if (best) chosen.push(best);
    }
    return chosen.sort((a, b) => a.from - b.from);
  }

  private bestWindow(length: number, taken: readonly Cut[]): Cut | null {
    const size = Math.round(length / this.step);
    let best: Cut | null = null;
    let most = -1;
    for (let i = 0; i + size < this.scores.length; i += 6) {
      const cut = { from: i * this.step, to: (i + size) * this.step };
      if (taken.some((other) => cut.from < other.to + 1 && cut.to > other.from - 1)) continue;
      const gain = this.scores[i + size]! - this.scores[i]!;
      if (gain > most) [most, best] = [gain, cut];
    }
    return best;
  }
}
