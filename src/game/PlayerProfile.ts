import type { ControlId } from "../input/controls/Control";
import type { LevelPlan } from "../level/LevelPlan";
import { DailyStreet } from "../level/streets/DailyStreet";
import { EndlessStreet } from "../level/streets/EndlessStreet";
import { TripRoute } from "./trip/TripRoute";
import { Newcomer } from "./Newcomer";
import { RoadTrip, type TripOutcome } from "./trip/RoadTrip";
import { STREETS } from "../level/streets";
import type { AnyCosmetic } from "../looks/Cosmetic";
import { Wardrobe } from "../looks/Wardrobe";
import type { DonutMod } from "../mods/DonutMod";
import { ModLoadout } from "../mods/ModLoadout";
import { ShapeBench } from "../mods/ShapeBench";
import type { SaveData } from "../save/SaveStore";
import type { Trophy } from "../looks/Cosmetic";
import { DoubleCoins, RemoveAds } from "../shop/catalogue";
import { Goods } from "../shop/Goods";
import { CHALLENGE_REWARD, ChallengeBook, type Challenge } from "./challenges";
import { CrumbJar } from "./CrumbJar";
import { TapeShelf } from "./ghosts/TapeShelf";
import { MISSIONS } from "./missions/catalogue";
import { EndlessMissions } from "./missions/EndlessMissions";
import type { Mission, RunFacts } from "./missions/Mission";
import { Lessons } from "./Lessons";
import { MissionBoard } from "./missions/MissionBoard";
import { Rivals, type Rival } from "./Rivals";
import type { Run } from "./Run";
import { ScoreBook } from "./ScoreBook";
import { SecretDrawer, type Secret } from "./Secrets";
import { TimeBook } from "./TimeBook";
import { StreetAtlas, type Place } from "./StreetAtlas";

/** Coins of one run, by reason. */
export interface Pay {
  distance: number;
  picked: number;
  cup: number;
  missions: number;
  crumbs: number;
  challenges: number;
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
  /** Challenges of this street that were met for the first time. */
  challenges: Challenge[];
  secrets: Secret[];
  /** Seconds to the coffee, when that was the best time here. `gain` is 0 for the first one. */
  time: { seconds: number; gain: number } | null;
  /** Golden crumbs from this run, and how many are found here now. */
  crumbs: { fresh: number; found: number };
  /** Looks that this run earned. */
  looks: AnyCosmetic[];
  /** Streets that this run opened. */
  opened: Place[];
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
  "distance" | "distanceCoins" | "pickedCoins" | "reachedCup" | "score" | "topSpeed" | "tally" | "seconds" | "splits"
> & { sheet: { bestMultiplier: number }; crumbs: readonly { index: number }[] };

const CUP_BONUS = 250;
/** Coins for a cup on a road trip. The streets are shorter there, but every cup pays more than the one before. */
const tripBonus = (stop: number): number => 50 + 25 * stop;
const DAILY_BONUS = 60;
const CRUMB_BONUS = 50;
const SCHOOL_PAY = 60;
/** Pocket money: enough to buy the first mod after almost any first run. */
const STARTING_COINS = 15;

/** Everything the player keeps between runs. */
export class PlayerProfile {
  readonly loadout: ModLoadout;
  readonly scores: ScoreBook;
  /** The best run on every street, to see it again. */
  readonly tapes: TapeShelf;
  readonly crumbs: CrumbJar;
  readonly lessons: Lessons;
  readonly times: TimeBook;
  readonly challenges: ChallengeBook;
  readonly secrets: SecretDrawer;
  /** How the player steers. */
  control: ControlId;
  /** 0 = calm, 1 = normal, 2 = quick. */
  feel: number;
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
    this.tapes = new TapeShelf(saved?.tapes);
    this.crumbs = new CrumbJar(saved?.crumbs);
    this.lessons = new Lessons(saved?.lessons);
    this.times = new TimeBook(saved?.times);
    this.challenges = new ChallengeBook(saved?.challenges);
    this.secrets = new SecretDrawer(saved?.secrets);
    this.control = saved?.control ?? "swipe";
    this.feel = saved?.feel ?? 1;
    this.atlas = new StreetAtlas(STREETS, this.scores, () => this.crumbs.total);
    this.missions = new MissionBoard(MISSIONS, saved?.missions, new EndlessMissions());
    this.goods = new Goods(saved?.goods);
    this.wardrobe = new Wardrobe((trophy) => this.countOf(trophy), saved?.wardrobe, (id) => this.secrets.has(id));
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

