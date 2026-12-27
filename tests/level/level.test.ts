import { describe, expect, it } from "vitest";
import { Bridge } from "../../src/level/Bridge";
import { HeightProfile } from "../../src/level/HeightProfile";
import { IcingLane } from "../../src/level/IcingLane";
import { Level } from "../../src/level/Level";
import { POWER_UP_KINDS } from "../../src/level/PowerUpField";
import { StreetSection } from "../../src/level/StreetSection";
import { SugarPad } from "../../src/level/SugarPad";
import { STREETS } from "../../src/level/streets";
import { bakeryHill } from "../../src/level/streets/bakeryHill";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { STREET_KITS } from "../../src/level/StreetKits";
import { TroubleMaker, troubleOf } from "../../src/level/TroubleMaker";
import { WayFinder } from "../../src/level/WayFinder";
import { GroundSample } from "../../src/physics/Ground";
import { Surface } from "../../src/physics/Surface";
import { seededRandom } from "../../src/seededRandom";

const days = Array.from({ length: 40 }, (_, i) => DailyStreet.dayOf(new Date(Date.UTC(2026, 11, 20 + i))));

describe("HeightProfile", () => {
  const hills = new HeightProfile([[0, 0], [50, -8], [120, -10], [200, -30]]);

  it("passes through its control points", () => {
    expect(hills.heightAt(50)).toBeCloseTo(-8, 3);
    expect(hills.heightAt(120)).toBeCloseTo(-10, 3);
  });

  it("reports the real slope, without jumps", () => {
    for (let s = 1; s < 199; s += 0.7) {
      const measured = (hills.heightAt(s + 0.05) - hills.heightAt(s - 0.05)) / 0.1;
      expect(hills.slopeAt(s)).toBeCloseTo(measured, 2);
    }
  });
});

describe("Bakery Hill", () => {
  const level = new Level(bakeryHill);
  const sample = new GroundSample();
  const at = (x: number, s: number) => level.ground.sample(x, -s, sample);

  it("knows what the donut rolls on", () => {
    const lane = bakeryHill.lanes[0]!;
    const ramp = bakeryHill.ramps[0]!;
    expect(at(lane.x, (lane.from + lane.to) / 2).surface).toBe(Surface.Icing);
    expect(at(ramp.x, ramp.at + 2).surface).toBe(Surface.Waffle);
    expect(at(StreetSection.ROAD + 1, 200).surface).toBe(Surface.Pavement);
  });

  it("lifts the road by the full ramp height at the edge of a waffle", () => {
    const ramp = bakeryHill.ramps[0]!;
    const s = ramp.at + ramp.length - 0.01;
    expect(at(ramp.x, s).height - level.hills.heightAt(s)).toBeCloseTo(ramp.height, 1);
  });
});

