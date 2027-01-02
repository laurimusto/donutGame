import { AdMob, InterstitialAdPluginEvents, MaxAdContentRating, RewardAdPluginEvents } from "@capacitor-community/admob";
import type { Ads } from "./Ads";

export interface AdUnits {
  reward: string;
  pause: string;
}

/** Google's public sample ads. They look real, pay nothing, and need no account. */
export const SAMPLE_UNITS: AdUnits = {
  reward: "ca-app-pub-3940256099942544/1712485313",
  pause: "ca-app-pub-3940256099942544/4411468910",
};

/**
 * Google AdMob in the iPhone app. Ads are not personalised, so nobody is tracked and
 * Apple's tracking question is not needed. Ads are for a general audience: children play too.
 */
export class AdMobAds implements Ads {
  private hasReward = false;
  private hasPause = false;
  private isReady = false;
  private isOpening = false;
  private hasAsked = false;
  private mayChoose = false;

  constructor(private readonly units: AdUnits) {}

  get canReward(): boolean {
    return this.hasReward;
  }

  get hasChoices(): boolean {
    return this.mayChoose;
  }

  async open(): Promise<void> {
    if (this.isOpening) return;
    this.isOpening = true;
    try {
      if (!this.isReady) this.isReady = await this.start();
      if (this.isReady) await Promise.all([this.hasReward || this.loadReward(), this.hasPause || this.loadPause()]);
    } catch {
      // No connection, or no ads for this phone. The game goes on without, and tries again after the next run.
    } finally {
      this.isOpening = false;
    }
  }

  async showChoices(): Promise<void> {
    await AdMob.showPrivacyOptionsForm().catch(() => {});
  }

  /** People in the EU are asked first. Without an answer there are no ads. */
  private async start(): Promise<boolean> {
    let consent = await AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && !consent.canRequestAds && !this.hasAsked) {
      // Once is enough until the game starts again.
      this.hasAsked = true;
      consent = await AdMob.showConsentForm();
    }
    this.mayChoose = String(consent.privacyOptionsRequirementStatus) === "REQUIRED";
    if (!consent.canRequestAds) return false;
    await AdMob.initialize({ maxAdContentRating: MaxAdContentRating.General });
    return true;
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
