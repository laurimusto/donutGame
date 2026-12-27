import { Run } from "../src/game/Run";
import { Level } from "../src/level/Level";
import { EndlessStreet } from "../src/level/streets/EndlessStreet";
import { MOD_CATALOGUE } from "../src/mods/catalogue";
import { ModLoadout } from "../src/mods/ModLoadout";
import { seededRandom } from "../src/seededRandom";
import { Bot } from "./Bot";

/** How far do players of different strength get in the endless run? `npm run endless -- 8` tries eight each. */
const tries = Number(process.argv[2] ?? 6);
for (const [name, level, skill] of [["Beginner", 1, 0.4], ["Average", 5, 0.7], ["Good", 8, 0.92], ["Best", 15, 1]] as const) {
  const runs = Array.from({ length: tries }, (_, i) => {
    const journey = new EndlessStreet(100 + i * 37);
    const random = seededRandom(i + 1);
    const spec = new ModLoadout(MOD_CATALOGUE, Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, level]))).build();
    const street = (world: number) => {
      const built = new Level(journey.world(world));
      built.luck = random;
      built.reset();
      return built;
    };
    const run = new Run(street(1), spec);
    let world = 1;
    let bot = new Bot(run, skill, random);
    run.hold(1, 0);
    run.release();
    for (let t = 0; t < 3000 && run.phase !== "over" && !run.reachedCup; t += 1 / 60) {
      bot.think(1 / 60);
      run.advance(1 / 60);
      if (!run.isInTunnel) continue;
      run.goOn(street(++world));
      bot = new Bot(run, skill, random);
    }
    return { run, end: run.reachedCup ? "CUP" : run.isShredded ? "shredded" : run.endedByCrash ? "crash" : "stopped" };
  }).sort((a, b) => a.run.distance - b.run.distance);
  console.log(`${name.padEnd(9)} ${runs.map(({ run, end }) => `${Math.round(run.distance)} m ${Math.round(run.seconds)} s ${end}`).join(" | ")}`);
}