describe.each([...STREETS, ...days.map((day) => new DailyStreet(day).plan)].map((plan, i) => [`${plan.id} ${i}`, plan] as const))("street %s", (_name, plan) => {
  const level = new Level(plan);

  it("goes downhill and ends at the coffee", () => {
    expect(level.hills.heightAt(plan.length)).toBeLessThan(level.hills.heightAt(0) - 20);
    const [bronze, silver, gold] = plan.medals;
    expect(bronze).toBeLessThan(silver);
    expect(silver).toBeLessThan(gold);
  });

  it("keeps everything on the road and on the street", () => {
    for (const { x, width, at, length } of plan.ramps) {
      expect(Math.abs(x) + width / 2).toBeLessThanOrEqual(StreetSection.ROAD);
      expect(at + length).toBeLessThan(plan.length);
    }
    for (const { x, halfWidth } of plan.lanes) expect(Math.abs(x) + halfWidth).toBeLessThanOrEqual(StreetSection.ROAD);
    for (const { x } of plan.pads) expect(Math.abs(x) + SugarPad.HALF_WIDTH).toBeLessThanOrEqual(StreetSection.ROAD);
    for (const { x, at } of plan.props) {
      expect(Math.abs(x)).toBeLessThan(StreetSection.ROAD);
      expect(at).toBeLessThan(plan.length);
    }
  });

  it("hangs power-ups now and then, all kinds, and never inside something", () => {
    const { powerUps, length } = plan;
    const spots = [...powerUps].sort((a, b) => a.at - b.at);
    spots.forEach(({ at }, i) => expect(at - (spots[i - 1]?.at ?? 0), `gap before ${at.toFixed(0)} m`).toBeLessThan(250));
    expect(spots.length / (length / 1000)).toBeGreaterThan(5);
    expect(spots.length / (length / 1000)).toBeLessThan(11);
    expect(new Set(spots.map(({ kind }) => kind)).size).toBe(POWER_UP_KINDS.length);
    for (const { at, x, isUp } of spots) {
      expect(Math.abs(x)).toBeLessThan(StreetSection.ROAD - 1.4);
      if (isUp) continue;
      for (const { plan: solid, halfDepth, halfSpan } of level.obstacles) {
        const isInside = Math.abs(solid.at - at) < halfDepth + 1.2 && Math.abs(solid.x - x) < halfSpan + 0.9;
        expect(isInside, `${solid.kind} at ${solid.at.toFixed(0)} m, bubble at ${at.toFixed(0)} m`).toBe(false);
      }
      for (const ramp of plan.ramps) {
        const isInside = at > ramp.at - 1 && at < ramp.at + ramp.length + 1 && Math.abs(x - ramp.x) < ramp.width / 2 + 0.5;
        expect(isInside, `waffle at ${ramp.at.toFixed(0)} m, bubble at ${at.toFixed(0)} m`).toBe(false);
      }
    }
  });

  it("has real hills: steep down, and stripes that help on every climb", () => {
    const slopes = Array.from({ length: Math.floor(plan.length - 60) }, (_, i) => level.hills.slopeAt(20 + i));
    expect(Math.min(...slopes)).toBeLessThan(-0.28);
    const climbing = slopes.map((slope, i) => ({ slope, s: 20 + i })).filter(({ slope }) => slope > 0.1);
    const helped = climbing.filter(({ s }) => plan.lanes.some(({ from, to }) => s > from - 16 && s < to + 16));
    expect(helped.length / climbing.length).toBeGreaterThan(0.85);
  });

  it("leaves room to launch, and never blocks the whole road", () => {
    const { obstacles } = level;
    expect(obstacles[0]!.plan.at - obstacles[0]!.halfDepth).toBeGreaterThan(15);
    for (const { plan: solid } of obstacles) {
      // Free road beside everything that stands at the same place.
      const beside = obstacles.filter((other) => Math.abs(other.plan.at - solid.at) < 3);
      const free = Array.from({ length: 105 }, (_, i) => -5.2 + i * 0.1).filter((x) =>
        beside.every((other) => Math.abs(x - other.plan.x) > other.halfSpan + 0.3),
      );
      expect(free.length, `free road at ${solid.at.toFixed(0)} m`).toBeGreaterThan(8);
    }
  });

  it("always has a way to the cup for a donut that can only steer", () => {
    expect(new WayFinder(plan, 0.42).isOpen).toBe(true);
  });

  it("has special roads, and keeps the start and the end of every bridge free", () => {
    expect(plan.bridges.length + plan.gates.length + plan.walls.length).toBeGreaterThan(plan.id === "daily" ? 2 : 4);
    for (const { at, length, x, toX = x, halfWidth } of plan.bridges) {
      expect(at + length + 25).toBeLessThan(plan.length);
      expect(Math.abs(x) + halfWidth + Bridge.MOUTH).toBeLessThan(StreetSection.ROAD);
      for (const { plan: solid, halfDepth, halfSpan } of level.obstacles) {
        const isOn = (from: number, to: number, middle: number) => solid.at + halfDepth > from && solid.at - halfDepth < to && Math.abs(solid.x - middle) < halfSpan + halfWidth + 0.2;
        expect(isOn(at - 12, at + Bridge.RISE, x), `${solid.kind} at ${solid.at.toFixed(0)} m, way up at ${at.toFixed(0)} m`).toBe(false);
        expect(isOn(at + length, at + length + 18, toX), `${solid.kind} at ${solid.at.toFixed(0)} m, bridge ends at ${(at + length).toFixed(0)} m`).toBe(false);
      }
    }
  });

  it("has something on both pavements, so nobody gets past everything there", () => {
    for (const side of [-1, 1]) {
      const spots = plan.obstacles.filter(({ x }) => x * side > StreetSection.ROAD).map(({ at }) => at).sort((a, b) => a - b);
      expect(plan.length / spots.length).toBeLessThan(45);
      // The road to a golden crumb on the pavement stays free.
      const isTreasure = (from: number, to: number) => (plan.crumbs ?? []).some((crumb) => crumb.x * side > StreetSection.ROAD && crumb.at > from && crumb.at < to);
      // A tunnel leaves no room on the pavement.
      const inTunnel = (from: number, to: number) => (plan.tunnels ?? []).reduce((sum, tunnel) => sum + Math.max(0, Math.min(to, tunnel.to) - Math.max(from, tunnel.from)), 0);
      spots.forEach((at, i) => expect(at - (spots[i - 1] ?? 20) - inTunnel(spots[i - 1] ?? 20, at)).toBeLessThan(isTreasure(spots[i - 1] ?? 20, at) ? 110 : 75));
    }
  });

  it("never puts something solid on a waffle or right behind one", () => {
    for (const ramp of plan.ramps) {
      for (const { plan: solid, halfDepth, halfSpan } of level.obstacles) {
        const front = solid.at - halfDepth;
        const inWay = solid.at + halfDepth > ramp.at - 2 && front < ramp.at + ramp.length + 6 && Math.abs(solid.x - ramp.x) < halfSpan + 0.5;
        expect(inWay, `${solid.kind} at ${solid.at.toFixed(0)} m, waffle at ${ramp.at.toFixed(0)} m`).toBe(false);
      }
    }
  });
});

