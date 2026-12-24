import { Capacitor } from "@capacitor/core";
import type { Product } from "./Product";
import { ClosedShop, TestShop, type Shop } from "./Shop";

/**
 * iPhone: Apple's In-App Purchase. Websites sell nothing, because game portals
 * do not allow it. `VITE_SHOP=test` opens a shop that takes no money.
 */
export async function createShop(products: readonly Product[]): Promise<Shop> {
  if (Capacitor.getPlatform() === "ios") {
    const { AppStoreShop } = await import("./AppStoreShop");
    return new AppStoreShop(new Set(products.filter((product) => product.isPermanent).map(({ id }) => id)));
  }
  return import.meta.env.VITE_SHOP === "test" ? new TestShop() : new ClosedShop();
}
