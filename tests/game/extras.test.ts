import { describe, expect, it } from "vitest";
import { AdBreaks } from "../../src/ads/AdBreaks";
import { ChallengeBook } from "../../src/game/challenges";
import type { RunFacts } from "../../src/game/missions/Mission";
import { Oven } from "../../src/game/Oven";
import { PlayerProfile, type RunReport } from "../../src/game/PlayerProfile";
import { QUIPS } from "../../src/game/quips";
import { SecretDrawer } from "../../src/game/Secrets";
import { SlowMotion } from "../../src/game/SlowMotion";
import { StartStyle } from "../../src/game/StartStyle";
import { TimeBook } from "../../src/game/TimeBook";
import { traitsOf } from "../../src/level/traits";
import { SECRET_STREET, STREETS } from "../../src/level/streets";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { RemoveAds } from "../../src/shop/catalogue";

const facts: RunFacts = {
  street: "bakery-hill", cups: 0, distance: 0, score: 0, topSpeed: 0, combo: 1, reachedCup: false, seconds: 0,
  coins: 0, smashes: 0, pads: 0, powerUps: 0, close: 0, over: 0, crushed: 0, hops: 0, saves: 0, bridges: 0, falls: 0, holes: 0, doors: 0, longestFlight: 0, crashes: 0, heat: 0, crumbs: 0,
};

describe("StartStyle", () => {
  it("pays more for a soft start, and makes it easier to steer", () => {
    const [soft, hard] = [new StartStyle(0.4), new StartStyle(1)];
    expect(hard).toMatchObject({ calm: 0, steering: 1, coinWorth: 1, rest: 1, softness: 1 });
    expect(hard.pointWorth).toBe(1);
    expect(soft.pointWorth).toBeGreaterThan(1.2);
    expect(soft.steering).toBeGreaterThan(1.2);
    expect(soft.coinWorth).toBeGreaterThan(1.4);
    expect(soft.rest).toBeLessThan(0.8);
    expect(soft.text).not.toBe(hard.text);
  });
});

describe("TimeBook", () => {
  it("keeps the best time with its splits, and says how much was won", () => {
    const book = new TimeBook();
    expect(book.add("a", { seconds: 40, splits: [9, 20, 31] })).toBe(0);
    expect(book.add("a", { seconds: 41, splits: [8, 19, 30] })).toBeNull();
    expect(book.add("a", { seconds: 38.5, splits: [9, 19, 29] })).toBeCloseTo(1.5);
    expect(new TimeBook(JSON.parse(JSON.stringify(book))).of("a")).toMatchObject({ seconds: 38.5, splits: [9, 19, 29] });
  });
});

describe("ChallengeBook", () => {
  it("has three different ones for every street", () => {
    for (const { id } of STREETS) expect(new Set(ChallengeBook.of(id).map((one) => one.id)).size, id).toBe(3);
  });

  it("counts each one once, and only on its own street", () => {
    const book = new ChallengeBook();
    const run = { ...facts, coins: 90, reachedCup: true, crashes: 1, seconds: 300 };
    expect(book.review(run).map(({ id }) => id)).toEqual(["coins"]);
    expect(book.review(run)).toEqual([]);
    expect(book.count).toBe(1);
    expect(new ChallengeBook(JSON.parse(JSON.stringify(book))).count).toBe(1);
  });
});

describe("SecretDrawer", () => {
  it("opens for strange behaviour, once", () => {
    const drawer = new SecretDrawer();
    expect(drawer.review({ ...facts, reachedCup: true, coins: 3 })).toEqual([]);
    expect(drawer.review({ ...facts, reachedCup: true }).map(({ id }) => id)).toEqual(["bun"]);
    expect(drawer.review({ ...facts, reachedCup: true })).toEqual([]);
    expect(drawer.open("tyre")).not.toBeNull();
    expect(drawer.open("nothing")).toBeNull();
    expect(new SecretDrawer(["tyre", "gone"]).count).toBe(1);
  });
});

