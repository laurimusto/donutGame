import type { LevelPlan } from "../../level/LevelPlan";
import { DailyStreet } from "../../level/streets/DailyStreet";
import { ModLoadout } from "../../mods/ModLoadout";
import { thousands } from "../../numbers";
import type { PlayerProfile, RunReport } from "../PlayerProfile";
import { Rivals } from "../Rivals";
import type { Run } from "../Run";
import { Outing } from "./Outing";

/** One of the streets with medals. */
export class StreetOuting extends Outing {
  private readonly holders: Rivals;

  constructor(profile: PlayerProfile, plan: LevelPlan) {
    super(profile, plan);
    this.holders = new Rivals(plan);
  }

  get loadout(): ModLoadout {
    return this.profile.loadout;
  }

  override get rivals(): Rivals {
    return this.holders;
  }

  get notes(): string {
    const best = this.profile.scores.best(this.id);
    const next = this.holders.after(best);
    const goal = next ? `${next.name}: ${thousands(next.score)}` : "You beat everyone here";
    return best ? `You: ${thousands(best)}\n${goal}` : this.welcome(goal);
  }

  finish(run: Run): RunReport {
    return this.profile.finishRun(run, this.plan, DailyStreet.dayOf(new Date()));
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
    return this.profile.finishRun(run, this.plan, this.street.day);
  }

  /** Whoever rolls past midnight is still on the street of yesterday. That does not count today. */
  override isForTheWorld(report: RunReport): boolean {
    return report.isBest && DailyStreet.dayOf(new Date()) === this.street.day;
  }

  protected override welcome(): string {
    return "New street, same donut for everyone";
  }
}
