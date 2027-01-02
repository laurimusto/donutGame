import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerProfile } from "../../src/game/PlayerProfile";
import { MOD_CATALOGUE } from "../../src/mods/catalogue";
import { CoinPack, DoubleCoins, PRODUCTS, SMALL_BAG, UpgradeBox } from "../../src/shop/catalogue";
import { ClosedShop, TestShop, type Shop } from "../../src/shop/Shop";
import { Till } from "../../src/shop/Till";

const store = vi.hoisted(() => ({
  configure: vi.fn(async () => {}),
  addListener: vi.fn(async (_name: string, _listener: (transaction: object) => void) => ({ remove: async () => {} })),
  getProducts: vi.fn(async () => ({ products: [] as object[] })),
  getUnfinishedTransactions: vi.fn(async () => ({ transactions: [] as object[] })),
  getPurchases: vi.fn(async () => ({ purchases: [] as object[] })),
  purchaseProduct: vi.fn(async (): Promise<object> => ({})),
  finishTransaction: vi.fn(async () => {}),
  restorePurchases: vi.fn(async () => {}),
}));
vi.mock("@capgo/native-purchases", () => ({ NativePurchases: store, PURCHASE_TYPE: { INAPP: "inapp", SUBS: "subs" } }));
const { AppStoreShop } = await import("../../src/shop/AppStoreShop");

const setUp = (shop: Shop) => {
  const profile = new PlayerProfile(MOD_CATALOGUE);
  const save = vi.fn(async () => {});
  return { profile, save, till: new Till(shop, PRODUCTS, SMALL_BAG, profile, save) };
};
const find = (part: string) => PRODUCTS.find(({ id }) => id.endsWith(part))!;

describe("products", () => {
  it("bigger bags give more coins for each euro", () => {
    const rates = PRODUCTS.filter((product) => product instanceof CoinPack).map(({ coins, plannedPrice }) => coins / plannedPrice);
    expect(rates.length).toBe(3);
    for (let i = 1; i < rates.length; i++) expect(rates[i]!).toBeGreaterThan(rates[i - 1]!);
  });

  it("offers the upgrade box only when it is a better deal than coins", () => {
    const box = PRODUCTS.find((product) => product instanceof UpgradeBox)!;
    const beginner = new PlayerProfile(MOD_CATALOGUE);
    expect(box.isUseful(beginner)).toBe(false);
    for (const mod of MOD_CATALOGUE) for (let i = 0; i < 6; i++) beginner.loadout.upgrade(mod);
    expect(box.isUseful(beginner)).toBe(true);
    box.deliver(beginner);
    expect(Object.values(beginner.loadout.toJSON())).toEqual(MOD_CATALOGUE.map(() => 7));
  });

  it("nothing costs more than five euros", () => {
    for (const { plannedPrice } of PRODUCTS) expect(plannedPrice).toBeLessThan(5);
  });
});

describe("Till", () => {
  it("delivers a payment once, saves it, and tells the screen", async () => {
    const shop = new TestShop();
    const { profile, save, till } = setUp(shop);
    const before = profile.coins;
    till.onDelivery = vi.fn();
    await shop.onPurchase({ productId: SMALL_BAG.id, receipt: "a" });
    await shop.onPurchase({ productId: SMALL_BAG.id, receipt: "a" });
    expect(profile.coins).toBe(before + SMALL_BAG.coins);
    expect(save).toHaveBeenCalledTimes(1);
    expect(till.onDelivery).toHaveBeenCalledTimes(1);
  });

  it("shows what coins are worth in real money, except where nothing is for sale", async () => {
    const { till } = setUp(new TestShop());
    expect(till.valueOf(SMALL_BAG.coins)).toBe("€0.99");
    expect(till.valueOf(285)).toBe("€0.09");
    expect(setUp(new ClosedShop()).till.valueOf(285)).toBeNull();
  });

  it("sells double coins only once", async () => {
    const { profile, till } = setUp(new TestShop());
    const double = find("double_coins");
    expect(till.canSell(double)).toBe(true);
    await till.buy(double);
    expect(profile.hasDoubleCoins).toBe(true);
    expect(till.canSell(double)).toBe(false);
  });

  it("sells nothing on a website", async () => {
    const { till } = setUp(new ClosedShop());
    await till.open();
    expect(PRODUCTS.some((product) => till.canSell(product))).toBe(false);
  });
});

