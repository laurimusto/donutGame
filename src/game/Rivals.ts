import type { LevelPlan } from "../level/LevelPlan";
import type { ScoreEntry } from "./ScoreBook";

export type Medal = "bronze" | "silver" | "gold";

/** Three pastries hold the medals. They are part of the game, not real players. */
export interface Rival {
  name: string;
  medal: Medal;
  score: number;
}

export interface BoardRow {
  place: number;
  name: string;
  score: number;
  medal: Medal | null;
  isPlayer: boolean;
}

const HOLDERS: readonly { name: string; medal: Medal }[] = [
  { name: "Bagel", medal: "bronze" },
  { name: "Pretzel", medal: "silver" },
  { name: "Croissant", medal: "gold" },
];

/** The highscore list of one street: three rivals and the player's best runs. */
export class Rivals {
  readonly all: readonly Rival[];

  constructor(plan: Pick<LevelPlan, "medals">) {
    this.all = HOLDERS.map((holder, i) => ({ ...holder, score: plan.medals[i]! }));
  }

  /** How many medals a score is worth, 0 to 3. */
  beatenBy(score: number): number {
    return this.all.filter((rival) => score >= rival.score).length;
  }

  medalFor(score: number): Medal | null {
    return this.all[this.beatenBy(score) - 1]?.medal ?? null;
  }

  /** The next one to beat, or null when the player has them all. */
  after(score: number): Rival | null {
    return this.all[this.beatenBy(score)] ?? null;
  }

  board(own: readonly ScoreEntry[]): BoardRow[] {
    const rows = [
      ...own.map(({ score }) => ({ name: "You", score, medal: null, isPlayer: true })),
      ...this.all.map(({ name, score, medal }) => ({ name, score, medal, isPlayer: false })),
    ];
    rows.sort((a, b) => b.score - a.score || Number(b.isPlayer) - Number(a.isPlayer));
    return rows.map((row, i) => ({ place: i + 1, ...row }));
  }
}
