import { describe, expect, it } from "vitest";
import { AdaptiveResolution } from "../../src/render/AdaptiveResolution";

/** Plays `seconds` on a phone whose frame time depends on the resolution. */
const play = (resolution: AdaptiveResolution, seconds: number, frameTime: (ratio: number) => number) => {
  for (let t = 0; t < seconds; ) {
    const dt = frameTime(resolution.pixelRatio);
    resolution.measure(dt);
    t += dt;
  }
};

describe("AdaptiveResolution", () => {
  it("keeps full resolution on a fast phone", () => {
    const resolution = new AdaptiveResolution(2);
    play(resolution, 20, () => 1 / 60);
    expect(resolution.pixelRatio).toBe(2);
  });

  it("goes down until a slow phone is smooth", () => {
    const resolution = new AdaptiveResolution(2);
    play(resolution, 30, (ratio) => 0.007 * ratio ** 2);
    expect(resolution.pixelRatio).toBeLessThan(2);
    expect(0.007 * resolution.pixelRatio ** 2).toBeLessThan(1 / 45);
  });

  it("goes back to full resolution when Low Power Mode is the reason", () => {
    const resolution = new AdaptiveResolution(2);
    play(resolution, 30, () => 1 / 30);
    expect(resolution.pixelRatio).toBe(2);
  });
});
