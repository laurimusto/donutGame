import { PlayerProfile } from "../src/game/PlayerProfile";
import { Run } from "../src/game/Run";
import { bakeryHill } from "../src/level/bakeryHill";
import { Level } from "../src/level/Level";
import { MOD_CATALOGUE } from "../src/mods/catalogue";
import { ModLoadout } from "../src/mods/ModLoadout";
import { Bot } from "./Bot";

/** Repeatable random numbers (mulberry32), so every report is the same. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Plays the game from zero, buys mods, and prints how the progress feels. */
const level = new Level(bakeryHill);
const random = seeded(7);

const roll = (loadout: ModLoadout, skill: number) => {
  level.reset();
  return new Bot(new Run(level, loadout.build()), skill, random).play();
};

const row = (name: string, run: Run) =>
  console.log(`  ${name.padEnd(18)} ${run.distance.toFixed(0).padStart(5)} m   top ${(run.topSpeed * 3.6).toFixed(0)} km/h`);

console.log("One mod at a time, good player:");
row("no mods", roll(new ModLoadout(MOD_CATALOGUE), 1));
for (const mod of MOD_CATALOGUE) {
  for (const n of [3, mod.maxLevel]) row(`${mod.title} ${n}`, roll(new ModLoadout(MOD_CATALOGUE, { [mod.id]: n }), 1));
}
console.log("\nAll mods at the same level:");
for (let n = 1; n <= 8; n++) {
  const levels = Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, n]));
  row(`level ${n}`, roll(new ModLoadout(MOD_CATALOGUE, levels), 1));
}

for (const [label, skill] of [["good player", 1], ["average player", 0.6], ["beginner", 0.25]] as const) {
  const profile = new PlayerProfile(MOD_CATALOGUE);
  const { loadout } = profile;
  const log: string[] = [];
  for (let n = 1; n <= 60; n++) {
    const run = roll(loadout, skill);
    profile.finishRun(run);
    log.push(run.distance.toFixed(0));
    if (run.reachedCup) break;
    while (profile.canBuySomething) {
      const affordable = MOD_CATALOGUE.filter((mod) => profile.canBuy(mod));
      profile.buy(affordable.sort((a, b) => loadout.levelOf(a) - loadout.levelOf(b))[0]!);
    }
  }
  console.log(`\n${label}: ${log.length} runs\n  ${log.join(" ")}`);
  console.log(`  mods at the end: ${JSON.stringify(loadout.toJSON())}`);
}
