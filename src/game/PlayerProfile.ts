import type { LevelPlan } from "../level/LevelPlan";
import { DailyStreet } from "../level/streets/DailyStreet";
import { TripRoute } from "./trip/TripRoute";
import { RoadTrip, type TripOutcome } from "./trip/RoadTrip";
import { STREETS } from "../level/streets";
import type { AnyCosmetic } from "../looks/Cosmetic";
import { Wardrobe } from "../looks/Wardrobe";
import type { DonutMod } from "../mods/DonutMod";
import { ModLoadout } from "../mods/ModLoadout";
import { ShapeBench } from "../mods/ShapeBench";
import type { SaveData } from "../save/SaveStore";
import { DoubleCoins } from "../shop/catalogue";
import { Goods } from "../shop/Goods";
import { MISSIONS } from "./missions/catalogue";
import type { Mission, RunFacts } from "./missions/Mission";
import { MissionBoard } from "./missions/MissionBoard";
import { Rivals, type Rival } from "./Rivals";
import type { Run } from "./Run";
import { ScoreBook } from "./ScoreBook";
import { StreetAtlas } from "./StreetAtlas";

/** Coins of one run, by reason. */
export interface Pay {
  distance: number;
  picked: number;
  cup: number;
  missions: number;
  daily: number;
  isDoubled: boolean;
  total: number;
}

/** What one run brought. */
export interface RunReport {
  score: number;
  /** Place among the player's own best runs, or null. */
  place: number | null;
  isBest: boolean;
  /** Medals on this street, before and after the run. */
  medalsBefore: number;
  medals: number;
  /** The next one to beat. */
  next: Rival | null;
  missions: Mission[];
  /** A street that this run opened. */
  opened: LevelPlan | null;
  /** What became of the road trip, when this was one. */
  trip: TripNews | null;
  pay: Pay;
}

export interface TripNews {
  outcome: TripOutcome;
  /** Where the run was. */
  stop: number;
  /** Cups reached on this trip. */
  cups: number;
  donuts: number;
  /** Points of the whole trip. */
  total: number;
  /** Points of the best trip so far, without this one. */
  best: number;
}

export type FinishedRun = Pick<
  Run,
  "distance" | "distanceCoins" | "pickedCoins" | "reachedCup" | "score" | "topSpeed" | "tally"
> & { sheet: { bestMultiplier: number } };

const CUP_BONUS = 250;
/** Coins for a cup on a road trip. The streets are shorter there, but every cup pays more than the one before. */
const tripBonus = (stop: number): number => 50 + 25 * stop;
const DAILY_BONUS = 60;
/** Pocket money: enough to buy the first mod after almost any first run. */
const STARTING_COINS = 15;

/** Everything the player keeps between runs. */
export class PlayerProfile {
  readonly loadout: ModLoadout;
  readonly scores: ScoreBook;
  readonly atlas: StreetAtlas;
  readonly missions: MissionBoard;
  readonly goods: Goods;
  readonly wardrobe: Wardrobe;
  muted: boolean;
  /** Street the player rolled on last. */
  street: string;
  /** The road trip that is still going on. */
  trip: RoadTrip | null;

  private purse: number;
  private runCount: number;
  private dailyBonus: string;

  constructor(catalogue: readonly DonutMod[], saved: SaveData | null = null) {
    this.loadout = new ModLoadout(catalogue, saved?.mods, ShapeBench.read(saved?.shape));
    this.scores = new ScoreBook(saved?.records);
    this.atlas = new StreetAtlas(STREETS, this.scores);
    this.missions = new MissionBoard(MISSIONS, saved?.missions);
    this.goods = new Goods(saved?.goods);
    this.wardrobe = new Wardrobe(() => this.atlas.medals, saved?.wardrobe);
    this.purse = saved?.coins ?? STARTING_COINS;
    this.runCount = saved?.runs ?? 0;
    this.muted = saved?.muted ?? false;
    this.street = saved?.street ?? STREETS[0]!.id;
    this.trip = saved?.trip ? new RoadTrip(saved.trip) : null;
    this.dailyBonus = saved?.dailyBonus ?? "";
  }

  get coins(): number {
    return this.purse;
  }

  get runs(): number {
    return this.runCount;
  }

  get hasDoubleCoins(): boolean {
    return this.goods.has(DoubleCoins.ID);
  }

  earn(coins: number): void {
    this.purse += coins;
  }

  /** True while today's bonus for the Daily Street is still waiting. */
  isDailyBonusOpen(day: string): boolean {
    return this.dailyBonus !== day;
  }