describe("AppStoreShop", () => {
  const paid = (productIdentifier: string, transactionId: string) => ({ productIdentifier, transactionId });
  const open = async () => {
    const parts = setUp(new AppStoreShop(new Set([DoubleCoins.ID])));
    await parts.till.open();
    return parts;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    store.getProducts.mockResolvedValue({
      products: PRODUCTS.map(({ id }) => ({ identifier: id, price: 1.29, currencyCode: "USD", priceString: "$1.29" })),
    });
    store.getUnfinishedTransactions.mockResolvedValue({ transactions: [] });
    store.getPurchases.mockResolvedValue({ purchases: [] });
  });

  it("shows the prices of the App Store, not the planned ones", async () => {
    const { till } = await open();
    expect(till.priceOf(SMALL_BAG)).toBe("$1.29");
    expect(till.valueOf(SMALL_BAG.coins)).toBe("$1.29");
  });

  it("saves the coins before it closes the payment", async () => {
    const { profile, save, till } = await open();
    const steps: string[] = [];
    save.mockImplementation(async () => void steps.push("saved"));
    store.finishTransaction.mockImplementation(async () => void steps.push("finished"));
    store.purchaseProduct.mockResolvedValue(paid(SMALL_BAG.id, "100"));
    const before = profile.coins;
    expect(await till.buy(SMALL_BAG)).toBe("bought");
    expect(profile.coins).toBe(before + SMALL_BAG.coins);
    expect(steps).toEqual(["saved", "finished"]);
    expect(store.configure).toHaveBeenCalledWith({ autoFinishTransactions: false });
  });

  it("delivers a payment that the last start never finished", async () => {
    store.getUnfinishedTransactions.mockResolvedValue({ transactions: [paid(SMALL_BAG.id, "101")] });
    const { profile } = await open();
    expect(profile.coins).toBeGreaterThanOrEqual(SMALL_BAG.coins);
    expect(store.finishTransaction).toHaveBeenCalledWith({ transactionId: "101" });
  });

  it("delivers when a parent approves later", async () => {
    const { profile } = await open();
    store.purchaseProduct.mockRejectedValue(new Error("Transaction pending"));
    const before = profile.coins;
    const [, arrive] = store.addListener.mock.calls[0]!;
    arrive(paid(SMALL_BAG.id, "102"));
    await vi.waitFor(() => expect(profile.coins).toBe(before + SMALL_BAG.coins));
  });

  it("brings double coins back on a new phone, but not the coins that were spent", async () => {
    const { profile, till } = await open();
    store.getPurchases.mockResolvedValue({ purchases: [paid(DoubleCoins.ID, "103"), paid(SMALL_BAG.id, "104")] });
    const before = profile.coins;
    await till.restore();
    expect(profile.hasDoubleCoins).toBe(true);
    expect(profile.coins).toBe(before);
  });

  it("gives nothing for a payment that was refunded", async () => {
    store.getUnfinishedTransactions.mockResolvedValue({ transactions: [{ ...paid(SMALL_BAG.id, "105"), revocationDate: "2026-12-24" }] });
    const { profile } = await open();
    expect(profile.coins).toBeLessThan(SMALL_BAG.coins);
  });

  it.each([
    ["User cancelled", "cancelled"],
    ["Transaction pending", "waiting"],
    ["Network connection lost", "failed"],
  ] as const)("understands the answer: %s", async (message, outcome) => {
    const { till } = await open();
    store.purchaseProduct.mockRejectedValue(new Error(message));
    expect(await till.buy(SMALL_BAG)).toBe(outcome);
  });

  it("stays closed without a connection, and the game goes on", async () => {
    store.getProducts.mockRejectedValue(new Error("offline"));
    const { till } = await open();
    expect(till.canSell(SMALL_BAG)).toBe(false);
    expect(till.valueOf(100)).toBeNull();
    expect(till.isOpen).toBe(false);
  });

  it("opens later, when the connection is back, and listens only once", async () => {
    store.getProducts.mockRejectedValueOnce(new Error("offline"));
    const { till } = await open();
    await till.open();
    expect(till.isOpen).toBe(true);
    expect(till.canSell(SMALL_BAG)).toBe(true);
    expect(store.addListener).toHaveBeenCalledTimes(1);
  });
});

it("tells the store that all is well only after the coins are saved, also when a payment is reported twice", async () => {
  const shop = new AppStoreShop(new Set());
  let finishSaving = () => {};
  const profile = new PlayerProfile(MOD_CATALOGUE);
  const before = profile.coins;
  new Till(shop, PRODUCTS, SMALL_BAG, profile, () => new Promise<void>((resolve) => (finishSaving = resolve)));
  const purchase = { productId: SMALL_BAG.id, receipt: "one" };
  let answers = 0;
  const both = [shop.onPurchase(purchase), shop.onPurchase(purchase)].map((answer) => answer.then(() => answers++));
  await new Promise((resolve) => setTimeout(resolve));
  expect(answers).toBe(0);
  finishSaving();
  await Promise.all(both);
  expect(profile.coins).toBe(before + SMALL_BAG.coins);
});
