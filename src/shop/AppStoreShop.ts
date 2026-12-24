import { NativePurchases, PURCHASE_TYPE, type Transaction } from "@capgo/native-purchases";
import type { BuyOutcome, Price, PriceList, Purchase, Shop } from "./Shop";

/**
 * Apple's In-App Purchase (StoreKit 2). Apple takes the money, checks the
 * payment and signs it. The game only hands out the goods.
 *
 * Every payment stays "unfinished" at Apple until the goods are saved. If the
 * app dies in between, `open` finds the payment again at the next start.
 */
export class AppStoreShop implements Shop {
  readonly kind = "store";
  onPurchase: (purchase: Purchase) => Promise<void> = async () => {};
  private isListening = false;

  /** @param permanentIds products that can be restored on a new phone */
  constructor(private readonly permanentIds: ReadonlySet<string>) {}

  async open(productIds: readonly string[]): Promise<PriceList> {
    try {
      if (!this.isListening) await this.listen();
      const { products } = await NativePurchases.getProducts({ productIdentifiers: [...productIds], productType: PURCHASE_TYPE.INAPP });
      const { transactions } = await NativePurchases.getUnfinishedTransactions();
      for (const transaction of transactions) await this.handOver(transaction);
      await this.bringBack();
      return new Map(
        products.map((product): [string, Price] => [
          product.identifier,
          { amount: product.price, currency: product.currencyCode, text: product.priceString },
        ]),
      );
    } catch {
      return new Map(); // No connection. The shop asks again when the player opens it.
    }
  }

  private async listen(): Promise<void> {
    await NativePurchases.configure({ autoFinishTransactions: false });
    // Payments that a parent approves later arrive here.
    await NativePurchases.addListener("transactionUpdated", (transaction) => void this.handOver(transaction));
    this.isListening = true;
  }

  async buy(productId: string): Promise<BuyOutcome> {
    try {
      const transaction = await NativePurchases.purchaseProduct({
        productIdentifier: productId,
        productType: PURCHASE_TYPE.INAPP,
        autoAcknowledgePurchases: false,
      });
      await this.handOver(transaction);
      return "bought";
    } catch (error) {
      const reason = String((error as Error).message).toLowerCase();
      if (reason.includes("cancel")) return "cancelled";
      return reason.includes("pending") ? "waiting" : "failed";
    }
  }

  async restore(): Promise<void> {
    await NativePurchases.restorePurchases();
    await this.bringBack();
  }

  /** Things bought for good belong to the Apple Account, not to this phone. */
  private async bringBack(): Promise<void> {
    const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP, onlyCurrentEntitlements: true });
    for (const transaction of purchases) {
      if (this.permanentIds.has(transaction.productIdentifier)) await this.handOver(transaction);
    }
  }

  private async handOver({ productIdentifier, transactionId, revocationDate }: Transaction): Promise<void> {
    if (!revocationDate) await this.onPurchase({ productId: productIdentifier, receipt: transactionId });
    try {
      await NativePurchases.finishTransaction({ transactionId });
    } catch {
      // Already finished.
    }
  }
}
