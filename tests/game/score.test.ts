import { describe, expect, it } from "vitest";
import { MISSIONS } from "../../src/game/missions/catalogue";
import type { RunFacts } from "../../src/game/missions/Mission";
import { MissionBoard } from "../../src/game/missions/MissionBoard";
import { Rivals } from "../../src/game/Rivals";
import { ScoreBook } from "../../src/game/ScoreBook";
import { ScoreSheet } from "../../src/game/ScoreSheet";

describe("ScoreSheet", () => {
  it("multiplies feats that follow each other quickly", () => {
    const sheet = new ScoreSheet();
    const points = Array.from({ length: 12 }, () => sheet.award("coin"));
    expect(points.slice(0, 3)).toEqual([10, 10, 10]);
    expect(points[3]).toBe(20);
    expect(points[9]).toBe(30);
    expect(sheet.multiplier).toBe(3);
    expect(sheet.featPoints).toBe(points.reduce((a, b) => a + b));
  });

  it("ends the combo when nothing happens, but remembers the best one", () => {
    const sheet = new ScoreSheet();
    for (let i = 0; i < 5; i++) sheet.award("smash");
    sheet.pass(1);
    expect(sheet.multiplier).toBe(2);
    expect(sheet.comboLeft).toBeCloseTo(1.4 / 2.4, 5);
    sheet.pass(2);
    expect(sheet.multiplier).toBe(1);
    expect(sheet.bestMultiplier).toBe(2);
  });

  it("pays more for a fast run to the coffee", () => {
    expect(new ScoreSheet().reachCup(1000, 60)).toBeGreaterThan(new ScoreSheet().reachCup(1000, 90));
    expect(new ScoreSheet().reachCup(1000, 500)).toBe(1000);
  });
});

describe("ScoreBook", () => {
  const entry = (score: number, day = "2026-12-24") => ({ score, distance: 100, day });

  it("keeps the five best runs of a street", () => {
    const book = new ScoreBook();
    const places = [300, 100, 500, 200, 400, 50, 600].map((score) => book.add("bakery-hill", entry(score)));
    expect(places).toEqual([1, 2, 1, 3, 2, null, 1]);
    expect(book.top("bakery-hill").map(({ score }) => score)).toEqual([600, 500, 400, 300, 200]);
    expect(book.best("winter-market")).toBe(0);
  });

  it("empties the Daily Street on a new day", () => {
    const book = new ScoreBook();
    book.add("daily", entry(900, "2026-12-23"));
    book.keepOnly("daily", "2026-12-23");
    expect(book.best("daily")).toBe(900);
    book.keepOnly("daily", "2026-12-24");
    expect(book.best("daily")).toBe(0);
  });
});

describe("Rivals", () => {
  const rivals = new Rivals({ medals: [900, 5000, 15000] });

  it("gives a medal for each pastry that is beaten", () => {
    expect([0, 900, 4999, 5000, 99999].map((score) => rivals.beatenBy(score))).toEqual([0, 1, 1, 2, 3]);
    expect(rivals.after(900)!.name).toBe("Pretzel");
    expect(rivals.after(15000)).toBeNull();
  });

  it("puts the player's runs and the rivals into one list", () => {
    const board = rivals.board([{ score: 6000, distance: 1, day: "" }, { score: 900, distance: 1, day: "" }]);
    expect(board.map(({ name }) => name)).toEqual(["Croissant", "You", "Pretzel", "You", "Bagel"]);
    expect(board.map(({ place }) => place)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("missions", () => {
  const facts: RunFacts = {
    street: "bakery-hill", cups: 0, distance: 0, score: 0, topSpeed: 0, combo: 1, reachedCup: false,
    coins: 0, smashes: 0, pads: 0, powerUps: 0, close: 0, over: 0, crushed: 0, hops: 0, saves: 0, longestFlight: 0,
  };
  const everything: RunFacts = {
    ...facts, distance: 1e4, score: 1e6, topSpeed: 1e3, combo: 5, reachedCup: true,
    coins: 1e4, smashes: 1e4, pads: 1e3, powerUps: 1e3, close: 1e3, over: 1e3, crushed: 1e3, hops: 1e3, saves: 1e3, longestFlight: 60,
  };

  it("opens three at a time, never the same one twice, and every one can be done", () => {
    const board = new MissionBoard(MISSIONS);
    const seen = new Set<string>();
    const streets = [facts.street, "winter-market", "harbour-run", "farm-road", "night-fair", "daily"];
    for (let round = 0; round < 40 && board.open.length > 0; round++) {
      expect(board.open.length).toBeLessThanOrEqual(3);
      for (const { id } of streets.flatMap((street) => board.review({ ...everything, street }))) {
        expect(seen.has(id)).toBe(false);
        seen.add(id);
      }
    }
    expect(seen.size).toBe(MISSIONS.length);
  });

  it("does nothing for a run without anything special", () => {
    expect(new MissionBoard(MISSIONS).review(facts)).toEqual([]);
  });
});
