import { describe, expect, it } from "vitest";
import { ButterGlaze, DenseDough, FizzBottle, JellyCore, LiquoriceBand, MOD_CATALOGUE, SprinkleStuds } from "../../src/mods/catalogue";
import type { DonutMod } from "../../src/mods/DonutMod";
import { DonutSpec } from "../../src/mods/DonutSpec";
import { ModLoadout } from "../../src/mods/ModLoadout";

const withMod = (mod: DonutMod, level: number) => {
  const spec = new DonutSpec();
  mod.applyTo(spec, level);
  return spec;
};
const plain = new DonutSpec();

describe("mods", () => {
  it("butter glaze makes the donut slippery", () => {
    const spec = withMod(new ButterGlaze(), 4);
    expect(spec.grip).toBeLessThan(plain.grip * 0.6);
    expect(spec.rollingResistance).toBeLessThan(plain.rollingResistance);
  });

  it("every mod changes what its label says", () => {
    expect(withMod(new LiquoriceBand(), 2).bandStiffness).toBeGreaterThan(plain.bandStiffness);
    expect(withMod(new DenseDough(), 2).mass).toBeGreaterThan(plain.mass);
    expect(withMod(new JellyCore(), 1).hopSpeed).toBeGreaterThan(2);
    expect(withMod(new SprinkleStuds(), 2).steering).toBeGreaterThan(plain.steering);
    expect(withMod(new FizzBottle(), 3).fizzCharges).toBe(3);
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
    expect(withMod(new DenseDough(), 8).density).toBeLessThan(1000);
  });
});

describe("ModLoadout", () => {
  it("previews one level more without buying it", () => {
    const loadout = new ModLoadout(MOD_CATALOGUE, { glaze: 2 });
    const glaze = MOD_CATALOGUE[0]!;
    expect(loadout.build(glaze).grip).toBeLessThan(loadout.build().grip);
    expect(loadout.levelOf(glaze)).toBe(2);
  });

  it("repairs impossible saved levels", () => {
    const loadout = new ModLoadout(MOD_CATALOGUE, { glaze: 99, band: -3, studs: Number.NaN });
    expect(loadout.toJSON()).toMatchObject({ glaze: 8, band: 0, studs: 0 });
  });
});
