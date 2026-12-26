import { describe, expect, it } from "vitest";
import { PlayerProfile, type FinishedRun } from "../../src/game/PlayerProfile";
import { STREETS } from "../../src/level/streets";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { ICINGS, TOPPINGS } from "../../src/looks/catalogue";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { ShapeBench } from "../../src/mods/ShapeBench";
import { SaveReader } from "../../src/save/SaveReader";
import { DoubleCoins } from "../../src/shop/catalogue";

const DAY = "2026-12-24";
const [bakery, winter] = [STREETS[0]!, STREETS[1]!];
const tally = { coins: 0, smashes: 0, pads: 0, powerUps: 0, close: 0, over: 0, crushed: 0, hops: 0, saves: 0, bridges: 0, falls: 0, holes: 0, doors: 0, longestFlight: 0, crashes: 0, heat: 0 };
const result: FinishedRun = {
  distance: 140.7, distanceCoins: 20, pickedCoins: 5, reachedCup: false, score: 320, topSpeed: 20, tally, seconds: 20, splits: [], sheet: { bestMultiplier: 1 }, crumbs: [],
};
const newProfile = () => new PlayerProfile(MOD_CATALOGUE);

describe("PlayerProfile", () => {
  it("pays coins and remembers the best run", () => {
    const profile = newProfile();
    const start = profile.coins;
    const first = profile.finishRun(result, bakery, DAY);
    expect(first.isBest).toBe(true);
    expect(first.pay.total).toBe(25);
    expect(profile.coins).toBe(start + 25);
    expect(profile.finishRun({ ...result, score: 100 }, bakery, DAY)).toMatchObject({ isBest: false, place: 2 });
    expect(profile.scores.best(bakery.id)).toBe(320);
  });

  it("opens the next street with a bronze medal, once", () => {
    const profile = newProfile();
    expect(profile.atlas.isOpen(winter.id)).toBe(false);
    const report = profile.finishRun({ ...result, score: bakery.medals[0] }, bakery, DAY);
    expect(report).toMatchObject({ medalsBefore: 0, medals: 1 });
    expect(report.opened.map(({ id }) => id)).toEqual([winter.id, "road-trip"]);
    expect(profile.atlas.isOpen(winter.id)).toBe(true);
    expect(profile.finishRun({ ...result, score: bakery.medals[0] }, bakery, DAY).opened).toEqual([]);
  });

  it("pays the bonus of the Daily Street once a day", () => {
    const profile = newProfile();
    const daily = new DailyStreet(DAY).plan;
    expect(profile.finishRun(result, daily, DAY).pay.daily).toBe(60);
    expect(profile.finishRun(result, daily, DAY).pay.daily).toBe(0);
    expect(profile.finishRun(result, daily, "2026-12-25").pay.daily).toBe(60);
    expect(profile.finishRun(result, bakery, "2026-12-26").pay.daily).toBe(0);
  });

  it("doubles the pay after double coins were bought", () => {
    const profile = newProfile();
    new DoubleCoins().deliver(profile);
    expect(profile.finishRun(result, bakery, DAY).pay).toMatchObject({ isDoubled: true, total: 50 });
  });

  it("only sells what the player can pay for", () => {
    const profile = newProfile();
    const band = MOD_CATALOGUE[0]!;
    expect(profile.buy(band)).toBe(false);
    profile.earn(100);
    const before = profile.coins;
    expect(profile.buy(band)).toBe(true);
    expect(profile.coins).toBe(before - band.priceOf(1));
  });

  it("lets a new player buy something after a short first run", () => {
    const profile = newProfile();
    expect(profile.canBuySomething).toBe(false);
    profile.finishRun({ ...result, distance: 45, distanceCoins: 6, pickedCoins: 0 }, bakery, DAY);
    expect(profile.canBuySomething).toBe(true);
  });

  it("pays for a golden crumb once, and says when it earned a look", () => {
    const profile = newProfile();
    const find = (...crumbs: number[]) => profile.finishRun({ ...result, crumbs: crumbs.map((index) => ({ index })) }, bakery, DAY);
    expect(find(0, 2)).toMatchObject({ crumbs: { fresh: 2, found: 2 }, looks: [], pay: { crumbs: 100 } });
    expect(find(2)).toMatchObject({ crumbs: { fresh: 0, found: 2 }, pay: { crumbs: 0 } });
    expect(find(1).looks.map(({ id }) => id)).toEqual(["golddust"]);
    expect(profile.crumbs.total).toBe(3);
    expect(profile.wardrobe.nextPrize("crumbs")).toMatchObject({ count: 9, look: { id: "nuggets" } });
    const again = new PlayerProfile(MOD_CATALOGUE, SaveReader.read(JSON.stringify(profile.toSave())));
    expect([...again.crumbs.on(bakery.id)]).toEqual([0, 1, 2]);
    expect(again.crumbs.on(winter.id).size).toBe(0);
  });

  it("reads broken lists of crumbs", () => {
    const saved = SaveReader.read('{"version":2,"crumbs":{"bakery-hill":[1,"x",2.5,1],"moon-cake":"all"}}');
    expect(new PlayerProfile(MOD_CATALOGUE, saved).crumbs.total).toBe(1);
  });

  it("sells looks for coins and gives others for medals", () => {
    const profile = newProfile();
    const forCoins = ICINGS.find(({ unlock }) => unlock.by === "coins")!;
    const forMedals = TOPPINGS.find(({ unlock }) => unlock.by === "medals")!;
    expect(profile.buyLook(forCoins)).toBe(false);
    profile.earn(20000);
    expect(profile.buyLook(forCoins)).toBe(true);
    expect(profile.wardrobe.isWorn(forCoins)).toBe(true);
    expect(profile.buyLook(forCoins)).toBe(false); // not twice
    expect(profile.buyLook(forMedals)).toBe(false); // not for sale
    expect(profile.wardrobe.owns(forMedals)).toBe(false);
    for (const plan of STREETS) profile.finishRun({ ...result, score: plan.medals[2] }, plan, DAY);
    expect(profile.wardrobe.owns(forMedals)).toBe(true);
  });
});

