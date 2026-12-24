import type { DonutMod } from "../../mods/DonutMod";
import { Coach } from "../Coach";
import type { Game } from "../Game";
import { GameState } from "../GameState";
import type { RunReport } from "../PlayerProfile";
import type { Run } from "../Run";
import { AimState } from "./AimState";

/** The run is over. Pay the coins and show what happened. */
export class ResultState extends GameState {
  private report!: RunReport;

  constructor(
    game: Game,
    private readonly run: Run,
  ) {
    super(game);
  }

  override enter(): void {
    const { game, run } = this;
    this.report = game.finish(run);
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
    if (key === "Enter") this.game.go(new AimState(this.game));
  }

  /** The upgrade that would have helped, bought right here. */
  override onUpgrade(mod: DonutMod): void {
    if (this.game.upgrade(mod)) this.show();
  }

  private show(): void {
    const { game, run, report } = this;
    // Upgrades do not count in the Daily Street, so there is nothing to advise.
    const advice = game.isDaily ? null : new Coach(game.profile.loadout).advise(run);
    game.ui.result.show(run, report, advice, game);
  }
}
