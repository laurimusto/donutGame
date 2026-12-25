import { AdMob, InterstitialAdPluginEvents, MaxAdContentRating, RewardAdPluginEvents } from "@capacitor-community/admob";
import type { Ads } from "./Ads";

export interface AdUnits {
  reward: string;
  pause: string;
}

/**
 * Google AdMob in the iPhone app. Ads are not personalised, so nobody is tracked and
 * Apple's tracking question is not needed. Ads are for a general audience: children play too.
 */
export class AdMobAds implements Ads {
  private hasReward = false;
  private hasPause = false;

  constructor(private readonly units: AdUnits) {}

  get canReward(): boolean {
    return this.hasReward;
  }

  async open(): Promise<void> {
    try {
      // People in the EU are asked first. Without an answer there are no ads.
      const consent = await AdMob.requestConsentInfo();
      const { canRequestAds } = consent.isConsentFormAvailable && !consent.canRequestAds ? await AdMob.showConsentForm() : consent;
      if (!canRequestAds) return;
      await AdMob.initialize({ maxAdContentRating: MaxAdContentRating.General });
      await Promise.all([this.loadReward(), this.loadPause()]);
    } catch {
      // No connection, or no ads for this phone. The game goes on without.
    }
  }

  async showReward(): Promise<boolean> {
    if (!this.hasReward) return false;
    this.hasReward = false;
    let isEarned = false;
    const earned = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (isEarned = true));
    await AdMobAds.untilClosed(RewardAdPluginEvents.Dismissed, RewardAdPluginEvents.FailedToShow, () => AdMob.showRewardVideoAd());
    await earned.remove();
    void this.loadReward();
    return isEarned;
  }

  async showBreak(): Promise<void> {
    if (!this.hasPause) return;
    this.hasPause = false;
    await AdMobAds.untilClosed(InterstitialAdPluginEvents.Dismissed, InterstitialAdPluginEvents.FailedToShow, () => AdMob.showInterstitial());
    void this.loadPause();
  }

  private async loadReward(): Promise<void> {
    this.hasReward = await AdMob.prepareRewardVideoAd({ adId: this.units.reward, npa: true }).then(() => true, () => false);
  }

  private async loadPause(): Promise<void> {
    this.hasPause = await AdMob.prepareInterstitial({ adId: this.units.pause, npa: true }).then(() => true, () => false);
  }

  /** The plugin answers when the ad opens, or not at all when it is closed early. The game waits until it is gone. */
  private static async untilClosed(closed: string, failed: string, show: () => Promise<unknown>): Promise<void> {
    let finish = (): void => {};
    const gone = new Promise<void>((resolve) => (finish = resolve));
    const listen = AdMob.addListener as (event: string, done: () => void) => Promise<{ remove(): Promise<void> }>;
    const listeners = await Promise.all([closed, failed].map((event) => listen.call(AdMob, event, finish)));
    show().catch(finish);
    await gone;
    await Promise.all(listeners.map((listener) => listener.remove()));
  }
}
