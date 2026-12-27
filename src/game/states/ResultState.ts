import type { DonutMod } from "../../mods/DonutMod";
import { Coach } from "../Coach";
import type { Game } from "../Game";
import { GameState } from "../GameState";
import type { RunReport } from "../PlayerProfile";
import { QUIPS } from "../quips";
import type { Run } from "../Run";

/** The run is over. Pay the coins and show what happened. */
export class ResultState extends GameState {
  private report!: RunReport;
  private hasWatched = false;
  private quip = "";

  constructor(
    game: Game,
    private readonly run: Run,
  ) {
    super(game);
  }

  override enter(): void {
    const { game, run } = this;
    this.report = game.finish(run);
    this.quip = ResultState.quipFor(run);
    game.scene.mode = run.reachedCup ? "cup" : "rest";
    this.show();
    game.ui.result.open();
    game.scene.coveredByUi = game.ui.result.coverage;
    if (this.report.medals > this.report.medalsBefore) {
      game.sound.fanfare();
      game.haptics.tap("heavy");
    }
  }

  override leave(): void {
    this.game.ui.result.close();
    this.game.scene.coveredByUi = 0;
  }

  override update(dt: number): void {
    this.run.advance(dt); // knocked things keep tumbling, the donut keeps floating
  }

  override onKey(key: string): void {
    if (key === "Enter") void this.game.again();
  }

  /** The upgrade that would have helped, bought right here. */
  override onUpgrade(mod: DonutMod): void {
    if (this.game.upgrade(mod)) this.show();
  }

  /** The same coins once more, for an ad. Once for each run. */
  override onWatchAd(): void {
    if (this.hasWatched) return;
    this.hasWatched = true;
    void this.game.watchAd().then((isEarned) => {
      if (!isEarned) this.hasWatched = false;
      else {
        this.game.profile.earn(this.report.pay.total);
        this.game.save();
        this.game.sound.buy();
        this.report.pay.total *= 2;
      }
      this.show();
    });
  }

  private show(): void {
    const { game, run, report } = this;
    // Where everybody rolls the same donut, an upgrade would not help.
    const advice = game.outing.isOwnDonut ? new Coach(game.profile.loadout).advise(run) : null;
    const canDouble = !this.hasWatched && game.canOfferAd && report.pay.total > 0;
    game.ui.result.show(run, report, advice, game, { quip: this.quip, canDouble });
  }

  private static quipFor(run: Run): string {
    if (run.reachedCup) return QUIPS.cup.pick();
    if (run.isShredded) return QUIPS.shred.pick();
    if (run.oven.isBurnt) return QUIPS.burn.pick();
    if (run.tally.holes > 0) return QUIPS.fall.pick();
    return (run.endedByCrash ? QUIPS.crash : QUIPS.stop).pick();
  }
}
