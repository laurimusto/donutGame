import { Capacitor } from "@capacitor/core";
import { NoAds, PretendAds, type Ads } from "./Ads";

/**
 * Real ads only run in the iPhone app, and only when the build knows the ids of an ad
 * account: `VITE_ADMOB_REWARD` and `VITE_ADMOB_BREAK`. `VITE_ADS=test` shows pretend ads.
 */
export async function createAds(root: HTMLElement): Promise<Ads> {
  const { VITE_ADMOB_REWARD: reward, VITE_ADMOB_BREAK: pause, VITE_ADS } = import.meta.env;
  if (Capacitor.getPlatform() === "ios" && reward && pause) {
    const { AdMobAds } = await import("./AdMobAds");
    return new AdMobAds({ reward, pause });
  }
  return VITE_ADS === "test" ? new PretendAds(root) : new NoAds();
}