describe("Oven", () => {
  it("burns a donut that stays in the lava, not one that rushes through", () => {
    const oven = new Oven();
    for (let t = 0; t < 0.6; t += 0.01) oven.pass(0.01, true);
    expect(oven.isBurnt).toBe(false);
    for (let t = 0; t < 2; t += 0.01) oven.pass(0.01, false);
    expect(oven.heat).toBe(0);
    for (let t = 0; t < 1.5; t += 0.01) oven.pass(0.01, true);
    expect(oven.isBurnt).toBe(true);
  });
});

describe("the streets", () => {
  it("all have a good side and a bad side", () => {
    for (const street of STREETS) {
      const traits = traitsOf(street);
      expect(traits.some(({ isGood }) => isGood), `${street.name} has something good`).toBe(true);
      expect(traits.some(({ isGood }) => !isGood), `${street.name} has something bad`).toBe(true);
      expect(traits.length, street.name).toBeLessThanOrEqual(3);
    }
  });

  it("hide one that only opens with golden crumbs", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    expect(profile.atlas.isOpen(SECRET_STREET)).toBe(false);
    for (const street of STREETS.slice(0, 4)) for (const i of [0, 1, 2]) profile.crumbs.add(street.id, i);
    expect(profile.atlas.isOpen(SECRET_STREET)).toBe(true);
  });
});

describe("AdBreaks", () => {
  const quiet = { medals: 0, medalsBefore: 0, isBest: false, time: null, opened: [], secrets: [], trip: null } as unknown as RunReport;
  const player = (runs: number, isAdFree = false) => ({ runs, isAdFree }) as PlayerProfile;
  const shown = (breaks: AdBreaks, report = quiet, seconds = 60) => Array.from({ length: 12 }, (_, i) => breaks.isDue(report, 1000 + i * seconds)).filter(Boolean).length;

  it("leaves new players alone, and everybody who paid", () => {
    expect(shown(new AdBreaks(player(3)))).toBe(0);
    expect(shown(new AdBreaks(player(50, true)))).toBe(0);
  });

  it("waits four runs and three minutes", () => {
    expect(shown(new AdBreaks(player(50)))).toBe(3);
    expect(shown(new AdBreaks(player(50)), quiet, 20)).toBe(1);
  });

  it("never spoils a record or a trip", () => {
    expect(shown(new AdBreaks(player(50)), { ...quiet, isBest: true })).toBe(0);
    expect(shown(new AdBreaks(player(50)), { ...quiet, trip: {} } as RunReport)).toBe(0);
  });

  it("stops for good after any real payment", () => {
    const profile = new PlayerProfile(MOD_CATALOGUE);
    expect(profile.isAdFree).toBe(false);
    profile.goods.keep(RemoveAds.ID);
    expect(profile.isAdFree).toBe(true);
  });
});

it("the jokes are short enough for a phone, and none is told twice in a row", () => {
  for (const [kind, pile] of Object.entries(QUIPS)) {
    let last = "";
    for (let i = 0; i < 60; i++) {
      const line = pile.pick();
      expect(line, kind).not.toBe(last);
      expect(line.length, line).toBeLessThanOrEqual(64);
      last = line;
    }
  }
});

describe("SlowMotion", () => {
  it("fades in and out, and never jumps", () => {
    const slow = new SlowMotion();
    expect(slow.pass(1 / 60)).toBe(1);
    slow.start(3);
    const paces = Array.from({ length: 300 }, () => slow.pass(1 / 60));
    paces.slice(1).forEach((pace, i) => expect(Math.abs(pace - paces[i]!)).toBeLessThan(0.05));
    expect(Math.min(...paces)).toBeCloseTo(0.38);
    expect(paces.filter((pace) => pace < 0.4).length / 60).toBeGreaterThan(2.4);
    expect(paces.at(-1)).toBe(1);
  });
});
