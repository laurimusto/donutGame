import { MOD_CATALOGUE } from "../../mods/catalogue";
import { ModLoadout } from "../../mods/ModLoadout";
import { seededRandom } from "../../seededRandom";
import { HouseRules } from "../HouseRules";
import type { Run } from "../Run";
import type { Bowl, Recipe } from "./Recipe";
import { RECIPES } from "./recipes";
import { TripRoute, type TripStop } from "./TripRoute";

export interface TripSave {
  seed: number;
  stop: number;
  donuts: number;
  /** Points of the streets that are done. */
  banked: number;
  /** Best run on the street of now. */
  here: number;
  /** Ids of the recipes, in the order they were taken. */
  taken: string[];
  isChoosing: boolean;
}

/** What a run did to the trip. */
export type TripOutcome = "cup" | "again" | "over";

const CHOICES = 3;
const MOST_DONUTS = 5;
/** Everybody leaves with this donut. Upgrades and money cannot change it. */
const TRIP_DONUT = { pin: 6, band: 3, posts: 3, runway: 2, studs: 4, glaze: 3, crust: 3, jelly: 2, dough: 3, honey: 3, fizz: 2 };
/** Old dough rolls worse, and it gets old faster and faster: resistance on the road and in the air. */
const staleness = (streets: number): number => 1 + 0.03 * streets + 0.015 * streets ** 2;

/**
 * Street after street, until all donuts are gone. After every cup the player
 * takes one of three recipes along, so every trip rolls differently.
 */
export class RoadTrip {
  static readonly DONUTS = 3;
  static readonly LOADOUT = new ModLoadout(MOD_CATALOGUE, TRIP_DONUT);

  private readonly route: TripRoute;
  private stopNow: TripStop;
  private donutsLeft: number;
  private banked: number;
  private here: number;
  private readonly taken: Recipe[];
  private choosing: boolean;

  constructor(saved: TripSave) {
    this.route = new TripRoute(saved.seed);
    this.stopNow = this.route.stopAt(Math.max(1, saved.stop));
    this.donutsLeft = saved.donuts;
    this.banked = saved.banked;
    this.here = saved.here;
    this.taken = saved.taken.flatMap((id) => RECIPES.find((recipe) => recipe.id === id) ?? []);
    this.choosing = saved.isChoosing;
  }

  static start(seed: number): RoadTrip {
    return new RoadTrip({ seed, stop: 1, donuts: RoadTrip.DONUTS, banked: 0, here: 0, taken: [], isChoosing: false });
  }

  get stop(): TripStop {
    return this.stopNow;
  }

  /** Cups reached so far. */
  get cups(): number {
    return this.stopNow.number - (this.choosing ? 0 : 1);
  }

  get donuts(): number {
    return this.donutsLeft;
  }

  get isOver(): boolean {
    return this.donutsLeft <= 0;
  }

  /** The cup is reached, and the player still has to take a recipe. */
  get isChoosing(): boolean {
    return this.choosing;
  }

  /** On every street, the best run counts. */
  get score(): number {
    return this.banked + this.here;
  }

  /** Each recipe once, with how often it was taken. */
  get recipes(): { recipe: Recipe; count: number }[] {
    return [...new Set(this.taken)].map((recipe) => ({ recipe, count: this.countOf(recipe) }));
  }

  /** What waits after this street. */
  get next(): ReturnType<TripRoute["preview"]> {
    return this.route.preview(this.stopNow.number + 1);
  }

  /** The donut of the trip, with all recipes, its age, and the twist of this street. */
  mix(): Bowl {
    const bowl: Bowl = { spec: RoadTrip.LOADOUT.build(), rules: new HouseRules() };
    for (const recipe of this.taken) recipe.mixInto(bowl);
    const age = staleness(this.stopNow.number - 1);
    bowl.spec.rollingResistance *= age;
    bowl.spec.dragCoefficient *= age;
    this.stopNow.twist.season(bowl);
    return bowl;
  }

  /** Writes a finished run down. */
  book(run: Pick<Run, "score" | "reachedCup">): TripOutcome {
    this.here = Math.max(this.here, run.score);
    if (run.reachedCup) {
      this.choosing = true;
      return "cup";
    }
    this.donutsLeft--;
    return this.isOver ? "over" : "again";
  }

  /** Three recipes to choose from. The same ones every time you look. */
  get offer(): readonly Recipe[] {
    const random = seededRandom(this.route.seed * 17 + this.stopNow.number * 401);
    const cards = RECIPES.filter((recipe) => this.countOf(recipe) < recipe.most && this.makesSense(recipe));
    return Array.from({ length: Math.min(CHOICES, cards.length) }, () => cards.splice(Math.floor(random() * cards.length), 1)[0]!);
  }

  /** Takes one of the offered recipes, and drives on to the next street. */
  take(recipe: Recipe): void {
    if (!this.choosing) return;
    this.taken.push(recipe);
    recipe.unpack(this);
    this.banked += this.here;
    this.here = 0;
    this.choosing = false;
    this.stopNow = this.route.stopAt(this.stopNow.number + 1);
  }

  addDonut(): void {
    this.donutsLeft = Math.min(MOST_DONUTS, this.donutsLeft + 1);
  }

  toJSON(): TripSave {
    return {
      seed: this.route.seed,
      stop: this.stopNow.number,
      donuts: this.donutsLeft,
      banked: this.banked,
      here: this.here,
      taken: this.taken.map(({ id }) => id),
      isChoosing: this.choosing,
    };
  }

  private countOf(recipe: Recipe): number {
    return this.taken.filter((other) => other === recipe).length;
  }

  /** A full box has no room for a spare donut. */
  private makesSense(recipe: Recipe): boolean {
    return recipe.id !== "spare" || this.donutsLeft < RoadTrip.DONUTS;
  }
}
