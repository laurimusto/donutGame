import type { Game } from "../Game";
import { GameState } from "../GameState";
import type { RunReport } from "../PlayerProfile";
import type { Run } from "../Run";
import type { Recipe } from "../trip/Recipe";

/** A cup on the road trip: take one of three recipes along, then drive on. */
export class ChoiceState extends GameState {
  private report: RunReport | null = null;
  private run: Run | null;

  /** @param run the run that just reached the cup. Without it the player comes back from a break. */
  constructor(game: Game, run: Run | null = null) {
    super(game);
    this.run = run;
  }

  override enter(): void {
    const { game } = this;
    if (this.run && !this.report) {
      this.report = game.finish(this.run);
      game.scene.mode = "cup";
      game.sound.fanfare();
      game.haptics.tap("heavy");
    } else {
      this.run = game.newRun();
      game.scene.mode = "aim";
    }
    game.ui.choice.refresh(game.profile.trip!, this.report);
    game.ui.choice.open();
    game.scene.coveredByUi = game.ui.choice.coverage;
  }

  override leave(): void {
    this.game.ui.choice.close();
    this.game.scene.coveredByUi = 0;
  }

  override update(dt: number): void {
    this.run?.advance(dt); // the donut keeps floating
  }

  override onRecipe(recipe: Recipe): void {
    const { profile, sound, haptics } = this.game;
    if (!profile.trip?.isChoosing) return; // tapped twice
    profile.trip.take(recipe);
    sound.unlock();
    sound.buy();
    haptics.tap("medium");
    this.game.save();
    void this.game.driveOn();
  }
}
