import { seededRandom } from "../seededRandom";
import { Bridge } from "./Bridge";
import type { CrumbPlan } from "./CrumbField";
import { HeightProfile } from "./HeightProfile";
import type { LevelPlan } from "./LevelPlan";
import { Obstacle, type ObstaclePlan } from "./Obstacle";
import { StreetSection } from "./StreetSection";

const START = 90; // m, nothing is hidden before this
const END = 95; // m before the cup, where the flour sacks lead into the door
const GRAVITY = 9.81; // m/s²
const LOW = 0.8; // m from the ground to the middle of a crumb

/** A kind of place where a crumb can hide. */
abstract class HidingPlace {
  constructor(protected readonly street: LevelPlan) {}

  /** A spot between `from` and `to` metres, or null when there is none of this kind. */
  abstract find(from: number, to: number, random: () => number): CrumbPlan | null;

  /** No bubble in front of it. A marshmallow can hang in any of them, and it would throw the donut right over the crumb. */
  protected isCalm({ at, x }: { at: number; x: number }): boolean {
    return !this.street.powerUps.some((bubble) => bubble.at < at && bubble.at > at - 50 && Math.abs(bubble.x - x) < 2.4);
  }

  /** Nothing solid in the last metres of the straight way to it. */
  protected isOpen({ at, x }: { at: number; x: number }): boolean {
    return !this.street.obstacles.some((solid) => {
      const { from, to, left, right } = Obstacle.territory(solid);
      return to > at - 48 && from < at + 12 && left < x + 0.9 && right > x - 0.9;
    });
  }

  protected pick<T>(list: readonly T[], random: () => number): T | null {
    return list[Math.floor(random() * list.length)] ?? null;
  }
}

/** Next to the houses, where nobody rolls. */
class OnThePavement extends HidingPlace {
  private static readonly OUT = (StreetSection.ROAD + StreetSection.WALL) / 2;

  find(from: number, to: number, random: () => number): CrumbPlan {
    return { at: from + (to - from) * random(), x: random() < 0.5 ? -OnThePavement.OUT : OnThePavement.OUT, height: LOW };
  }
}

/** High in the air, on the way of a donut that flies off a waffle. */
class OverAWaffle extends HidingPlace {
  private static readonly AFTER = 9; // m behind the edge
  private static readonly SPEED = 27; // m/s. Slower and faster donuts still come close enough

  find(from: number, to: number, random: () => number): CrumbPlan | null {
    const { AFTER, SPEED } = OverAWaffle;
    const { ramps, hills: points, gravity = GRAVITY } = this.street;
    const ramp = this.pick(ramps.filter((one) => one.at > from && one.at < to && this.isCalm(one) && this.isOpen(one)), random);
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
    const { obstacles } = this.street;
    const spots = obstacles
      .filter(({ kind, drive, sweep, x }) => !drive && !sweep && kind !== "pillar" && Math.abs(x) < StreetSection.ROAD)
      .map((solid) => ({ solid, spot: BehindSomething.behind(solid) }))
      .filter(({ spot }) => spot.at > from && spot.at < to && this.isCalm(spot) && !this.isAfterWaffle(spot) && this.isFree(spot))
      .map(({ solid, spot }) => ({ spot, crowd: this.crowdAt(spot, solid) }));
    const fewest = Math.min(...spots.map(({ crowd }) => crowd));
    return this.pick(spots.filter(({ crowd }) => crowd === fewest).map(({ spot }) => spot), random);
  }

  private isFree({ at, x }: CrumbPlan): boolean {
    return this.street.obstacles.every((other) => {
      const { from, to, left, right } = Obstacle.territory(other);
      return to < at - 1 || from > at + 1.5 || left > x + 1 || right < x - 1;
    });
  }

  /** Whoever flies off a waffle cannot aim at it. */
  private isAfterWaffle({ at, x }: CrumbPlan): boolean {
    return this.street.ramps.some((ramp) => ramp.at < at && ramp.at > at - 55 && Math.abs(ramp.x - x) < 2.6);
  }

  /** On the side with more room. */
  private static behind(solid: ObstaclePlan): CrumbPlan {
    const { halfDepth, halfSpan } = Obstacle.footprint(solid);
    return { at: solid.at + halfDepth + BehindSomething.GAP, x: solid.x - Math.sign(solid.x || 1) * halfSpan, height: LOW };
  }

  /** How many other things stand on the way to this spot, or right behind it. */
  private crowdAt({ at, x }: CrumbPlan, host: ObstaclePlan): number {
    return this.street.obstacles.filter((other) => {
      const { from, to, left, right } = Obstacle.territory(other);
      return other !== host && to > at - 42 && from < at + 12 && left < x + 2.6 && right > x - 2.6;
    }).length;
  }
}

/** On the upper floor, for those who dare. */
class OnABridge extends HidingPlace {
  find(from: number, to: number, random: () => number): CrumbPlan | null {
    const plan = this.pick(this.street.bridges.filter((one) => !one.hasRails && one.at + one.length / 2 > from && one.at + one.length / 2 < to), random);
    if (!plan) return null;
    const bridge = new Bridge(plan, () => 0);
    const spots = Array.from({ length: 12 }, (_, i) => bridge.top + 6 + ((bridge.to - bridge.top - 12) * i) / 11);
    const at = this.pick(spots.filter((s) => bridge.carries(bridge.middleAt(s), s) && plan.gaps.every((gap) => Math.abs(gap.at + gap.length / 2 - s) > 5)), random)!;
    return { at, x: bridge.middleAt(at), height: bridge.liftAt(at) + LOW };
  }
}

/** Hides three golden crumbs on a street: one in each third, and each in another kind of place. */
export class CrumbHider {
  private static readonly PARTS = 3;

  hideOn(street: LevelPlan): LevelPlan {
    const random = seededRandom(Math.round(street.length * 13 + street.id.length));
    const pavement = new OnThePavement(street);
    const places: HidingPlace[] = [new OnABridge(street), new OverAWaffle(street), new BehindSomething(street), pavement];
    // Every street begins with another kind.
    for (let i = street.id.length % places.length; i > 0; i--) places.push(places.shift()!);
    const part = (street.length - START - END) / CrumbHider.PARTS;
    const crumbs = Array.from({ length: CrumbHider.PARTS }, (_, i) => {
      const [from, to] = [START + part * i, START + part * (i + 1)];
      for (const place of places) {
        const spot = place.find(from, to, random);
        if (!spot) continue;
        places.splice(places.indexOf(place), 1);
        return spot;
      }
      return pavement.find(from, to, random);
    });
    return { ...street, crumbs, obstacles: CrumbHider.clearPavement(street.obstacles, crumbs) };
  }

  /** Takes the things away that stand between the road and a crumb on the pavement. */
  private static clearPavement(obstacles: readonly ObstaclePlan[], crumbs: readonly CrumbPlan[]): ObstaclePlan[] {
    const { ROAD } = StreetSection;
    const isInTheWay = ({ at, x }: ObstaclePlan) => crumbs.some((crumb) => Math.abs(crumb.x) > ROAD && x * Math.sign(crumb.x) > ROAD - 2.3 && at > crumb.at - 34 && at < crumb.at + 12);
    return obstacles.filter((one) => !isInTheWay(one));
  }
}