describe("trouble on the way", () => {
  /** Everything on the road except what carries a bridge. */
  const onRoad = ({ obstacles, syrup }: (typeof STREETS)[number], from: number, to: number) =>
    [...obstacles.filter(({ kind, x }) => kind !== "pillar" && Math.abs(x) < StreetSection.ROAD), ...syrup.map((puddle) => ({ at: puddle.from }))].filter(({ at }) => at >= from && at < to).length;

  it("gets denser on the way down", () => {
    const share = (from: number, to: number) => STREETS.reduce((sum, street) => sum + onRoad(street, street.length * from, street.length * to), 0);
    expect(share(0.5, 1)).toBeGreaterThan(share(0, 0.5) * 1.15);
  });

  it("gets denser from street to street", () => {
    const density = STREETS.map((street) => onRoad(street, 0, street.length) / street.length);
    const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
    expect(mean(density.slice(7))).toBeGreaterThan(mean(density.slice(0, 3)) * 1.3);
  });

  it("only comes where a way stays open", () => {
    const wide = STREETS[1]!;
    const packed = new TroubleMaker(wide, STREET_KITS.winter, { ...troubleOf(9), parked: [300, 300] }, seededRandom(1)).fill();
    expect(packed.obstacles.length).toBeGreaterThan(wide.obstacles.length + 30);
    expect(new WayFinder(packed, 0.42).isOpen).toBe(true);
  });
});

describe("WayFinder", () => {
  const empty = { ...bakeryHill, obstacles: [], bridges: [], gates: [], walls: [] };
  const wall = (at: number, hole: number) => [-5, -3, -1, 1, 3, 5].filter((x) => x !== hole).map((x) => ({ kind: "van" as const, at, x }));

  it("sees when the road is closed", () => {
    expect(new WayFinder(empty, 0.5).isOpen).toBe(true);
    expect(new WayFinder({ ...empty, obstacles: wall(300, 3) }, 0.4).isOpen).toBe(true);
    expect(new WayFinder({ ...empty, obstacles: wall(300, NaN) }, 0.4).isOpen).toBe(false);
  });

  it("knows that nobody gets from one curb to the other at once", () => {
    const two = (gap: number) => new WayFinder({ ...empty, obstacles: [...wall(300, -5), ...wall(300 + gap, 5)] }, 0.4).isOpen;
    expect(two(20)).toBe(false);
    expect(two(90)).toBe(true);
  });

  it("does not let anybody close the last hole", () => {
    const finder = new WayFinder({ ...empty, obstacles: wall(300, 3) }, 0.4);
    expect(finder.add({ kind: "hatchback", at: 300, x: 3 })).toBe(false);
    expect(finder.isOpen).toBe(true);
    expect(finder.add({ kind: "hatchback", at: 400, x: 3 })).toBe(true);
  });
});

describe("DailyStreet", () => {
  it("is the same for everyone on the same day, and new the next day", () => {
    expect(new DailyStreet("2026-12-24").plan).toEqual(new DailyStreet("2026-12-24").plan);
    expect(new DailyStreet("2026-12-24").recipe).toEqual(new DailyStreet("2026-12-24").recipe);
    expect(new DailyStreet("2026-12-24").plan.hills).not.toEqual(new DailyStreet("2026-12-25").plan.hills);
  });

  it("changes at midnight UTC, wherever the player lives", () => {
    expect(DailyStreet.dayOf(new Date("2026-12-24T23:59:00Z"))).toBe("2026-12-24");
    expect(DailyStreet.dayOf(new Date("2026-12-25T00:01:00+02:00"))).toBe("2026-12-24");
  });
});

describe("IcingLane", () => {
  it("has the same outline for the picture and for the physics", () => {
    const lane = new IcingLane({ from: 10, to: 50, x: 1, halfWidth: 0.9 });
    const edge = lane.halfWidthAt(30, 1);
    expect(lane.contains(1 + edge - 0.01, 30)).toBe(true);
    expect(lane.contains(1 + edge + 0.01, 30)).toBe(false);
    expect(lane.contains(1, 9)).toBe(false);
  });
});
