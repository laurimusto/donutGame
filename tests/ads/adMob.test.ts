import { beforeEach, describe, expect, it, vi } from "vitest";

const listeners = new Map<string, () => void>();
const consent = { isConsentFormAvailable: false, canRequestAds: true, privacyOptionsRequirementStatus: "NOT_REQUIRED" };
const google = vi.hoisted(() => ({
  requestConsentInfo: vi.fn(),
  showConsentForm: vi.fn(),
  showPrivacyOptionsForm: vi.fn(async () => {}),
  initialize: vi.fn(async () => {}),
  prepareRewardVideoAd: vi.fn(async () => ({})),
  prepareInterstitial: vi.fn(async () => ({})),
  showRewardVideoAd: vi.fn(async () => ({})),
  showInterstitial: vi.fn(async () => {}),
  addListener: vi.fn(),
}));
vi.mock("@capacitor-community/admob", () => ({
  AdMob: google,
  InterstitialAdPluginEvents: { Dismissed: "pause-gone", FailedToShow: "pause-failed" },
  RewardAdPluginEvents: { Dismissed: "reward-gone", FailedToShow: "reward-failed", Rewarded: "earned" },
  MaxAdContentRating: { General: "General" },
}));
const { AdMobAds, SAMPLE_UNITS } = await import("../../src/ads/AdMobAds");

beforeEach(() => {
  vi.clearAllMocks();
  listeners.clear();
  google.requestConsentInfo.mockImplementation(async () => ({ ...consent }));
  google.showConsentForm.mockImplementation(async () => ({ ...consent }));
  google.prepareRewardVideoAd.mockImplementation(async () => ({}));
  google.addListener.mockImplementation(async (event: string, done: () => void) => {
    listeners.set(event, done);
    return { remove: async () => void listeners.delete(event) };
  });
});
const turn = () => new Promise((resolve) => setTimeout(resolve));

describe("Google's ads", () => {
  it("pays only for an ad that was watched to the end", async () => {
    const ads = new AdMobAds(SAMPLE_UNITS);
    await ads.open();
    for (const isWatched of [true, false]) {
      expect(ads.canReward).toBe(true);
      const earned = ads.showReward();
      await turn();
      if (isWatched) listeners.get("earned")!();
      listeners.get("reward-gone")!();
      expect(await earned).toBe(isWatched);
      await turn();
    }
  });

  it("tries again after the next run when there was no connection", async () => {
    google.requestConsentInfo.mockRejectedValueOnce(new Error("offline"));
    google.prepareRewardVideoAd.mockRejectedValueOnce(new Error("no ad"));
    const ads = new AdMobAds(SAMPLE_UNITS);
    await ads.open();
    expect(google.initialize).not.toHaveBeenCalled();
    await ads.open();
    expect(ads.canReward).toBe(false);
    await ads.open();
    expect(ads.canReward).toBe(true);
    expect(google.initialize).toHaveBeenCalledTimes(1);
    expect(google.prepareInterstitial).toHaveBeenCalledTimes(1);
  });

  it("asks in Europe once, loads nothing without an answer, and lets the player change it", async () => {
    const open = { ...consent, isConsentFormAvailable: true, canRequestAds: false, privacyOptionsRequirementStatus: "REQUIRED" };
    google.requestConsentInfo.mockImplementation(async () => open);
    google.showConsentForm.mockImplementation(async () => open);
    const ads = new AdMobAds(SAMPLE_UNITS);
    await ads.open();
    await ads.open();
    expect(google.showConsentForm).toHaveBeenCalledTimes(1);
    expect(google.prepareRewardVideoAd).not.toHaveBeenCalled();
    expect(ads.hasChoices).toBe(true);
  });

  it("lets the game go on when an ad cannot be shown", async () => {
    const ads = new AdMobAds(SAMPLE_UNITS);
    await ads.open();
    google.showInterstitial.mockRejectedValueOnce(new Error("broken"));
    await ads.showBreak();
    expect(listeners.size).toBe(0);
  });
});
