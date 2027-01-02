import type { PlayerProfile } from "../game/PlayerProfile";
import type { CoinPack } from "./catalogue";
import type { Product } from "./Product";
import type { BuyOutcome, Price, PriceList, Purchase, Shop } from "./Shop";

/**
 * Stands between the store and the player: takes a payment, gives the goods,
 * saves, and only then says thank you. A crash in the middle loses nothing.
 */
export class Till {
  /** Called after something was delivered, so the screen can change. */
  onDelivery: (product: Product) => void = () => {};
  private prices: PriceList = new Map();
  private saving: Promise<void> = Promise.resolve();

  constructor(
    private readonly shop: Shop,
    readonly products: readonly Product[],
    /** Sets how much a coin is worth. */
    private readonly smallestBag: CoinPack,
    private readonly profile: PlayerProfile,
    private readonly save: () => Promise<void>,
  ) {
    shop.onPurchase = (purchase) => this.deliver(purchase);
  }

  get kind(): Shop["kind"] {
    return this.shop.kind;
  }

  /** False when the store did not answer yet, for example without a connection. */
  get isOpen(): boolean {
    return this.shop.kind !== "store" || this.prices.size > 0;
  }

  async open(): Promise<void> {
    this.prices = await this.shop.open(this.products.map(({ id }) => id));
  }

  priceOf(product: Product): string {
    return this.price(product).text;
  }

  /**
   * What coins are worth in real money, such as "€0.08". Shown next to coin
   * prices, because coins can be bought. Null where nothing is for sale.
   */
  valueOf(coins: number): string | null {
    if (this.shop.kind === "closed" || (this.shop.kind === "store" && !this.prices.has(this.smallestBag.id))) return null;
    const { amount, currency } = this.price(this.smallestBag);
    return Till.money((coins * amount) / this.smallestBag.coins, currency);
  }

  /** False while the App Store has not confirmed that this product exists. */
  canSell(product: Product): boolean {
    if (!product.isUseful(this.profile)) return false;
    return this.shop.kind === "test" || this.prices.has(product.id);
  }

  buy(product: Product): Promise<BuyOutcome> {
    return this.shop.buy(product.id);
  }

  restore(): Promise<void> {
    return this.shop.restore();
  }

  private price({ id, plannedPrice }: Product): Price {
    return this.prices.get(id) ?? { amount: plannedPrice, currency: "EUR", text: Till.money(plannedPrice, "EUR") };
  }

  private async deliver({ productId, receipt }: Purchase): Promise<void> {
    const product = this.products.find(({ id }) => id === productId);
    const { goods } = this.profile;
    // The store may report one payment twice. Both have to wait until it is saved, or it could get lost.
    if (!product || goods.isDelivered(receipt)) return this.saving;
    // A restored product arrives with its old receipt. Nothing new to give.
    if (product.isPermanent && goods.has(product.id)) return;
    product.deliver(this.profile);
    goods.markDelivered(receipt);
    this.saving = this.save();
    await this.saving;
    this.onDelivery(product);
  }

  private static money(amount: number, currency: string): string {
    const rounded = amount < 0.01 ? 0.01 : amount;
    return new Intl.NumberFormat("en", { style: "currency", currency }).format(rounded);
  }
}
