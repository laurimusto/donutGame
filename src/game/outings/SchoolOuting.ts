import type { LevelPlan } from "../../level/LevelPlan";
import { ModLoadout } from "../../mods/ModLoadout";
import type { Bowl } from "../trip/Recipe";
import type { PlayerProfile, RunReport } from "../PlayerProfile";
import type { Run } from "../Run";
import { Outing, type Target } from "./Outing";

/** The donut of the school is already round. The player's own one is not. */
const SCHOOL_DONUT = { pin: 7, band: 2, studs: 4, jelly: 2 };

const SLOWEST = 10; // m/s

/** The first street. It teaches, and it does not count. */
export class SchoolOuting extends Outing {
  static readonly ID = "school";
  private readonly schoolDonut: ModLoadout;

  constructor(profile: PlayerProfile, plan: LevelPlan) {
    super(profile, plan);
    this.schoolDonut = new ModLoadout(profile.loadout.catalogue, SCHOOL_DONUT);
  }

  get loadout(): ModLoadout {
    return this.schoolDonut;
  }

  get notes(): string {
    return this.isDone ? "You know all this already" : "One minute, no homework";
  }

  get isDone(): boolean {
    return this.profile.lessons.knows(SchoolOuting.ID);
  }

  override get targets(): readonly Target[] {
    return [];
  }

  override get furthest(): number {
    return 0;
  }

  /** Whatever the pull was like, everybody steers well here, and nobody gets stuck. */
  override bake(): Bowl {
    const bowl = super.bake();
    bowl.spec.steering *= 1.15;
    bowl.rules.helpBelow = SLOWEST;
    bowl.rules.staysUp = true;
    return bowl;
  }

  finish(run: Run): RunReport {
    return this.profile.finishSchool(run);
  }

  override isForTheWorld(): boolean {
    return false;
  }
}
