/** A payment that went through. */
export interface Purchase {
  productId: string;
  /** Unique for each payment. */
  receipt: string;
}

/** What the store asks for a product, in the player's own currency. */
export interface Price {
  amount: number;
  currency: string;
  /** Ready to show, such as "0,99 €". */
  text: string;
}

export type PriceList = ReadonlyMap<string, Price>;

export type BuyOutcome =
  | "bought"
  | "cancelled"
  /** A parent has to approve it first ("Ask to Buy"). */
  | "waiting"
  | "failed";

/** Where real money is spent. The game does not care which store it is. */
export interface Shop {
  /** "test" gives everything away for free. "closed" sells nothing. */
  readonly kind: "store" | "test" | "closed";

  /**
   * Called for every payment, also for old ones that never arrived.
   * The shop waits for it before it tells the store that all is well.
   */
  onPurchase: (purchase: Purchase) => Promise<void>;

  /** Finds the prices and delivers what is still waiting. */
  open(productIds: readonly string[]): Promise<PriceList>;
  buy(productId: string): Promise<BuyOutcome>;
  /** Brings back everything that was bought for good. */
  restore(): Promise<void>;
}

/** For places without a store, such as game websites. */
export class ClosedShop implements Shop {
  readonly kind = "closed";
  onPurchase = async (): Promise<void> => {};

  async open(): Promise<PriceList> {
    return new Map();
  }

  async buy(): Promise<BuyOutcome> {
    return "failed";
  }

  async restore(): Promise<void> {}
}

/** To try the shop without paying. Never part of the App Store build. */
export class TestShop implements Shop {
  readonly kind = "test";
  onPurchase: (purchase: Purchase) => Promise<void> = async () => {};

  async open(): Promise<PriceList> {
    return new Map();
  }

  async buy(productId: string): Promise<BuyOutcome> {
    await this.onPurchase({ productId, receipt: `test-${Date.now()}-${Math.random()}` });
    return "bought";
  }

  async restore(): Promise<void> {}
}
