import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Run } from "../../src/game/Run";
import type { Crumb } from "../../src/level/CrumbField";
import { Level } from "../../src/level/Level";
import type { LevelPlan } from "../../src/level/LevelPlan";
import { STREETS } from "../../src/level/streets";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { StreetSection } from "../../src/level/StreetSection";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { ModLoadout } from "../../src/mods/ModLoadout";

const donut = new ModLoadout(MOD_CATALOGUE, { pin: 5, studs: 3 }).build();

/** The line closest to `wanted` with nothing solid on it before the crumb. Upstairs everything solid is far below. */
const freeLine = (run: Run, s: number, wanted: number, goal: number): number => {
  if (run.bridge) return run.bridge.middleAt(s + 8);
  const ahead = run.level.obstacles.filter(({ at, halfDepth }) => at + halfDepth > s - 0.5 && at - halfDepth < Math.min(s + 32, goal + 1));
  const lines = Array.from({ length: 69 }, (_, i) => -8.5 + i * 0.25).filter((x) => ahead.every((one) => Math.abs(one.x - x) > one.halfSpan + 0.55));
  return lines.sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0] ?? wanted;
};

/** Somebody who wants this crumb: starts 60 m before it and steers to it, around whatever stands in the way. */
const hunt = (level: Level, crumb: Crumb, speed: number): boolean => {
  level.reset();
  const run = new Run(level, donut);
  const goal = -crumb.position.z;
  const upstairs = crumb.position.y - level.hills.heightAt(goal) > 3 ? level.bridges.find((bridge) => bridge.covers(goal)) : undefined;
  const from = upstairs ? upstairs.from - 4 : goal - 60;
  run.release();
  const start = level.placeAt(upstairs?.plan.x ?? freeLine(run, from, crumb.position.x, goal), from);
  run.donut.reset(start.setY(start.y + run.donut.shape.outerRadius));
  const slope = level.hills.slopeAt(from);
  run.donut.setMotion(new Vector3(0, slope, -1).setLength(speed), new Vector3(-speed / run.donut.shape.outerRadius, 0, 0));
  for (let t = 0; t < 12 && -run.donut.position.z < goal + 6; t += 1 / 60) {
    const { x, z } = run.donut.position;
    const line = freeLine(run, -z, upstairs?.plan.x ?? crumb.position.x, goal);
    run.steering.steer = Math.max(-1, Math.min(1, ((line - x) * 2 - run.donut.velocity.x * 0.9) / 3));
    if (run.canClearHole) run.jump();
    run.advance(1 / 60);
    if (crumb.taken) return true;
  }
  return false;
};

describe.each(STREETS.map((plan) => [plan.name, plan] as [string, LevelPlan]))("golden crumbs on %s", (_name, plan) => {
  const level = new Level({ ...plan, powerUps: [] }); // without luck
  const { items } = level.crumbs;

  it("are three, one in each part of the street", () => {
    expect(items).toHaveLength(3);
    const at = items.map(({ position }) => -position.z);
    expect(at[0]).toBeGreaterThan(80);
    expect(at[1]! - at[0]!).toBeGreaterThan(20);
    expect(at[2]! - at[1]!).toBeGreaterThan(20);
    expect(at[2]).toBeLessThan(plan.length - 70);
  });

  it("are never inside something, or behind a wall", () => {
    for (const { index, position } of items) {
      if (plan.crumbs![index]!.height > 2) continue; // far above everything that is parked
      expect(Math.abs(position.x)).toBeLessThan(StreetSection.WALL - 1);
      for (const { plan: solid, halfDepth, halfSpan } of level.obstacles) {
        expect(Math.abs(solid.at + position.z) < halfDepth + 0.6 && Math.abs(solid.x - position.x) < halfSpan + 0.6).toBe(false);
      }
    }
  });

  it("can be reached, slow or fast", () => {
    items.forEach((crumb, i) => {
      const speeds = [17, 23, 30].filter((speed) => hunt(level, crumb, speed));
      expect(speeds.length, `crumb ${i + 1} at ${(-crumb.position.z).toFixed(0)} m, x ${crumb.position.x.toFixed(1)}, reached with ${speeds.join(", ") || "no speed"}`).toBeGreaterThan(1);
    });
  });
});

describe("CrumbField", () => {
  it("does not bring back what the player has found", () => {
    const { crumbs } = new Level(STREETS[0]!);
    crumbs.leaveOut(new Set([1]));
    expect(crumbs.items.map(({ taken }) => taken)).toEqual([false, true, false]);
    expect(crumbs.collect(crumbs.items[0]!.position, 1)).toEqual([crumbs.items[0]]);
    crumbs.reset();
    expect(crumbs.items.map(({ taken }) => taken)).toEqual([false, true, false]);
  });

  it("is empty on streets that change", () => {
    expect(new Level(new DailyStreet("2026-12-24").plan).crumbs.items).toHaveLength(0);
  });
});
