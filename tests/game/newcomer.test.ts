import { describe, expect, it } from "vitest";
import { Guide } from "../../src/game/Guide";
import { Newcomer } from "../../src/game/Newcomer";
import { StreetOuting } from "../../src/game/outings/StreetOuting";
import { PlayerProfile } from "../../src/game/PlayerProfile";
import { Run } from "../../src/game/Run";
import { Level } from "../../src/level/Level";
import { STREETS } from "../../src/level/streets";
import { donutSchool } from "../../src/level/streets/donutSchool";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { DonutSpec } from "../../src/mods/DonutSpec";

const empty = { ...donutSchool, props: [], bridges: [], walls: [], boards: [], gates: [], lanes: [], syrup: [], powerUps: [], coins: [], length: 900 };
const pass = (strength: number): { crashes: number } => {
  const level = new Level({ ...empty, obstacles: [{ kind: "van" as const, at: 60, x: 0.3 }] });
  const run = new Run(level, new DonutSpec());
  const guide = new Guide(strength);
  run.hold(0.8, 0);
  run.release();
  for (let t = 0; t < 8 && run.phase !== "over"; t += 1 / 60) {
    run.steering.steer = guide.nudge(run);
    run.advance(1 / 60);
  }
  return run.tally;
};

describe("a new player", () => {
  it("gets less help after every run, and none in the end", () => {
    const help = Array.from({ length: 12 }, (_, runs) => new Newcomer(runs).help);
    expect(help[0]).toBe(1);
    expect(help[2]).toBe(1);
    expect(help).toEqual([...help].sort((a, b) => b - a));
    expect(help[11]).toBe(0);
  });

  it("is led around a car that stands in the way", () => {
    expect(pass(0).crashes).toBeGreaterThan(0);
    expect(pass(1).crashes).toBe(0);
  });

  it("can crash in the first runs without losing the run", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const { spec, rules } = new StreetOuting(profile, STREETS[0]!).bake();
    expect(rules.staysUp).toBe(true);
    expect(spec.crustSaves).toBe(3);
  });

  it("starts on a street with nothing in the middle of the first 300 metres", () => {
    const near = STREETS[0]!.obstacles.filter(({ at, x, kind }) => at < 300 && Math.abs(x) < 2.5 && kind !== "pillar");
    expect(near).toEqual([]);
  });
});
