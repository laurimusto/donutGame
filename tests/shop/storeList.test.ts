import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { STREETS } from "../../src/level/streets";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { GameCenterLeaderboard } from "../../src/platform/Leaderboard";
import { PRODUCTS } from "../../src/shop/catalogue";

const readme = readFileSync("README.md", "utf8");

it("the README lists every product with its price and its type", () => {
  for (const { id, title, plannedPrice, isPermanent } of PRODUCTS) {
    expect(readme).toContain(`| ${title} | ${isPermanent ? "Non-Consumable" : "Consumable"} | €${plannedPrice} | \`${id}\` |`);
  }
});

it("the README lists a leaderboard for every street", () => {
  for (const street of [DailyStreet.ID, ...STREETS.map(({ id }) => id)]) expect(readme).toContain(`\`${GameCenterLeaderboard.idOf(street)}\``);
});
