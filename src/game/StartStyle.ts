import { MathUtils } from "three";

/** From this pull on, the start is as fast as it gets, and nothing is left of the calm. */
const FULL = 0.98;
/** Below this pull it cannot get any calmer. */
const CALMEST = 0.3;

/**
 * What the player gets for the way the band was pulled. A hard pull gives speed,
 * distance and a good time. A soft one is the harder way to a good run, so everything
 * done on it is worth more: points and coins. And the donut is easy to steer.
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
    return 1 + 0.6 * this.calm;
  }

  /** Points for feats count this many times. */
  get pointWorth(): number {
    return 1 + 0.5 * this.calm;
  }

  /** What it means, in a few words. */
  get text(): string {
    if (this.calm === 0) return "Full power: top speed, no bonus";
    const coins = Math.round((this.coinWorth - 1) * 100);
    const steering = Math.round((this.steering - 1) * 100);
    return `Points +${Math.round((this.pointWorth - 1) * 100)}%, coins +${coins}%, steering +${steering}%`;
  }
}
