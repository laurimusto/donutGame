import type { LevelPlan } from "../level/LevelPlan";
import { SECRET_STREET } from "../level/streets";
import { DailyStreet } from "../level/streets/DailyStreet";
import { EndlessStreet } from "../level/streets/EndlessStreet";
import { donutSchool } from "../level/streets/donutSchool";
import { Rivals } from "./Rivals";
import type { ScoreBook } from "./ScoreBook";
import { TripRoute } from "./trip/TripRoute";

/** A line in the list of streets. */
export interface Place {
  readonly id: string;
  readonly name: string;
}

/** All streets, and which of them are open. */
export class StreetAtlas {
  constructor(
    readonly streets: readonly LevelPlan[],
    private readonly scores: ScoreBook,
    /** Golden crumbs found so far. */
    private readonly crumbs: () => number = () => 0,
  ) {}

  /** So many golden crumbs open the secret street. */
  static readonly KEY = 12;

  /**
   * The first street is always open. A bronze medal opens the next one.
   * A street that was played once stays open, also when new ones come in between.
   */
  isOpen(street: string): boolean {
    if (street === DailyStreet.ID || street === EndlessStreet.ID || street === donutSchool.id) return true;
    if (street === SECRET_STREET) return this.crumbs() >= StreetAtlas.KEY;
    if (street === TripRoute.ID) return this.medals > 0;
    const index = this.streets.findIndex(({ id }) => id === street);
    if (index <= 0) return index === 0;
    return this.scores.best(street) > 0 || this.medalsOn(this.streets[index - 1]!) > 0;
  }

  /** Everything on the list that is open now. */
  get open(): Place[] {
    const places = [...this.streets.map(({ id, name }) => ({ id, name })), { id: TripRoute.ID, name: "Road Trip" }];
    return places.filter(({ id }) => this.isOpen(id));
  }

  find(street: string): LevelPlan | null {
    return street === donutSchool.id ? donutSchool : (this.streets.find(({ id }) => id === street) ?? null);
  }

  /** The street that a bronze medal on this one opens. */
  after(street: string): LevelPlan | null {
    const index = this.streets.findIndex(({ id }) => id === street);
    const next = this.streets[index + 1];
    return index < 0 || next?.id === SECRET_STREET ? null : (next ?? null);
  }

  /** 0 to 3. */
  medalsOn(plan: LevelPlan): number {
    return new Rivals(plan).beatenBy(this.scores.best(plan.id));
  }

  /** Medals on all streets together. The Daily Street does not count. */
  get medals(): number {
    return this.streets.reduce((sum, plan) => sum + this.medalsOn(plan), 0);
  }
}
