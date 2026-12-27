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
  const { plan } = new EndlessStreet(911 * 4);

  it("is another street for every number, and the same one for the same number", () => {
    expect(new EndlessStreet(911 * 4).plan).toEqual(plan);
    expect(new EndlessStreet(12).plan.obstacles).not.toEqual(plan.obstacles);
  });

  it("is far longer than any run, and gets fuller all the way down", () => {
    expect(plan.length).toBeGreaterThan(7000);
    const between = (from: number, to: number) => plan.obstacles.filter(({ at, x }) => at > from && at < to && Math.abs(x) < StreetSection.ROAD).length;
    expect(between(5000, 7000)).toBeGreaterThan(between(100, 2100) * 1.5);
  });

  it("always leaves a way through", () => {
    const random = seededRandom(3);
    for (let i = 0; i < 6; i++) expect(new WayFinder(EndlessStreet.fresh(random).plan, 0.42).isOpen).toBe(true);
  });
});

describe("EndlessOuting", () => {
  it("keeps a list of its own, without medals, and pays coins", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    const { plan } = new EndlessStreet(5);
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
    expect(profile.atlas.medals).toBe(0);
  });
});

describe("NarrowPassage", () => {
  it("closes the road from house to house, except for one gap that a donut fits through", () => {
    for (const toughness of [0, 1]) {
      const sketch = new StreetSketch(seededRandom(2), STREET_KITS.spring, toughness);
      new NarrowPassage().lay(sketch, 100, 1);
      const street = { ...new EndlessStreet(1).plan, ...{ obstacles: sketch.obstacles, bridges: [], walls: [], gates: [], length: 260 } };
      expect(new WayFinder(street, 0.42).isOpen).toBe(true);
      expect(new WayFinder(street, 1.3).isOpen).toBe(false);
    }
  });
});
