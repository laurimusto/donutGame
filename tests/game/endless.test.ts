import { Vector3 } from "three";
import { BODIES } from "../../src/looks/bodies";
import { DonutSpec } from "../../src/mods/DonutSpec";
import { describe, expect, it } from "vitest";
import { EndlessOuting } from "../../src/game/outings/EndlessOuting";
import { PlayerProfile } from "../../src/game/PlayerProfile";
import { Level } from "../../src/level/Level";
import { NarrowPassage } from "../../src/level/pieces/narrow";
import { EndlessStreet } from "../../src/level/streets/EndlessStreet";
import { STREET_KITS } from "../../src/level/StreetKits";
import { StreetSection } from "../../src/level/StreetSection";
import { StreetSketch } from "../../src/level/StreetSketch";
import { WayFinder } from "../../src/level/WayFinder";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { seededRandom } from "../../src/seededRandom";
import { Run } from "../../src/game/Run";

describe("EndlessStreet", () => {
  const journey = new EndlessStreet(911);
  const worlds = Array.from({ length: EndlessStreet.WORLDS }, (_, i) => journey.world(i + 1));

  it("is more than thirty kilometres long, in worlds that all look different", () => {
    expect(worlds.reduce((sum, { length }) => sum + length, 0)).toBeGreaterThan(30000);
    expect(new Set(worlds.map(({ theme }) => theme)).size).toBe(EndlessStreet.WORLDS);
  });

  it("is another one for every number, and the same one for the same number", () => {
    expect(new EndlessStreet(911).world(3)).toEqual(worlds[2]);
    expect(new EndlessStreet(12).world(1).obstacles).not.toEqual(worlds[0]!.obstacles);
  });

  it("gets fuller from world to world, always leaves a way through, and only the last one has a cup", () => {
    const crowd = worlds.map(({ obstacles, length }) => (obstacles.filter(({ x, kind }) => Math.abs(x) < StreetSection.ROAD && kind !== "pillar").length / length) * 1000);
    expect(crowd[5]).toBeGreaterThan(crowd[0]! * 1.4);
    expect(crowd[11]).toBeGreaterThan(crowd[3]!);
    for (const plan of worlds) expect(new WayFinder(plan, 0.42).isOpen).toBe(true);
    expect(worlds.map(({ leadsOn }) => leadsOn)).toEqual([...Array(EndlessStreet.WORLDS - 1).fill(true), false]);
  });
});

describe("a run through a tunnel", () => {
  const journey = new EndlessStreet(5);
  const [first, second] = [new Level(journey.world(1)), new Level(journey.world(2))];
  const intoTunnel = () => {
    const run = new Run(first, new DonutSpec());
    run.hold(1, 0);
    run.release();
    while (run.band.isHooked) run.advance(1 / 240);
    const s = first.plan.length - 60;
    run.donut.reset(first.placeAt(0, s).add(new Vector3(0, run.donut.shape.outerRadius, 0)));
    run.donut.setMotion(new Vector3(0, 0, -22), new Vector3(-22 / run.donut.shape.outerRadius, 0, 0));
    for (let t = 0; t < 6 && !run.isInTunnel; t += 1 / 60) run.advance(1 / 60);
    return run;
  };

  it("waits in the dark, and goes on with the same speed, metres and points", () => {
    const run = intoTunnel();
    expect(run.isInTunnel).toBe(true);
    const { distance, score } = run;
    const { speed } = run.donut;
    run.advance(1);
    expect(run.distance).toBe(distance);
    run.goOn(second);
    expect(run.level).toBe(second);
    expect(run.distance).toBeCloseTo(distance, 5);
    expect(run.score).toBe(score);
    expect(run.donut.speed).toBeCloseTo(speed, 3);
    for (let t = 0; t < 1; t += 1 / 60) run.advance(1 / 60);
    expect(run.distance).toBeGreaterThan(distance + 10);
    expect(run.phase).toBe("rolling");
  });
});

describe("EndlessOuting", () => {
  it("keeps a list of its own, without medals, and pays coins", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const plan = new EndlessStreet(5).world(1);
    const outing = new EndlessOuting(profile, plan);
    const run = new Run(new Level(plan), outing.bake().spec);
    run.hold(1, 0);
    run.release();
    for (let t = 0; t < 40 && run.phase !== "over"; t += 1 / 60) run.advance(1 / 60);
    const before = profile.coins;
    const report = outing.finish(run);
    expect(report).toMatchObject({ isBest: true, medals: 0, place: 1, next: null });
    expect(profile.coins).toBe(before + report.pay.total);
    expect(profile.scores.best(EndlessStreet.ID)).toBe(run.score);
  });

  it("has a prize for whoever gets to the end, and does not say how", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const cosmic = BODIES.find(({ id }) => id === "cosmic")!;
    expect(profile.wardrobe.owns(cosmic)).toBe(false);
    const run = { ...new Run(new Level(new EndlessStreet(5).world(1)), new DonutSpec()), distance: 32000, score: 9, reachedCup: true, topSpeed: 1, seconds: 900, splits: [], crumbs: [], distanceCoins: 0, pickedCoins: 5, sheet: { bestMultiplier: 5 }, tally: { coins: 5 } };
    const report = profile.finishEndless(run as unknown as Run, "2026-12-27");
    expect(report.secrets.map(({ id }) => id)).toContain("cosmic");
    expect(profile.wardrobe.owns(cosmic)).toBe(true);
  });
});

describe("NarrowPassage", () => {
  it("closes the road from house to house, except for one gap that a donut fits through", () => {
    for (const toughness of [0, 1]) {
      const sketch = new StreetSketch(seededRandom(2), STREET_KITS.spring, toughness);
      new NarrowPassage().lay(sketch, 100, 1);
      const street = { ...new EndlessStreet(1).world(1), ...{ obstacles: sketch.obstacles, bridges: [], walls: [], gates: [], length: 260, tunnels: [] } };
      expect(new WayFinder(street, 0.42).isOpen).toBe(true);
      expect(new WayFinder(street, 1.3).isOpen).toBe(false);
    }
  });
});
