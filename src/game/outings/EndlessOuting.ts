import type { LevelPlan } from "../../level/LevelPlan";
import { DailyStreet } from "../../level/streets/DailyStreet";
import { thousands } from "../../numbers";
import type { ModLoadout } from "../../mods/ModLoadout";
import type { PlayerProfile, RunReport } from "../PlayerProfile";
import type { Run } from "../Run";
import type { Bowl } from "../trip/Recipe";
import { Outing } from "./Outing";

/** A street that nobody has seen before, with the player's own donut. It has no goal, only a record. */
export class EndlessOuting extends Outing {
  constructor(profile: PlayerProfile, plan: LevelPlan) {
    super(profile, plan);
  }

  get notes(): string {
    const { scores } = this.profile;
    const best = scores.best(this.id);
    return best ? `Best ${thousands(best)}\n${thousands(scores.furthest(this.id))} m` : "New street every time\nRoll until you drop";
  }

  get loadout(): ModLoadout {
    return this.profile.loadout;
  }

  override bake(): Bowl {
    const bowl = super.bake();
    this.profile.wardrobe.outfit.body.bake(bowl.spec);
    return bowl;
  }

  finish(run: Run): RunReport {
    return this.profile.finishEndless(run, DailyStreet.dayOf(new Date()));
  }
}
