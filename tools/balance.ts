import { ChallengeBook, type Challenge } from "../src/game/challenges";
import type { RunFacts } from "../src/game/missions/Mission";
import { factsOf, PlayerProfile } from "../src/game/PlayerProfile";
import { Run } from "../src/game/Run";
import { RoadTrip } from "../src/game/trip/RoadTrip";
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

  roll(plan: LevelPlan, loadout: ModLoadout, skill: number, pull = 1): Run {
    const level = this.levels.get(plan) ?? new Level(plan);
    this.levels.set(plan, level);
    level.luck = this.random;
    level.reset();
    return new Bot(new Run(level, loadout.build()), skill, this.random).play(pull);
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

/** Plays road trips with random recipes, and shows how far they go. */
class Tours {
  private readonly random = seededRandom(11);

  constructor(private readonly skill: number) {}

  report(trips: number): string {
    const all = Array.from({ length: trips }, (_, i) => this.play(1000 + i * 77)).sort((a, b) => a.cups - b.cups);
    const { cups, minutes, score } = all[Math.floor(trips / 2)]!;
    return `${cups} cups in ${minutes.toFixed(1)} min, ${score} points. From ${all[0]!.cups} to ${all.at(-1)!.cups} cups`;
  }

  private play(seed: number): { cups: number; minutes: number; score: number } {
    const trip = RoadTrip.start(seed);
    let seconds = 0;
    let level = new Level(trip.stop.plan);
    while (!trip.isOver && trip.stop.number < 40) {
      level.luck = this.random;
      level.reset();
      const { spec, rules } = trip.mix();
      const run = new Bot(new Run(level, spec, rules), this.skill, this.random).play();
      seconds += run.seconds + 4;
      if (trip.book(run) !== "cup") continue;
      trip.take(trip.offer[Math.floor(this.random() * trip.offer.length)]!);
      level = new Level(trip.stop.plan);
    }
    return { cups: trip.cups, minutes: seconds / 60, score: trip.score };
  }
}

const ground = new Playground();
const all = (level: number): ModLevels => Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, level]));
/** `npm run balance -- streets`, `careers` or `trips` prints only one part. */
const wants = (part: string) => !process.argv[2] || process.argv[2] === part;

if (wants("streets")) {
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

if (wants("starts")) {
  console.log("\nA soft start against full power. All streets together, the same number of tries for each.");
  for (const [label, skill, level] of [["Beginner", 0.3, 2], ["Average player", 0.6, 5], ["Good player", 0.9, 8]] as const) {
    for (const pull of [1, 0.75, 0.5]) {
      const runs = STREETS.flatMap((plan) => Array.from({ length: 6 }, () => ground.roll(plan, new ModLoadout(MOD_CATALOGUE, all(level)), skill, pull)));
      const mean = (read: (run: Run) => number, digits = 0) => (runs.reduce((sum, run) => sum + read(run), 0) / runs.length).toFixed(digits);
      const home = runs.filter((run) => run.reachedCup);
      const seconds = home.reduce((sum, run) => sum + run.seconds, 0) / Math.max(1, home.length);
      console.log(`  ${label.padEnd(15)} pull ${String(pull).padEnd(4)}  ${mean((run) => run.progress * 100)} % of the street  ${home.length}/${runs.length} cups in ${seconds.toFixed(0)} s  ${mean((run) => run.score)} points  ${mean((run) => run.pickedCoins + run.distanceCoins)} coins  ${mean((run) => run.tally.crashes, 1)} crashes`);
    }
  }
}

if (wants("challenges")) {
  console.log("\nHow many of 16 runs meet a challenge: average player with level 5, good player with level 8.");
  for (const plan of STREETS) {
    const [average, good] = ([[0.6, 5], [0.92, 8]] as const).map(([skill, level]) =>
      Array.from({ length: 16 }, () => ground.roll(plan, new ModLoadout(MOD_CATALOGUE, all(level)), skill)).map((run) => factsOf(run, { street: plan.id })),
    ) as [RunFacts[], RunFacts[]];
    const count = (runs: RunFacts[], one: Challenge) => String(runs.filter((run) => one.isMet(run)).length).padStart(2);
    const best = Math.min(...good.filter((run) => run.reachedCup).map(({ seconds }) => seconds));
    const most = (["coins", "smashes", "close", "over", "bridges", "doors", "crushed"] as const).map((id) => {
      const sorted = good.map((run) => run[id]).sort((a, b) => a - b);
      return `${id} ${sorted[8]}-${sorted[15]}`;
    });
    console.log(`  ${plan.name.padEnd(16)} ${most.join(", ")}\n    ${ChallengeBook.of(plan.id).map((one) => `${count(average, one)}/${count(good, one)} ${one.text}`).join(" | ")} | best ${best.toFixed(1)} s`);
  }
}

if (wants("trips")) {
  console.log("\nRoad Trip, the middle one of 24:");
  for (const [label, skill] of [["Beginner", 0.3], ["Average player", 0.6], ["Good player", 0.9]] as const) console.log(`  ${label.padEnd(15)} ${new Tours(skill).report(24)}`);
}

const careers = [
  ["Good player", 0.92, false],
  ["Average player", 0.6, false],
  ["Average player who bought double coins", 0.6, true],
  ["Beginner", 0.3, false],
] as const;
for (const [label, skill, doubled] of wants("careers") ? careers : []) {
  const career = new Career(ground, skill, doubled);
  career.play(400);
  console.log(`\n${label}:\n${career.log.join("\n")}`);
}
