import type { RunFacts } from "./missions/Mission";

/** One of three small goals that belong to one street. */
export interface Challenge {
  readonly id: string;
  /** What to do, short enough for the list of streets. */
  readonly text: string;
  isMet(run: RunFacts): boolean;
}

const inTime = (seconds: number): Challenge => ({ id: "time", text: `Coffee in ${seconds} s`, isMet: (run) => run.reachedCup && run.seconds <= seconds });
const clean: Challenge = { id: "clean", text: "Coffee without a crash", isMet: (run) => run.reachedCup && run.crashes === 0 };
const coins = (count: number): Challenge => ({ id: "coins", text: `Pick up ${count} coins`, isMet: (run) => run.coins >= count });
const smash = (count: number): Challenge => ({ id: "smash", text: `Knock over ${count} things`, isMet: (run) => run.smashes >= count });
const bridges = (count: number): Challenge => ({ id: "bridges", text: `Cross ${count} bridges`, isMet: (run) => run.bridges >= count });
const close = (count: number): Challenge => ({ id: "close", text: `Pass ${count} things closely`, isMet: (run) => run.close >= count });
const over = (count: number): Challenge => ({ id: "over", text: `Jump over ${count} parked things`, isMet: (run) => run.over >= count });
const air = (seconds: number): Challenge => ({ id: "air", text: `Fly for ${seconds} s`, isMet: (run) => run.longestFlight >= seconds });
const cool: Challenge = { id: "cool", text: "Coffee without touching lava", isMet: (run) => run.reachedCup && run.heat === 0 };
const crush = (count: number): Challenge => ({ id: "crush", text: `Flatten ${count} things`, isMet: (run) => run.crushed >= count });
const doors = (count: number): Challenge => ({ id: "doors", text: `Go through ${count} lucky doors`, isMet: (run) => run.doors >= count });

/** Three for each street. The first two fit to what is special there, the last one is a race. */
const CHALLENGES: Readonly<Record<string, readonly Challenge[]>> = {
  "bakery-hill": [coins(60), clean, inTime(42)],
  "winter-market": [smash(6), doors(2), inTime(75)],
  "candy-forest": [coins(110), over(2), inTime(78)],
  "donut-beach": [bridges(2), smash(6), inTime(78)],
  "harbour-run": [over(3), air(1.6), inTime(98)],
  "toy-room": [smash(18), over(2), inTime(105)],
  "cloud-nine": [air(2.2), bridges(3), inTime(115)],
  "neon-arcade": [close(9), crush(2), inTime(120)],
  "cinnamon-canyon": [close(8), bridges(2), inTime(98)],
  "farm-road": [smash(12), clean, inTime(112)],
  "foggy-moor": [close(8), coins(120), inTime(102)],
  "rainy-avenue": [close(9), bridges(3), inTime(108)],
  "night-fair": [coins(160), crush(2), inTime(120)],
  "frozen-lake": [close(8), bridges(2), inTime(108)],
  "lava-cake-peak": [cool, over(3), inTime(130)],
  "moon-cake": [air(3), crush(2), inTime(125)],
  "midnight-fridge": [over(3), coins(170), inTime(112)],
};

export const CHALLENGE_REWARD = 120; // coins

/** The challenges of every street, and which ones are met. */
export class ChallengeBook {
  private readonly met: Map<string, Set<string>>;

  constructor(saved: Record<string, string[]> = {}) {
    this.met = new Map(Object.entries(saved).map(([street, ids]) => [street, new Set(ids)]));
  }

  static of(street: string): readonly Challenge[] {
    return CHALLENGES[street] ?? [];
  }

  isMet(street: string, { id }: Challenge): boolean {
    return this.met.get(street)?.has(id) ?? false;
  }

  /** On all streets together. */
  get count(): number {
    return [...this.met.values()].reduce((sum, ids) => sum + ids.size, 0);
  }

  /** Looks at a run and returns what it has met for the first time. */
  review(run: RunFacts): Challenge[] {
    const fresh = ChallengeBook.of(run.street).filter((challenge) => !this.isMet(run.street, challenge) && challenge.isMet(run));
    if (fresh.length === 0) return [];
    const ids = this.met.get(run.street) ?? new Set();
    for (const { id } of fresh) ids.add(id);
    this.met.set(run.street, ids);
    return fresh;
  }

  toJSON(): Record<string, string[]> {
    return Object.fromEntries([...this.met].map(([street, ids]) => [street, [...ids]]));
  }
}
