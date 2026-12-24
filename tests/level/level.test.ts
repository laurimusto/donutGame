import { describe, expect, it } from "vitest";
import { bakeryHill } from "../../src/level/bakeryHill";
import { HeightProfile } from "../../src/level/HeightProfile";
import { IcingLane } from "../../src/level/IcingLane";
import { Level } from "../../src/level/Level";
import { StreetSection } from "../../src/level/StreetSection";
import { GroundSample } from "../../src/physics/Ground";
import { Surface } from "../../src/physics/Surface";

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
    expect(at(4.6, 800).surface).toBe(Surface.Cobbles);
  });

  it("lifts the road by the full ramp height at the edge of a waffle", () => {
    const ramp = bakeryHill.ramps[0]!;
    const s = ramp.at + ramp.length - 0.01;
    expect(at(ramp.x, s).height - level.hills.heightAt(s)).toBeCloseTo(ramp.height, 1);
  });

  it("keeps every ramp, lane and thing on the road", () => {
    for (const { x, width } of bakeryHill.ramps) expect(Math.abs(x) + width / 2).toBeLessThan(StreetSection.ROAD);
    for (const { x, halfWidth } of bakeryHill.lanes) expect(Math.abs(x) + halfWidth).toBeLessThan(StreetSection.ROAD);
    for (const { x } of bakeryHill.props) expect(Math.abs(x)).toBeLessThan(StreetSection.ROAD);
  });

  it("never parks a vehicle on a waffle or right behind one", () => {
    for (const ramp of bakeryHill.ramps) {
      for (const car of bakeryHill.vehicles) {
        const inWay = car.at > ramp.at - 4 && car.at < ramp.at + 14 && Math.abs(car.x - ramp.x) < 2.6;
        expect(inWay, `vehicle at ${car.at} m, waffle at ${ramp.at} m`).toBe(false);
      }
    }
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
