export interface GoodsSave {
  owned: string[];
  receipts: string[];
}

const RECEIPTS_KEPT = 60;

/** What was bought for good, and which payments have been delivered already. */
export class Goods {
  private readonly owned: Set<string>;
  private readonly receipts: string[];

  constructor(saved: GoodsSave = { owned: [], receipts: [] }) {
    this.owned = new Set(saved.owned);
    this.receipts = [...saved.receipts];
  }

  has(productId: string): boolean {
    return this.owned.has(productId);
  }

  keep(productId: string): void {
    this.owned.add(productId);
  }

  /** Has there ever been a payment? */
  get hasPaid(): boolean {
    return this.receipts.length > 0;
  }

  isDelivered(receipt: string): boolean {
    return this.receipts.includes(receipt);
  }

  markDelivered(receipt: string): void {
    this.receipts.push(receipt);
    this.receipts.splice(0, Math.max(0, this.receipts.length - RECEIPTS_KEPT));
  }

  toJSON(): GoodsSave {
    return { owned: [...this.owned], receipts: [...this.receipts] };
  }
}
