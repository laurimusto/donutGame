import type { PlayerProfile, RunReport } from "../game/PlayerProfile";

/** Nobody sees an ad before this run. */
const FIRST_RUN = 8;
/** Before this run nobody is asked to watch one either. */
const FIRST_OFFER = 4;
const RUNS_BETWEEN = 4;
const SECONDS_BETWEEN = 180;

/**
 * Decides when an ad may stand between two runs. An ad that comes too early or too
 * often costs more players than it pays, so the answer is mostly no.
 */
export class AdBreaks {
  private runsSince = 0;
  private lastAt = -Infinity;

  constructor(private readonly profile: PlayerProfile) {}

  /** May the game ask whether the player wants to watch an ad for coins? */
  get mayOffer(): boolean {
    return this.profile.runs >= FIRST_OFFER;
  }

  /** Call it once after every run. @param now seconds */
  isDue(report: RunReport, now: number): boolean {
    this.runsSince++;
    if (this.profile.isAdFree || this.profile.runs < FIRST_RUN) return false;
    if (this.runsSince < RUNS_BETWEEN || now - this.lastAt < SECONDS_BETWEEN) return false;
    // Never on top of a good moment, and never while a road trip is on.
    const isGoodMoment = report.medals > report.medalsBefore || report.isBest || report.time !== null || report.opened.length > 0 || report.secrets.length > 0;
    if (isGoodMoment || report.trip !== null) return false;
    this.runsSince = 0;
    this.lastAt = now;
    return true;
  }
}