  /** Books a finished run: score, medals, missions and coins. */
  finishRun(run: FinishedRun, plan: LevelPlan, day: string): RunReport {
    const rivals = new Rivals(plan);
    const wasOpen = new Set(this.atlas.streets.filter(({ id }) => this.atlas.isOpen(id)));
    const previousBest = this.scores.best(plan.id);
    const distance = Math.floor(run.distance);
    const place = this.scores.add(plan.id, { score: run.score, distance, day });
    const best = Math.max(previousBest, run.score);
    const missions = this.missions.review(PlayerProfile.factsOf(run, plan.id));
    this.runCount++;

    const pay = this.payFor(run, missions, CUP_BONUS, plan.id === DailyStreet.ID ? day : null);
    this.earn(pay.total);
    return {
      score: run.score,
      place,
      isBest: run.score > previousBest,
      medalsBefore: rivals.beatenBy(previousBest),
      medals: rivals.beatenBy(best),
      next: rivals.after(best),
      missions,
      opened: this.atlas.streets.find((street) => this.atlas.isOpen(street.id) && !wasOpen.has(street)) ?? null,
      trip: null,
      pay,
    };
  }

  /** Leaves for a new road trip. One that is still going on ends here, and its points count. */
  startTrip(seed: number, day: string): RoadTrip {
    if (this.trip && this.trip.score > 0) this.writeDown(this.trip, day);
    this.trip = RoadTrip.start(seed);
    return this.trip;
  }

  /** Books a run of the road trip. */
  finishStop(run: FinishedRun, trip: RoadTrip, day: string): RunReport {
    const stop = trip.stop.number;
    const outcome = trip.book(run);
    const best = this.scores.best(TripRoute.ID);
    const missions = this.missions.review(PlayerProfile.factsOf(run, TripRoute.ID, trip.cups));
    this.runCount++;
    const place = outcome === "over" ? this.writeDown(trip, day) : null;
    if (outcome === "over") this.trip = null;

    const pay = this.payFor(run, missions, tripBonus(stop), null);
    this.earn(pay.total);
    return {
      score: run.score,
      place,
      isBest: outcome === "over" && trip.score > best,
      medalsBefore: 0,
      medals: 0,
      next: null,
      missions,
      opened: null,
      trip: { outcome, stop, cups: trip.cups, donuts: trip.donuts, total: trip.score, best },
      pay,
    };
  }

  /** The list of road trips keeps cups instead of metres. */
  private writeDown(trip: RoadTrip, day: string): number | null {
    return this.scores.add(TripRoute.ID, { score: trip.score, distance: trip.cups, day });
  }

  canBuy(mod: DonutMod): boolean {
    const price = this.loadout.nextPrice(mod);
    return price !== null && price <= this.purse;
  }

  /** Pays for the next level. Returns false when there are not enough coins. */
  buy(mod: DonutMod): boolean {
    if (!this.canBuy(mod)) return false;
    this.purse -= this.loadout.nextPrice(mod)!;
    this.loadout.upgrade(mod);
    return true;
  }

  /** Buys a look and puts it on. Returns false when it costs more than the purse holds. */
  buyLook(item: AnyCosmetic): boolean {
    if (item.unlock.by !== "coins" || this.wardrobe.owns(item) || item.unlock.price > this.purse) return false;
    this.purse -= item.unlock.price;
    this.wardrobe.add(item);
    return this.wardrobe.wear(item);
  }

  get canBuySomething(): boolean {
    return this.loadout.catalogue.some((mod) => this.canBuy(mod));
  }

  toSave(): SaveData {
    return {
      version: 2,
      coins: this.purse,
      runs: this.runCount,
      mods: this.loadout.toJSON(),
      shape: this.loadout.wish.isRound ? [] : this.loadout.wish.points.map((radius) => Math.round(radius * 1000) / 1000),
      muted: this.muted,
      street: this.street,
      trip: this.trip?.toJSON() ?? null,
      records: this.scores.toJSON(),
      missions: this.missions.toJSON(),
      wardrobe: this.wardrobe.toJSON(),
      goods: this.goods.toJSON(),
      dailyBonus: this.dailyBonus,
    };
  }

  /** @param dailyOf the day, when this was the Daily Street */
  private payFor(run: FinishedRun, missions: readonly Mission[], cupBonus: number, dailyOf: string | null): Pay {
    const times = this.hasDoubleCoins ? 2 : 1;
    const isFirstDaily = dailyOf !== null && this.isDailyBonusOpen(dailyOf);
    if (isFirstDaily) this.dailyBonus = dailyOf;
    const pay = {
      distance: run.distanceCoins * times,
      picked: run.pickedCoins * times,
      cup: run.reachedCup ? cupBonus * times : 0,
      missions: missions.reduce((sum, { reward }) => sum + reward, 0),
      daily: isFirstDaily ? DAILY_BONUS : 0,
    };
    const total = pay.distance + pay.picked + pay.cup + pay.missions + pay.daily;
    return { ...pay, isDoubled: this.hasDoubleCoins, total };
  }

  /** @param cups reached on this road trip */
  private static factsOf(run: FinishedRun, street: string, cups = 0): RunFacts {
    return {
      ...run.tally,
      street,
      cups,
      distance: run.distance,
      score: run.score,
      topSpeed: run.topSpeed * 3.6,
      combo: run.sheet.bestMultiplier,
      reachedCup: run.reachedCup,
    };
  }
}