  /** How new this player is. */
  get newcomer(): Newcomer {
    return new Newcomer(this.runCount);
  }

  get hasDoubleCoins(): boolean {
    return this.goods.has(DoubleCoins.ID);
  }

  /** Whoever has paid for anything never sees an ad between two runs. */
  get isAdFree(): boolean {
    return this.goods.has(RemoveAds.ID) || this.goods.hasPaid;
  }

  earn(coins: number): void {
    this.purse += coins;
  }

  /** The Daily Street starts empty every day. */
  startDay(day: string): void {
    this.scores.keepOnly(DailyStreet.ID, day);
    if (this.scores.best(DailyStreet.ID) === 0) this.times.forget(DailyStreet.ID);
    this.tapes.keepOnly(DailyStreet.ID, day);
  }

  /** What the player has won so far. Some looks need it. */
  countOf(trophy: Trophy): number {
    const counts: Record<Trophy, number> = {
      medals: this.atlas.medals,
      crumbs: this.crumbs.total,
      cups: this.scores.furthest(TripRoute.ID), // the list of road trips keeps cups instead of metres
    };
    return counts[trophy];
  }

  /** True while today's bonus for the Daily Street is still waiting. */
  isDailyBonusOpen(day: string): boolean {
    return this.dailyBonus !== day;
  }

  /** Books a finished run: score, medals, missions and coins. */
  finishRun(run: FinishedRun, plan: LevelPlan, day: string): RunReport {
    const rivals = new Rivals(plan);
    const wasOpen = new Set(this.atlas.open.map(({ id }) => id));
    const looksBefore = new Set(this.wardrobe.trophies);
    const previousBest = this.scores.best(plan.id);
    const distance = Math.floor(run.distance);
    const place = this.scores.add(plan.id, { score: run.score, distance, day });
    const best = Math.max(previousBest, run.score);
    const fresh = run.crumbs.filter(({ index }) => this.crumbs.add(plan.id, index)).length;
    const facts = this.factsOf(run, plan.id);
    const missions = this.missions.review(facts);
    const challenges = this.challenges.review(facts);
    const secrets = this.secrets.review(facts);
    const gain = run.reachedCup ? this.times.add(plan.id, { seconds: run.seconds, splits: [...run.splits] }) : null;
    this.runCount++;

    const pay = this.payFor(run, { missions, challenges, cup: CUP_BONUS, crumbs: fresh * CRUMB_BONUS, daily: plan.id === DailyStreet.ID ? day : null });
    this.earn(pay.total);
    return {
      score: run.score,
      place,
      isBest: run.score > previousBest,
      medalsBefore: rivals.beatenBy(previousBest),
      medals: rivals.beatenBy(best),
      next: rivals.after(best),
      missions,
      challenges,
      secrets,
      time: gain === null ? null : { seconds: run.seconds, gain },
      crumbs: { fresh, found: this.crumbs.on(plan.id).size },
      looks: this.wardrobe.trophies.filter((look) => !looksBefore.has(look)),
      opened: this.atlas.open.filter(({ id }) => !wasOpen.has(id)),
      trip: null,
      pay,
    };
  }

  /** Books an endless run. It has a list of its own, and no medals. */
  finishEndless(run: FinishedRun, day: string): RunReport {
    const previousBest = this.scores.best(EndlessStreet.ID);
    const looksBefore = new Set(this.wardrobe.trophies);
    const place = this.scores.add(EndlessStreet.ID, { score: run.score, distance: Math.floor(run.distance), day });
    const facts = this.factsOf(run, EndlessStreet.ID);
    const missions = this.missions.review(facts);
    const secrets = this.secrets.review(facts);
    this.runCount++;
    const pay = this.payFor(run, { missions, challenges: [], cup: CUP_BONUS, crumbs: 0, daily: null });
    this.earn(pay.total);
    return {
      score: run.score,
      place,
      isBest: run.score > previousBest,
      medalsBefore: 0,
      medals: 0,
      next: null,
      missions,
      challenges: [],
      secrets,
      time: null,
      crumbs: { fresh: 0, found: 0 },
      looks: this.wardrobe.trophies.filter((look) => !looksBefore.has(look)),
      opened: [],
      trip: null,
      pay,
    };
  }

