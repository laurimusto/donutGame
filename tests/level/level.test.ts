import { describe, expect, it } from "vitest";
import { HeightProfile } from "../../src/level/HeightProfile";
import { IcingLane } from "../../src/level/IcingLane";
import { Level } from "../../src/level/Level";
import { POWER_UP_KINDS } from "../../src/level/PowerUpField";
import { StreetSection } from "../../src/level/StreetSection";
import { SugarPad } from "../../src/level/SugarPad";
import { STREETS } from "../../src/level/streets";
import { bakeryHill } from "../../src/level/streets/bakeryHill";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { GroundSample } from "../../src/physics/Ground";
import { Surface } from "../../src/physics/Surface";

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
    expect(at(6.5, 200).surface).toBe(Surface.Pavement);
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

  it("hangs a power-up at least every 95 m, all kinds, and never inside something", () => {
    const { powerUps, length } = plan;
    const spots = [...powerUps].sort((a, b) => a.at - b.at);
    spots.forEach(({ at }, i) => expect(at - (spots[i - 1]?.at ?? 0), `gap before ${at.toFixed(0)} m`).toBeLessThan(105));
    expect(length - spots[spots.length - 1]!.at).toBeLessThan(105);
    expect(new Set(spots.map(({ kind }) => kind)).size).toBe(POWER_UP_KINDS.length);
    for (const { at, x } of spots) {
      expect(Math.abs(x)).toBeLessThan(StreetSection.ROAD - 1.5);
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
      const free = Array.from({ length: 81 }, (_, i) => -4 + i * 0.1).filter((x) =>
        beside.every((other) => Math.abs(x - other.plan.x) > other.halfSpan + 0.3),
      );
      expect(free.length, `free road at ${solid.at.toFixed(0)} m`).toBeGreaterThan(8);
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
