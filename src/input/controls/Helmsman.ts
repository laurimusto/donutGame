import { MathUtils } from "three";

/** What a hand on the wheel knows about the donut. */
export interface Ride {
  /** Metres right of the middle of the road. */
  readonly x: number;
  /** Speed to the side, m/s. */
  readonly drift: number;
  /** Most that the steering can do, m/s². */
  readonly power: number;
}

/** Time to correct a wrong speed to the side, seconds. Shorter than this, and the donut answers too late and swings. */
const CALM = 0.24;
/** Metres per second to the side, for every metre that is missing. */
const PULL = 2.6;
/** Share of the steering that is planned for braking, so the donut does not roll past the place. */
const BRAKES = 0.5;
/** The donut answers this much later, seconds. */
const DELAY = 0.1;

/**
 * Turns a wish such as "two metres to the right" into steering. It takes speed out
 * before the donut arrives and then keeps it straight. Before, the player had to
 * do that by hand, and the donut swung from side to side.
 */
export class Helmsman {
  /** @param speed to the side, m/s. 0 = straight down the road */
  hold({ drift, power }: Ride, speed: number): number {
    return MathUtils.clamp((speed - drift) / CALM / power, -1, 1);
  }

  /** @param x where to go, metres right of the middle @param fastest m/s to the side */
  goTo(ride: Ride, x: number, fastest: number): number {
    const missing = x - ride.x - ride.drift * DELAY;
    const way = Math.abs(missing);
    const speed = Math.min(way * PULL, Math.sqrt(2 * BRAKES * ride.power * way), fastest);
    return this.hold(ride, Math.sign(missing) * speed);
  }
}