describe("saving", () => {
  it("brings everything back", () => {
    const profile = newProfile();
    profile.finishRun({ ...result, score: 6000, reachedCup: true, tally: { ...tally, coins: 30 } }, bakery, DAY);
    profile.finishRun(result, new DailyStreet(DAY).plan, DAY);
    profile.earn(5000);
    profile.buy(MOD_CATALOGUE[0]!);
    profile.buyLook(ICINGS.find(({ unlock }) => unlock.by === "coins")!);
    new DoubleCoins().deliver(profile);
    profile.street = winter.id;
    const copy = new PlayerProfile(MOD_CATALOGUE, SaveReader.read(JSON.stringify(profile.toSave())));
    expect(copy.toSave()).toEqual(profile.toSave());
    expect(copy.hasDoubleCoins).toBe(true);
  });

  it("keeps the shape the player drew", () => {
    const profile = newProfile();
    const bench = new ShapeBench(profile.loadout.wish);
    bench.push(1, 0.1);
    profile.loadout.wish = bench.outline;
    const copy = new PlayerProfile(MOD_CATALOGUE, SaveReader.read(JSON.stringify(profile.toSave())));
    copy.loadout.wish.points.forEach((radius, i) => expect(radius).toBeCloseTo(bench.outline.points[i]!, 3));
  });

  it("reads saves from before the rolling pin, and shapes that make no sense, as a round wish", () => {
    const { shape: _, ...older } = newProfile().toSave();
    for (const shape of [undefined, [1, 2, 3], "round", Array(60).fill(9)]) {
      const profile = new PlayerProfile(MOD_CATALOGUE, SaveReader.read(JSON.stringify({ ...older, coins: 77, shape })));
      expect(profile.loadout.wish.isRound).toBe(true);
      expect(profile.coins).toBe(77);
    }
  });

  it("keeps a street open that was played before new ones came in between", () => {
    const later = STREETS[5]!;
    const profile = newProfile();
    expect(profile.atlas.isOpen(later.id)).toBe(false);
    profile.finishRun(result, later, DAY);
    expect(profile.atlas.isOpen(later.id)).toBe(true);
  });

  it("keeps the progress of the first version of the game", () => {
    const old = '{"version":1,"coins":240,"runs":9,"best":412,"mods":{"glaze":3,"band":2},"muted":true}';
    const profile = new PlayerProfile(MOD_CATALOGUE, SaveReader.read(old));
    expect(profile).toMatchObject({ coins: 240, runs: 9, muted: true, street: bakery.id });
    expect(profile.loadout.toJSON()).toMatchObject({ glaze: 3, band: 2, crust: 0 });
    expect(profile.scores.furthest(bakery.id)).toBe(412);
  });

  it("ignores broken save files", () => {
    expect(SaveReader.read("not json")).toBeNull();
    expect(SaveReader.read('{"version":7}')).toBeNull();
    expect(SaveReader.read('{"version":2,"coins":-5,"mods":null,"records":{"bakery-hill":{"top":"x"}}}')).toMatchObject({ coins: 0, mods: {}, street: "bakery-hill" });
  });
});
