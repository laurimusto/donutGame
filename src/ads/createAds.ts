import { Capacitor } from "@capacitor/core";
import { NoAds, PretendAds, type Ads } from "./Ads";

/**
 * Real ads only run in the iPhone app, and only when the build knows the ids of an ad
 * account: `VITE_ADMOB_REWARD` and `VITE_ADMOB_BREAK`. `VITE_ADS=sample` shows
 * Google's sample ads in the iPhone app, and `VITE_ADS=test` shows pretend ads in a browser.
 */
export async function createAds(root: HTMLElement): Promise<Ads> {
  const { VITE_ADMOB_REWARD: reward, VITE_ADMOB_BREAK: pause, VITE_ADS } = import.meta.env;
  const isSample = VITE_ADS === "sample";
  if (Capacitor.getPlatform() === "ios" && (isSample || (reward && pause))) {
    const { AdMobAds, SAMPLE_UNITS } = await import("./AdMobAds");
    return new AdMobAds(isSample ? SAMPLE_UNITS : { reward: reward!, pause: pause! });
  }
  return VITE_ADS === "test" ? new PretendAds(root) : new NoAds();
}
