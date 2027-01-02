import type { LevelPlan } from "../../level/LevelPlan";
import { DailyStreet } from "../../level/streets/DailyStreet";
import { ModLoadout } from "../../mods/ModLoadout";
import { thousands } from "../../numbers";
import type { Racer } from "../ghosts/Racer";
import type { RunTape } from "../ghosts/RunTape";
import type { PlayerProfile, RunReport } from "../PlayerProfile";
import { Rivals } from "../Rivals";
import type { Run } from "../Run";
import type { Bowl } from "../trip/Recipe";
import { Outing } from "./Outing";

/** In the first runs this many crashes do not end the run. */
const SPARES = 3;

/** One of the streets with medals. */
export class StreetOuting extends Outing {
  private readonly holders: Rivals;

  /** @param tapes the runs that hold bronze, silver and gold here */
  constructor(
    profile: PlayerProfile,
    plan: LevelPlan,
    private readonly tapes: readonly RunTape[] = [],
  ) {
    super(profile, plan);
    this.holders = new Rivals(plan);
  }

  get loadout(): ModLoadout {
    return this.profile.loadout;
  }

  /** The body that the player has chosen rolls here. Somebody new gets a hand with it. */
  override bake(): Bowl {
    const bowl = super.bake();
    if (this.isOwnDonut) this.profile.wardrobe.outfit.body.bake(bowl.spec);
    if (this.isOwnDonut && this.profile.newcomer.isHeld) {
      bowl.rules.staysUp = true;
      bowl.spec.crustSaves += SPARES;
      bowl.spec.crustKeeps = Math.max(0.9, bowl.spec.crustKeeps);
    }
    return bowl;
  }

  override get rivals(): Rivals {
    return this.holders;
  }

  /** Bagel, Pretzel and Croissant. Whoever has beaten them all races against the own best run. New players have the road for themselves. */
  override get racers(): readonly Racer[] {
    if (!this.profile.newcomer.isSettled) return [];
    const isFirst = this.holders.after(this.profile.scores.best(this.id)) === null;
    const own = this.ownBest;
    if (isFirst && own.length > 0) return own;
    return this.holders.all.flatMap(({ name, medal }, i) => (this.tapes[i] ? [{ name, medal, tape: this.tapes[i] }] : []));
  }

  get notes(): string {
    const best = this.profile.scores.best(this.id);
    const next = this.holders.after(best);
    const goal = next ? `${next.name}: ${thousands(next.score)}` : "You beat everyone here";
    if (!this.profile.newcomer.isSettled) return "";
    return best ? goal : this.welcome(goal);
  }

  finish(run: Run): RunReport {
    return this.book(run, DailyStreet.dayOf(new Date()));
  }

  protected book(run: Run, day: string): RunReport {
    const report = this.profile.finishRun(run, this.plan, day);
    if (report.isBest) this.profile.tapes.keep(this.id, run.tape, day);
    return report;
  }

  protected get ownBest(): readonly Racer[] {
    const tape = this.profile.tapes.of(this.id);
    return tape ? [{ name: "Your best", medal: null, tape }] : [];
  }

  /** For a street that was never played. */
  protected welcome(goal: string): string {
    return `Beat ${goal}`;
  }
}

/** The street of today, with the donut that everybody gets. */
export class DailyOuting extends StreetOuting {
  private readonly recipe: ModLoadout;

  constructor(
    profile: PlayerProfile,
    private readonly street: DailyStreet,
  ) {
    super(profile, street.plan);
    this.recipe = new ModLoadout(profile.loadout.catalogue, street.recipe);
  }

  override get place(): string {
    return `the Daily Street of ${this.street.day}`;
  }

  override get loadout(): ModLoadout {
    return this.recipe;
  }

  override finish(run: Run): RunReport {
    return this.book(run, this.street.day);
  }

  /** Its medals are only points to beat: nobody has rolled here before. */
  override get racers(): readonly Racer[] {
    return this.ownBest;
  }

  /** Whoever rolls past midnight is still on the street of yesterday. That does not count today. */
  override isForTheWorld(report: RunReport): boolean {
    return report.isBest && DailyStreet.dayOf(new Date()) === this.street.day;
  }

  protected override welcome(): string {
    return "New street, same donut for everyone";
  }
}