  /** Books a lesson. Whoever reaches the coffee has passed, and gets paid for it once. */
  finishSchool(run: FinishedRun): RunReport {
    const isFirst = run.reachedCup && this.lessons.isNew("school");
    const coins = isFirst ? SCHOOL_PAY : 0;
    this.earn(coins);
    return {
      score: run.score,
      place: null,
      isBest: false,
      medalsBefore: 0,
      medals: 0,
      next: null,
      missions: [],
      challenges: [],
      secrets: [],
      time: null,
      crumbs: { fresh: 0, found: 0 },
      looks: [],
      opened: [],
      trip: null,
      pay: { distance: 0, picked: 0, cup: coins, missions: 0, crumbs: 0, challenges: 0, daily: 0, isDoubled: false, total: coins },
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
    const looksBefore = new Set(this.wardrobe.trophies);
    const facts = this.factsOf(run, TripRoute.ID, trip.cups);
    const missions = this.missions.review(facts);
    const secrets = this.secrets.review(facts);
    this.runCount++;
    const place = outcome === "over" ? this.writeDown(trip, day) : null;
    if (outcome === "over") this.trip = null;

    const pay = this.payFor(run, { missions, challenges: [], cup: tripBonus(stop), crumbs: 0, daily: null });
    this.earn(pay.total);
    return {
      score: run.score,
      place,
      isBest: outcome === "over" && trip.score > best,
      medalsBefore: 0,
      medals: 0,
      next: null,
      missions,
      challenges: [],
      secrets,
      time: null,
      crumbs: { fresh: 0, found: 0 },
      looks: this.wardrobe.trophies.filter((look) => !looksBefore.has(look)),
      opened: [],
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
      tapes: this.tapes.toJSON(),
      crumbs: this.crumbs.toJSON(),
      lessons: this.lessons.toJSON(),
      times: this.times.toJSON(),
      challenges: this.challenges.toJSON(),
      secrets: this.secrets.toJSON(),
      control: this.control,
      feel: this.feel,
      missions: this.missions.toJSON(),
      wardrobe: this.wardrobe.toJSON(),
      goods: this.goods.toJSON(),
      dailyBonus: this.dailyBonus,
    };
  }

  /** @param bonus what this run is worth besides the way. `daily` is the day, when this was the Daily Street */
  private payFor(run: FinishedRun, bonus: { missions: readonly Mission[]; challenges: readonly Challenge[]; cup: number; crumbs: number; daily: string | null }): Pay {
    const times = this.hasDoubleCoins ? 2 : 1;
    const isFirstDaily = bonus.daily !== null && this.isDailyBonusOpen(bonus.daily);
    if (isFirstDaily) this.dailyBonus = bonus.daily!;
    const pay = {
      distance: run.distanceCoins * times,
      picked: run.pickedCoins * times,
      cup: run.reachedCup ? bonus.cup * times : 0,
      missions: bonus.missions.reduce((sum, { reward }) => sum + reward, 0),
      crumbs: bonus.crumbs,
      challenges: bonus.challenges.length * CHALLENGE_REWARD,
      daily: isFirstDaily ? DAILY_BONUS : 0,
    };
    const total = pay.distance + pay.picked + pay.cup + pay.missions + pay.crumbs + pay.challenges + pay.daily;
    return { ...pay, isDoubled: this.hasDoubleCoins, total };
  }

  /** @param cups reached on this road trip */
  private factsOf(run: FinishedRun, street: string, cups = 0): RunFacts {
    return factsOf(run, { street, cups, crumbs: this.crumbs.total });
  }
}

/** What missions, challenges and secrets get to see of a run. */
export function factsOf(run: Omit<FinishedRun, "crumbs">, { street, cups = 0, crumbs = 0 }: { street: string; cups?: number; crumbs?: number }): RunFacts {
  return {
    ...run.tally,
    street,
    cups,
    crumbs,
    distance: run.distance,
    score: run.score,
    topSpeed: run.topSpeed * 3.6,
    combo: run.sheet.bestMultiplier,
    reachedCup: run.reachedCup,
    seconds: run.seconds,
  };
}
