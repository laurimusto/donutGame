import { describe, expect, it } from "vitest";
import { ButterGlaze, CaramelRunway, CrispyCrust, DenseDough, FizzBottle, HoneyCoat, JellyCore, LiquoriceBand, MOD_CATALOGUE, RollingPin, SprinkleStuds, TallPosts } from "../../src/mods/catalogue";
import type { DonutMod } from "../../src/mods/DonutMod";
import { DonutSpec } from "../../src/mods/DonutSpec";
import { ModLoadout } from "../../src/mods/ModLoadout";

const withMod = (mod: DonutMod, level: number) => {
  const spec = new DonutSpec();
  mod.applyTo(spec, mod.strengthOf(level));
  return spec;
};
const plain = new DonutSpec();
/** Bigger is better for all of these. */
const strengths = (spec: DonutSpec) => [
  spec.bandStiffness, spec.pull, spec.runway, spec.kneading, -spec.outline.unevenness, spec.steering, spec.grip, spec.hold, -spec.rollingResistance, -spec.sideGrip, spec.mass,
  spec.hopSpeed, spec.bounciness, spec.fizzCharges, spec.fizzThrust, spec.crustSaves, spec.crustKeeps, spec.coinReach, spec.coinWorth,
];

describe("upgrades", () => {
  it("each one fixes the annoying thing it names", () => {
    expect(withMod(new LiquoriceBand(), 1).bandStiffness).toBeGreaterThan(plain.bandStiffness * 1.05);
    expect(withMod(new TallPosts(), 1).pull).toBeGreaterThan(plain.pull + 0.1);
    expect(withMod(new CaramelRunway(), 1).runway).toBeGreaterThan(0.5);
    expect(withMod(new RollingPin(), 1).outline.unevenness).toBeLessThan(plain.outline.unevenness * 0.95);
    expect(withMod(new SprinkleStuds(), 1).steering).toBeGreaterThan(plain.steering * 1.1);
    expect(withMod(new ButterGlaze(), 1).rollingResistance).toBeLessThan(plain.rollingResistance * 0.95);
    expect(withMod(new CrispyCrust(), 1).crustSaves).toBe(1);
    expect(withMod(new JellyCore(), 1).hopSpeed).toBeGreaterThan(2);
    expect(withMod(new DenseDough(), 1).mass).toBeGreaterThan(plain.mass * 1.05);
    expect(withMod(new HoneyCoat(), 1).coinReach).toBeGreaterThan(plain.coinReach + 0.2);
    expect(withMod(new FizzBottle(), 1).fizzCharges).toBe(1);
  });

  it.each(MOD_CATALOGUE.map((mod) => [mod.id, mod] as const))("%s has all its levels, and each one is better than the last", (_id, mod) => {
    expect(mod.maxLevel).toBe(mod.id === "pin" ? 10 : 15);
    for (let level = 1; level <= mod.maxLevel; level++) {
      const before = withMod(mod, level - 1);
      const after = withMod(mod, level);
      expect(mod.read(after), `text of level ${level}`).not.toBe(mod.read(before));
      const [a, b] = [strengths(before), strengths(after)];
      // No upgrade ever makes something worse.
      b.forEach((value, i) => expect(value).toBeGreaterThanOrEqual(a[i]!));
      expect(b.some((value, i) => value > a[i]!)).toBe(true);
    }
  });

  it("a rolling pin of the top level makes a perfect wheel", () => {
    expect(withMod(new RollingPin(), 10).outline.isRound).toBe(true);
  });

  it("the slingshot has its own three upgrades", () => {
    expect(MOD_CATALOGUE.filter(({ part }) => part === "slingshot").map(({ id }) => id)).toEqual(["band", "posts", "runway"]);
  });

  it("level 0 changes nothing", () => {
    for (const mod of MOD_CATALOGUE) expect(withMod(mod, 0)).toEqual(plain);
  });

  it("each level costs more than the one before", () => {
    for (const mod of MOD_CATALOGUE) {
      for (let level = 2; level <= mod.maxLevel; level++) expect(mod.priceOf(level)).toBeGreaterThan(mod.priceOf(level - 1));
    }
  });

  it("the heaviest donut still floats in coffee", () => {
    expect(withMod(new DenseDough(), 15).density).toBeLessThan(1000);
  });
});

describe("ModLoadout", () => {
  it("previews one level more without buying it", () => {
    const loadout = new ModLoadout(MOD_CATALOGUE, { band: 2 });
    const band = MOD_CATALOGUE.find(({ id }) => id === "band")!;
    expect(loadout.build(band).bandStiffness).toBeGreaterThan(loadout.build().bandStiffness);
    expect(loadout.levelOf(band)).toBe(2);
  });

  it("repairs impossible saved levels", () => {
    const loadout = new ModLoadout(MOD_CATALOGUE, { glaze: 99, band: -3, studs: Number.NaN });
    expect(loadout.toJSON()).toMatchObject({ glaze: 15, band: 0, studs: 0 });
  });
});
