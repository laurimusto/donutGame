import { PlayerProfile } from "../src/game/PlayerProfile";
import { Run } from "../src/game/Run";
import { Level } from "../src/level/Level";
import type { LevelPlan } from "../src/level/LevelPlan";
import { STREETS } from "../src/level/streets";
import { DailyStreet } from "../src/level/streets/DailyStreet";
import { MOD_CATALOGUE } from "../src/mods/catalogue";
import { ModLoadout, type ModLevels } from "../src/mods/ModLoadout";
import { seededRandom } from "../src/seededRandom";
import { DoubleCoins } from "../src/shop/catalogue";
import { Bot } from "./Bot";

/** Keeps built streets, because building one takes longer than reusing it. */
class Playground {
  private readonly levels = new Map<LevelPlan, Level>();
  private readonly random = seededRandom(7);

  roll(plan: LevelPlan, loadout: ModLoadout, skill: number): Run {
    const level = this.levels.get(plan) ?? new Level(plan);
    this.levels.set(plan, level);
    level.reset();
    return new Bot(new Run(level, loadout.build()), skill, this.random).play();
  }

  average(plan: LevelPlan, mods: ModLevels, skill: number, tries = 5): { metres: number; score: number; cups: number } {
    const runs = Array.from({ length: tries }, () => this.roll(plan, new ModLoadout(MOD_CATALOGUE, mods), skill));
    const mean = (read: (run: Run) => number) => Math.round(runs.reduce((sum, run) => sum + read(run), 0) / tries);
    return { metres: mean((run) => run.distance), score: mean((run) => run.score), cups: runs.filter((run) => run.reachedCup).length };
  }
}

/** A made-up player who starts from zero and always takes the next open street. */
class Career {
  readonly profile = new PlayerProfile(MOD_CATALOGUE);
  readonly log: string[] = [];
  private seconds = 0;
  private triesHere = 0;

  constructor(
    private readonly ground: Playground,
    private readonly skill: number,
    doubleCoins: boolean,
  ) {
    if (doubleCoins) this.profile.goods.keep(DoubleCoins.ID);
  }

  play(runs: number): void {
    for (let n = 1; n <= runs && this.profile.atlas.medals < STREETS.length * 3; n++) {
      const plan = this.nextStreet();
      const run = this.ground.roll(plan, this.profile.loadout, this.skill);
      this.seconds += run.seconds + 12; // looking at the result and shopping
      const report = this.profile.finishRun(run, plan, "2026-12-24");
      if (report.medals > report.medalsBefore) {
        this.note(n, `${["", "bronze", "silver", "gold"][report.medals]} on ${plan.name} with ${report.score}`);
      }
      this.goShopping();
    }
    this.note(runs, `end: ${this.profile.atlas.medals} medals, upgrades ${Object.values(this.profile.loadout.toJSON()).join(" ")}, ${this.profile.missions.doneCount} missions, ${this.profile.coins} coins left`);
  }

  /** Mostly the newest street. After three tries, one run on an older one for the missing medal. */
  private nextStreet(): LevelPlan {
    const { atlas } = this.profile;
    const open = STREETS.filter((plan) => atlas.isOpen(plan.id) && atlas.medalsOn(plan) < 3);
    this.triesHere = (this.triesHere + 1) % 4;
    return (this.triesHere === 0 ? open[0] : open.at(-1)) ?? STREETS.at(-1)!;
  }

  private goShopping(): void {
    const { profile } = this;
    while (profile.canBuySomething) {
      const affordable = MOD_CATALOGUE.filter((mod) => profile.canBuy(mod));
      profile.buy(affordable.sort((a, b) => profile.loadout.levelOf(a) - profile.loadout.levelOf(b))[0]!);
    }
  }

  private note(run: number, text: string): void {
    this.log.push(`  run ${String(run).padStart(3)}  ${String(Math.round(this.seconds / 60)).padStart(3)} min  ${text}`);
  }
}

const ground = new Playground();
const all = (level: number): ModLevels => Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, level]));

/** `npm run balance -- careers` leaves out the tables and only plays the careers. */
if (process.argv[2] !== "careers") {
  console.log("Metres (cups out of 5) and score, when all upgrades have the same level. Good player.");
  for (const plan of STREETS) {
    console.log(`\n${plan.name}, ${plan.length} m, medals at ${plan.medals.join(", ")}`);
    for (const n of [0, 2, 4, 6, 8, 10]) {
      const { metres, score, cups } = ground.average(plan, all(n), 0.9, 4);
      console.log(`  level ${n}  ${String(metres).padStart(5)} m  ${cups} cups  ${String(score).padStart(6)} points`);
    }
  }
  
  console.log("\nWhat one upgrade is worth: three levels more, starting from level 2 everywhere. Average share of the street.");
  const share = (mods: ModLevels) =>
    Math.round((STREETS.reduce((sum, plan) => sum + ground.average(plan, mods, 0.9, 4).metres / plan.length, 0) / STREETS.length) * 100);
  console.log(`  nothing more       ${share(all(2))} %`);
  for (const { id, title } of MOD_CATALOGUE) console.log(`  ${title.padEnd(18)} ${share({ ...all(2), [id]: 5 })} %`);
  
  console.log("\nDaily Street, next 30 days, good player, best of 3:");
  const start = Date.now();
  const results = Array.from({ length: 30 }, (_, day) => {
    const { plan, recipe } = new DailyStreet(DailyStreet.dayOf(new Date(start + day * 864e5)));
    return Math.max(...[1, 2, 3].map(() => ground.roll(plan, new ModLoadout(MOD_CATALOGUE, recipe), 0.92).score));
  });
  console.log(`  ${results.join(" ")}`);
}

for (const [label, skill, doubled] of [
  ["Good player", 0.92, false],
  ["Average player", 0.6, false],
  ["Average player who bought double coins", 0.6, true],
  ["Beginner", 0.3, false],
] as const) {
  const career = new Career(ground, skill, doubled);
  career.play(400);
  console.log(`\n${label}:\n${career.log.join("\n")}`);
}
