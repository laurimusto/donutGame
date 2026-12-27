/** What a player can do for points. */
export type Feat = "coin" | "smash" | "pad" | "power" | "close" | "over" | "crush" | "air" | "bridge" | "leap";

export const FEAT_POINTS: Record<Feat, number> = {
  coin: 10,
  smash: 25,
  pad: 30,
  power: 30,
  close: 40,
  over: 80,
  crush: 80,
  air: 40, // for each half second in the air
  bridge: 80, // three times as much without rails
  leap: 50, // over a hole in a bridge
};

/** Feats in a row for 2x, 3x, 4x and 5x. */
const STEPS = [4, 10, 18, 28] as const;
const CUP_POINTS = 1000;
/** m/s. Faster than this over the whole street gives extra points. */
const PAR_SPEED = 7;
const POINTS_PER_SECOND = 20;

/**
 * Points for one run: one for each metre, and more for feats.
 * Feats done quickly one after another multiply each other.
 */
export class ScoreSheet {
  /** Double sugar: points for feats count this many times. */
  boost = 1;

  /** What the start was worth: points for feats count this many times, for the whole run. */
  worth = 1;

  private feats = 0;
  private chain = 0;
  private timeLeft = 0;
  private highest = 1;
  private finish = 0;

  /** @param comboTime seconds between two feats before the combo ends */
  constructor(private readonly comboTime = 2.4) {}

  /** Everything except the metres. */
  get featPoints(): number {
    return this.feats + this.finish;
  }

  get multiplier(): number {
    return 1 + STEPS.filter((needed) => this.chain >= needed).length;
  }

  get bestMultiplier(): number {
    return this.highest;
  }

  /** How much time is left to keep the combo, 1..0. */
  get comboLeft(): number {
    return Math.max(0, this.timeLeft) / this.comboTime;
  }

  /** Books a feat and returns the points it was worth. */
  award(feat: Feat, amount = 1): number {
    this.chain++;
    this.timeLeft = this.comboTime;
    this.highest = Math.max(this.highest, this.multiplier);
    const points = Math.round((FEAT_POINTS[feat] * amount * this.multiplier * this.boost * this.worth) / 5) * 5;
    this.feats += points;
    return points;
  }

  /** The combo ends when nothing happens for a while. */
  pass(seconds: number): void {
    if (this.chain === 0) return;
    this.timeLeft -= seconds;
    if (this.timeLeft <= 0) this.chain = 0;
  }

  /** The donut is in the coffee: a bonus, and more for a fast run. */
  reachCup(length: number, seconds: number): number {
    const saved = Math.max(0, length / PAR_SPEED - seconds);
    this.finish = CUP_POINTS + Math.round(saved * POINTS_PER_SECOND);
    return this.finish;
  }
}
