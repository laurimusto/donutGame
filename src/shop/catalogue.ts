import type { PlayerProfile } from "../game/PlayerProfile";
import { BODIES } from "../looks/bodies";
import { thousands } from "../numbers";
import { Product } from "./Product";

/** A bag of coins. The bigger the bag, the more coins for each euro. */
export class CoinPack extends Product {
  constructor(
    id: string,
    title: string,
    readonly coins: number,
    plannedPrice: number,
  ) {
    super(id, title, plannedPrice, false);
  }

  describe(): string {
    return `${thousands(this.coins)} coins`;
  }

  deliver(profile: PlayerProfile): void {
    profile.earn(this.coins);
  }

  isUseful(): boolean {
    return true;
  }
}

/** Every run pays twice as much, for good. */
export class DoubleCoins extends Product {
  static readonly ID = "donutdownhill.double_coins";

  constructor() {
    super(DoubleCoins.ID, "Double coins", 1.99, true);
  }

  describe(): string {
    return "Every run pays twice as much, for good";
  }

  deliver({ goods }: PlayerProfile): void {
    goods.keep(this.id);
  }

  isUseful({ goods }: PlayerProfile): boolean {
    return !goods.has(this.id);
  }
}

/** No more ads between runs. Ads that the player asks for stay, because they pay coins. */
export class RemoveAds extends Product {
  static readonly ID = "donutdownhill.remove_ads";

  constructor() {
    super(RemoveAds.ID, "No ads", 2.99, true);
  }

  describe(): string {
    return "Nothing between you and the next run, for good";
  }

  deliver({ goods }: PlayerProfile): void {
    goods.keep(this.id);
  }

  isUseful({ goods }: PlayerProfile): boolean {
    return !goods.has(this.id) && !goods.has(BakersBox.ID);
  }
}

/** Everything that is for good, in one box. */
export class BakersBox extends Product {
  static readonly ID = "donutdownhill.bakers_box";

  constructor() {
    super(BakersBox.ID, "Baker's box", 4.99, true);
  }

  describe(): string {
    return "No ads, double coins, the Bagel, the Cookie and the Cinnamon Roll";
  }

  deliver({ goods, wardrobe }: PlayerProfile): void {
    for (const id of [this.id, RemoveAds.ID, DoubleCoins.ID]) goods.keep(id);
    for (const body of BODIES) if (body.unlock.by !== "secret") wardrobe.add(body);
  }

  isUseful({ goods }: PlayerProfile): boolean {
    return !goods.has(this.id);
  }
}

/** One more level on every upgrade. Can be bought again. */
export class UpgradeBox extends Product {
  constructor(private readonly samePriceInCoins: number) {
    super("donutdownhill.upgrade_box", "Upgrade box", 0.99, false);
  }

  describe({ loadout }: PlayerProfile): string {
    return `One more level on every upgrade. Worth ${thousands(this.worth(loadout))} coins right now`;
  }

  deliver(profile: PlayerProfile): void {
    const { loadout } = profile;
    // Paid for, but nothing left to upgrade: a parent said yes a day later.
    if (this.worth(loadout) === 0) profile.earn(this.samePriceInCoins);
    for (const mod of loadout.catalogue) loadout.upgrade(mod);
  }

  /** Only offered once it is a better deal than coins for the same money. */
  isUseful({ loadout }: PlayerProfile): boolean {
    return this.worth(loadout) >= this.samePriceInCoins;
  }

  private worth(loadout: PlayerProfile["loadout"]): number {
    return loadout.catalogue.reduce((sum, mod) => sum + (loadout.nextPrice(mod) ?? 0), 0);
  }
}

/** The smallest bag sets the exchange rate that is shown next to coin prices. */
export const SMALL_BAG = new CoinPack("donutdownhill.coins_small", "Bag of coins", 3000, 0.99);

/** Everything that costs real money, in the order it is shown. */
export const PRODUCTS: readonly Product[] = [
  SMALL_BAG,
  new CoinPack("donutdownhill.coins_medium", "Bucket of coins", 8000, 1.99),
  new CoinPack("donutdownhill.coins_large", "Truck of coins", 25000, 4.99),
  new DoubleCoins(),
  new RemoveAds(),
  new BakersBox(),
  new UpgradeBox(SMALL_BAG.coins),
];
