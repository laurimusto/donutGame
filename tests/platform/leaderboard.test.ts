import { beforeEach, describe, expect, it, vi } from "vitest";

const center = vi.hoisted(() => ({
  signIn: vi.fn(async () => ({ signedIn: true })),
  submitScore: vi.fn(async (_score: { leaderboard: string; value: number }) => {}),
  show: vi.fn(async () => {}),
}));
vi.mock("@capacitor/core", () => ({ registerPlugin: () => center, Capacitor: { getPlatform: () => "ios" } }));
const { createLeaderboard } = await import("../../src/platform/Leaderboard");

describe("Game Center", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sends the best score of the time before the sign-in", async () => {
    const board = createLeaderboard();
    await board.submit("night-fair", 5000);
    await board.submit("night-fair", 3000);
    expect(center.submitScore).not.toHaveBeenCalled();
    await board.signIn();
    expect(board.isAvailable).toBe(true);
    expect(center.submitScore.mock.calls).toEqual([[{ leaderboard: "donutdownhill.score.night_fair", value: 5000 }]]);
  });

  it("tries again after a lost connection", async () => {
    const board = createLeaderboard();
    await board.signIn();
    center.submitScore.mockRejectedValueOnce(new Error("offline"));
    await board.submit("daily", 800);
    await board.submit("daily", 700);
    expect(center.submitScore).toHaveBeenLastCalledWith({ leaderboard: "donutdownhill.score.daily", value: 800 });
  });

  it("stays quiet when the player does not want Game Center", async () => {
    center.signIn.mockRejectedValueOnce(new Error("cancelled"));
    const board = createLeaderboard();
    await board.signIn();
    expect(board.isAvailable).toBe(false);
  });
});
