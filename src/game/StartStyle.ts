import { MathUtils } from "three";

/** From this pull on, the start is as fast as it gets, and nothing is left of the calm. */
const FULL = 0.98;
/** Below this pull it cannot get any calmer. */
const CALMEST = 0.3;

/**
 * What the player gets for the way the band was pulled. A hard pull gives speed, a
 * good time and more points. A soft one gives a donut that is easy to steer, and more
 * for every coin.
 */
export class StartStyle {
  /** 0 = full power, 1 = as soft as possible. */
  readonly calm: number;

  constructor(pull: number) {
    this.calm = 1 - MathUtils.clamp((pull - CALMEST) / (FULL - CALMEST), 0, 1);
  }

  /** The steering is this many times sharper. */
  get steering(): number {
    return 1 + 0.4 * this.calm;
  }

  /** A donut that starts softly keeps its shape, and loses only this share of the usual speed as it rolls. */
  get softness(): number {
    return 1 - 0.3 * this.calm;
  }

  /** The next jump is ready after this share of the usual time. */
  get rest(): number {
    return 1 - 0.35 * this.calm;
  }

  /** Picked up coins count this many times. */
  get coinWorth(): number {
    return 1 + 0.8 * this.calm;
  }

  /** Points for feats count this many times. */
  get pointWorth(): number {
    return 1 - 0.18 * this.calm;
  }

  /** What it means, in a few words. */
  get text(): string {
    if (this.calm === 0) return "Full power: top speed, all the points";
    const coins = Math.round((this.coinWorth - 1) * 100);
    const steering = Math.round((this.steering - 1) * 100);
    return `Coins +${coins}%, steering +${steering}%, points −${Math.round((1 - this.pointWorth) * 100)}%`;
  }
}
