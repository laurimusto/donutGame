import { describe, expect, it } from "vitest";
import { Flick } from "../../src/input/Flick";

/** A finger that moves in a straight line. True when it counts as a flick. */
const move = (toX: number, toY: number, seconds: number): boolean => {
  const flick = new Flick();
  const steps = Math.ceil(seconds * 60);
  return Array.from({ length: steps + 1 }, (_, i) => flick.follow(i / 60, (toX * i) / steps, (toY * i) / steps)).some(Boolean);
};

describe("a flick up", () => {
  it("counts when it is quick, also while steering a bit", () => {
    expect(move(0, -70, 0.12)).toBe(true);
    expect(move(35, -80, 0.12)).toBe(true);
  });

  it("does not count when the finger steers, wanders up slowly, or goes down", () => {
    expect(move(90, -40, 0.12)).toBe(false);
    expect(move(0, -90, 0.8)).toBe(false);
    expect(move(0, 90, 0.12)).toBe(false);
  });

  it("counts once, and again for the next flick", () => {
    const flick = new Flick();
    const up = (start: number) => [0, 1, 2, 3, 4, 5].filter((i) => flick.follow(start + i / 60, 0, -i * 14)).length;
    expect(up(0)).toBe(1);
    expect(up(1)).toBe(1);
  });
});
