import { DailyStreet } from "../../level/streets/DailyStreet";
import type { ModLoadout } from "../../mods/ModLoadout";
import type { Game } from "../Game";
import type { GameState } from "../GameState";
import type { PlayerProfile, RunReport } from "../PlayerProfile";
import type { Run } from "../Run";
import { ChoiceState } from "../states/ChoiceState";
import { TripState } from "../states/sheets";
import type { Bowl } from "../trip/Recipe";
import { RoadTrip } from "../trip/RoadTrip";
import { Outing } from "./Outing";

/** The street where the road trip is now. */
export class TripOuting extends Outing {
  constructor(
    profile: PlayerProfile,
    readonly trip: RoadTrip,
  ) {
    super(profile, trip.stop.plan);
  }

  override get place(): string {
    return "a Road Trip";
  }

  get notes(): string {
    const { twist } = this.trip.stop;
    return `${twist.title}\n${twist.text}`;
  }

  get loadout(): ModLoadout {
    return RoadTrip.LOADOUT;
  }

  override get donuts(): number {
    return this.trip.donuts;
  }

  override get recipes(): RoadTrip["recipes"] {
    return this.trip.recipes;
  }

  /** The list keeps cups for a trip, not metres. */
  override get furthest(): number {
    return 0;
  }

  override bake(): Bowl {
    return this.trip.mix();
  }

  finish(run: Run): RunReport {
    return this.profile.finishStop(run, this.trip, DailyStreet.dayOf(new Date()));
  }

  override begin(game: Game): GameState {
    if (this.trip.isOver) return new TripState(game);
    return this.trip.isChoosing ? new ChoiceState(game) : super.begin(game);
  }

  override next(game: Game, run: Run): GameState {
    return run.reachedCup ? new ChoiceState(game, run) : super.next(game, run);
  }

  override overview(game: Game): GameState {
    return new TripState(game);
  }
}
