import type { DonutMod } from "../mods/DonutMod";
import { ModLoadout } from "../mods/ModLoadout";
import type { SaveData } from "../save/SaveStore";
import type { Run } from "./Run";

/** What one run paid out. */
export interface RunReward {
  distanceCoins: number;
  pickedCoins: number;
  cupCoins: number;
  isBest: boolean;
}

const CUP_BONUS = 250;
/** Pocket money: enough to buy the first mod after almost any first run. */
const STARTING_COINS = 15;

/** Everything the player keeps between runs. */
export class PlayerProfile {
  readonly loadout: ModLoadout;
  muted: boolean;
  private purse: number;
  private bestDistance: number;
  private runCount: number;

  constructor(catalogue: readonly DonutMod[], saved: SaveData | null = null) {
    this.loadout = new ModLoadout(catalogue, saved?.mods);
    this.purse = saved?.coins ?? STARTING_COINS;
    this.bestDistance = saved?.best ?? 0;
    this.runCount = saved?.runs ?? 0;
    this.muted = saved?.muted ?? false;
  }

  get coins(): number {
    return this.purse;
  }

  get best(): number {
    return this.bestDistance;
  }

  get runs(): number {
    return this.runCount;
  }

  finishRun(run: Pick<Run, "distance" | "distanceCoins" | "pickedCoins" | "reachedCup">): RunReward {
    const distance = Math.floor(run.distance);
    const reward: RunReward = {
      distanceCoins: run.distanceCoins,
      pickedCoins: run.pickedCoins,
      cupCoins: run.reachedCup ? CUP_BONUS : 0,
      isBest: distance > this.bestDistance,
    };
    this.runCount++;
    this.bestDistance = Math.max(this.bestDistance, distance);
    this.purse += reward.distanceCoins + reward.pickedCoins + reward.cupCoins;
    return reward;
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

  get canBuySomething(): boolean {
    return this.loadout.catalogue.some((mod) => this.canBuy(mod));
  }

  toSave(): SaveData {
    return {
      version: 1,
      coins: this.purse,
      best: this.bestDistance,
      runs: this.runCount,
      mods: this.loadout.toJSON(),
      muted: this.muted,
    };
  }
}
