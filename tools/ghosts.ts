import { mkdir, writeFile } from "node:fs/promises";
import { RunTape } from "../src/game/ghosts/RunTape";
import { Rivals } from "../src/game/Rivals";
import { Run } from "../src/game/Run";
import { Level } from "../src/level/Level";
import type { LevelPlan } from "../src/level/LevelPlan";
import { STREETS } from "../src/level/streets";
import { MOD_CATALOGUE } from "../src/mods/catalogue";
import { ModLoadout } from "../src/mods/ModLoadout";
import { seededRandom } from "../src/seededRandom";
import { Bot } from "./Bot";

const FOLDER = "public/ghosts";
const MOST_RUNS = 420; // for each street
/** A run counts for a medal when its score is this close. */
const CLOSE = 0.05;
/** So many runs for each medal, to choose one that is neither very short nor very long. */
const TAKES = 9;

/** One recorded run, as it stands in the file. */
interface Recording {
  medal: string;
  score: number;
  marks: number[];
}

/** Who rolled: how far everything was upgraded, 0..10, and how well it was steered, 0..1. */
interface Driver {
  upgrades: number;
  skill: number;
}

/** All runs that came close to one medal. */
class Reel {
  readonly takes: { score: number; tape: RunTape }[] = [];
  /** In case nobody comes close enough. */
  private closest: { score: number; tape: RunTape } | null = null;
  /** Whoever came closest so far. */
  best: Driver | null = null;
  private miss = Infinity;

  constructor(
    readonly medal: string,
    private readonly wanted: number,
  ) {}

  get isFull(): boolean {
    return this.takes.length >= TAKES;
  }

  watch(run: Run, driver: Driver): void {
    const miss = Math.abs(run.score / this.wanted - 1);
    const take = { score: run.score, tape: run.tape };
    if (miss < this.miss) [this.miss, this.best, this.closest] = [miss, driver, take];
    if (miss < CLOSE && !this.isFull) this.takes.push(take);
  }

  /** The one in the middle, sorted by distance. */
  get pick(): Recording {
    const sorted = [...this.takes].sort((a, b) => a.tape.distance - b.tape.distance);
    const { score, tape } = sorted[Math.floor(sorted.length / 2)] ?? this.closest!;
    return { medal: this.medal, score, marks: tape.toJSON() };
  }
}

/** Records Bagel, Pretzel and Croissant. The bot plays each street with many donuts. */
class Recorder {
  private readonly level: Level;
  private readonly random: () => number;
  private readonly reels: Reel[];

  constructor(plan: LevelPlan) {
    this.level = new Level(plan);
    this.random = seededRandom(Math.round(plan.length));
    this.level.luck = this.random;
    this.reels = new Rivals(plan).all.map(({ medal, score }) => new Reel(medal, score));
  }

  record(): Recording[] {
    for (let n = 0; n < MOST_RUNS; n++) {
      const open = this.reels.filter((reel) => !reel.isFull);
      if (open.length === 0) break;
      const { best } = open[n % open.length]!;
      // Mostly somebody like the one who came closest, sometimes anybody.
      this.roll(best && n % 4 ? this.like(best) : { upgrades: this.random() * 10, skill: 0.25 + this.random() * 0.75 });
    }
    return this.reels.map((reel) => reel.pick);
  }

  private roll(driver: Driver): void {
    const { level, random } = this;
    level.reset();
    const spec = new ModLoadout(MOD_CATALOGUE, Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, Math.round(driver.upgrades)]))).build();
    const run = new Bot(new Run(level, spec), driver.skill, random).play();
    for (const reel of this.reels) reel.watch(run, driver);
  }

  private like({ upgrades, skill }: Driver): Driver {
    const near = (value: number, spread: number, most: number) => Math.min(most, Math.max(0, value + (this.random() * 2 - 1) * spread));
    return { upgrades: near(upgrades, 1.5, 10), skill: near(skill, 0.2, 1) };
  }
}

await mkdir(FOLDER, { recursive: true });
const wanted = process.argv.slice(2);
for (const plan of STREETS.filter(({ id }) => wanted.length === 0 || wanted.includes(id))) {
  const start = Date.now();
  const recordings = new Recorder(plan).record();
  await writeFile(`${FOLDER}/${plan.id}.json`, `${JSON.stringify(recordings)}\n`);
  const text = recordings.map(({ medal, score, marks }) => {
    const { distance, seconds } = RunTape.read(marks)!;
    return `${medal} ${score}, ${distance.toFixed(0)} m in ${seconds.toFixed(0)} s`;
  });
  console.log(`${plan.name}: ${text.join("; ")} (medals ${plan.medals.join(", ")}, ${plan.length} m), ${((Date.now() - start) / 1000).toFixed(0)} s of work`);
}
