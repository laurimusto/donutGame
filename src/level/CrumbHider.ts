import { seededRandom } from "../seededRandom";
import type { CrumbPlan } from "./CrumbField";
import { HeightProfile } from "./HeightProfile";
import type { LevelPlan } from "./LevelPlan";
import { Obstacle } from "./Obstacle";

const START = 90; // m, nothing is hidden before this
const END = 95; // m before the cup, where the flour sacks lead into the door
const GRAVITY = 9.81; // m/s²

/** A kind of place where a crumb can hide. */
abstract class HidingPlace {
  constructor(protected readonly street: LevelPlan) {}

  /** A spot between `from` and `to` metres, or null when there is none of this kind. */
  abstract find(from: number, to: number, random: () => number): CrumbPlan | null;

  /** No marshmallow in front of it, which would throw the donut right over the crumb. */
  protected isCalm({ at, x }: { at: number; x: number }): boolean {
    return !this.street.powerUps.some((bubble) => bubble.kind === "bounce" && bubble.at < at && bubble.at > at - 50 && Math.abs(bubble.x - x) < 2.4);
  }

  protected pick<T>(list: readonly T[], random: () => number): T | null {
    return list[Math.floor(random() * list.length)] ?? null;
  }
}

/** Next to the houses, where nobody rolls. */
class OnThePavement extends HidingPlace {
  find(from: number, to: number, random: () => number): CrumbPlan {
    return { at: from + (to - from) * random(), x: random() < 0.5 ? -7 : 7, height: 0.8 };
  }
}

/** High in the air, on the way of a donut that flies off a waffle. */
class OverAWaffle extends HidingPlace {
  private static readonly AFTER = 9; // m behind the edge
  private static readonly SPEED = 27; // m/s. Slower and faster donuts still come close enough

  find(from: number, to: number, random: () => number): CrumbPlan | null {
    const { AFTER, SPEED } = OverAWaffle;
    const { ramps, hills: points, gravity = GRAVITY } = this.street;
    const ramp = this.pick(ramps.filter((one) => one.at > from && one.at < to && this.isCalm(one)), random);
    if (!ramp) return null;
    const hills = new HeightProfile(points);
    const edge = ramp.at + ramp.length;
    const steepness = hills.slopeAt(edge) + (2 * ramp.height) / ramp.length;
    const dropped = (gravity * AFTER ** 2 * (1 + steepness ** 2)) / (2 * SPEED ** 2);
    const top = hills.heightAt(edge) + ramp.height + 0.55 + AFTER * steepness - dropped;
    return { at: edge + AFTER, x: ramp.x, height: Math.max(1.2, top - hills.heightAt(edge + AFTER)) };
  }
}

/** Behind a corner of something parked. You only see it, and only get it, if you pass closely. */
class BehindSomething extends HidingPlace {
  private static readonly GAP = 5; // m

  find(from: number, to: number, random: () => number): CrumbPlan | null {
    const { GAP } = BehindSomething;
    const { obstacles } = this.street;
    const spots = obstacles
      .filter(({ drive }) => !drive)
      .map((solid) => {
        const { halfDepth, halfSpan } = Obstacle.footprint(solid);
        // On the side with more room.
        return { at: solid.at + halfDepth + GAP, x: solid.x - Math.sign(solid.x || 1) * halfSpan, height: 0.8 };
      })
      .filter((spot) => spot.at > from && spot.at < to && this.isCalm(spot) && obstacles.every(({ at, x }) => Math.abs(at - spot.at) > GAP - 1 || Math.abs(x - spot.x) > 3));
    return this.pick(spots, random);
  }
}

/** Hides three golden crumbs on a street: one in each third, and each in another kind of place. */
export class CrumbHider {
  hideOn(street: LevelPlan): LevelPlan {
    const random = seededRandom(Math.round(street.length * 13 + street.id.length));
    const pavement = new OnThePavement(street);
    const places: readonly HidingPlace[] = [pavement, new OverAWaffle(street), new BehindSomething(street)];
    const part = (street.length - START - END) / places.length;
    const crumbs = places.map((place, i) => {
      const [from, to] = [START + part * i, START + part * (i + 1)];
      return place.find(from, to, random) ?? pavement.find(from, to, random);
    });
    return { ...street, crumbs };
  }
}
