import type { LevelPlan } from "../../level/LevelPlan";
import type { ModLoadout } from "../../mods/ModLoadout";
import type { Game } from "../Game";
import type { GameState } from "../GameState";
import type { Racer } from "../ghosts/Racer";
import { HouseRules } from "../HouseRules";
import type { PlayerProfile, RunReport } from "../PlayerProfile";
import type { Rivals } from "../Rivals";
import type { Run } from "../Run";
import { AimState } from "../states/AimState";
import { ResultState } from "../states/ResultState";
import { StreetsState } from "../states/sheets";
import type { Bowl, Recipe } from "../trip/Recipe";

/** A score to pass while the donut rolls. */
export interface Target {
  /** What stands behind "120 to", such as "Bagel". */
  readonly name: string;
  readonly score: number;
  /** What to call out when it is passed. */
  readonly cheer: string;
}

/**
 * What the player is out for: a street of the list, the street of today, or a
 * road trip. It knows which donut rolls there and what a run is worth (Strategy).
 */
export abstract class Outing {
  constructor(
    protected readonly profile: PlayerProfile,
    readonly plan: LevelPlan,
  ) {}

  /** Which highscore list the points go to. */
  get id(): string {
    return this.plan.id;
  }

  /** The big name on the title screen. */
  get title(): string {
    return this.plan.name;
  }

  /** The name in a message to a friend. */
  get place(): string {
    return this.title;
  }

  /** One or two short lines under the title. */
  abstract get notes(): string;

  /** Upgrades of the donut that rolls here. */
  abstract get loadout(): ModLoadout;

  /** The player's own donut rolls here, so an upgrade helps. */
  get isOwnDonut(): boolean {
    return this.loadout === this.profile.loadout;
  }

  /** The pastries that hold the medals here, or null where there are none. */
  get rivals(): Rivals | null {
    return null;
  }

  /** Who rolls next to the player. */
  get racers(): readonly Racer[] {
    return [];
  }

  /** Scores to pass on the way, lowest first. */
  get targets(): readonly Target[] {
    const best = this.profile.scores.best(this.id);
    const rivals = this.rivals?.all.map(({ name, score }) => ({ name, score, cheer: `You passed ${name}!` })) ?? [];
    const own = best > 0 ? [{ name: "your best", score: best + 1, cheer: "New best!" }] : [];
    return [...rivals, ...own].sort((a, b) => a.score - b.score);
  }

  /** Donuts left in the box, or null where you can try as often as you like. */
  get donuts(): number | null {
    return null;
  }

  /** Recipes in the dough, for a road trip. */
  get recipes(): readonly { recipe: Recipe; count: number }[] {
    return [];
  }

  /** Where the best run so far ended, m. 0 = show nothing. */
  get furthest(): number {
    return this.profile.scores.furthest(this.id);
  }

  /** The donut and the rules for the next run. */
  bake(): Bowl {
    return { spec: this.loadout.build(), rules: new HouseRules() };
  }

  /** Books a finished run. */
  abstract finish(run: Run): RunReport;

  /** Worth a place on the online list? */
  isForTheWorld(report: RunReport): boolean {
    return report.isBest;
  }

  /** The screen where the next run starts. */
  begin(game: Game): GameState {
    return new AimState(game);
  }

  /** The screen after a run. */
  next(game: Game, run: Run): GameState {
    return new ResultState(game, run);
  }

  /** The screen behind the title: where to go from here. */
  overview(game: Game): GameState {
    return new StreetsState(game);
  }
}
