import { MathUtils } from "three";
import type { Game } from "../Game";
import { GameState } from "../GameState";
import type { Run } from "../Run";
import { RollState } from "./RollState";

/** The donut sits in the band. Pull back to aim, let go to launch. */
export class AimState extends GameState {
  private pull = 0;
  private aim = 0;
  private held = false;
  private lastTick = 0;
  private readonly run: Run;

  constructor(game: Game) {
    super(game);
    this.run = game.newRun();
  }

  /** How far the finger has to move for full power, px. */
  static get reach(): number {
    return Math.min(window.innerHeight * 0.24, 230);
  }

  override enter(): void {
    const { ui, scene } = this.game;
    scene.mode = "aim";
    ui.title.power = 0;
    ui.title.refresh(this.game);
    ui.title.open();
  }

  override leave(): void {
    this.game.ui.title.close();
  }

  override onDragStart(): void {
    this.held = true;
  }

  override onDrag(dx: number, dy: number): void {
    this.pull = MathUtils.clamp(dy / AimState.reach, 0, 1);
    this.aim = MathUtils.clamp(-dx / 110, -1, 1);
    this.game.ui.title.power = this.pull;
    if (Math.abs(this.pull - this.lastTick) > 0.09) {
      this.lastTick = this.pull;
      this.game.sound.stretch(this.pull);
      this.game.haptics.tap("light");
    }
  }

  override onDragEnd(): void {
    this.held = false;
    this.game.sound.unlock();
    if (this.pull < 0.12) return;
    this.launch();
  }

  /** Playing on a computer: space pulls back fully and lets go. */
  override onKey(key: string): void {
    if (key !== "Space") return;
    this.game.sound.unlock();
    this.pull = 1;
    this.run.hold(1, this.aim);
    this.launch();
  }

  override update(dt: number): void {
    if (!this.held) {
      this.pull = Math.max(0, this.pull - dt * 5);
      this.game.ui.title.power = this.pull;
    }
    this.run.hold(this.pull, this.aim);
    this.game.scene.bandPull = this.pull;
  }

  private launch(): void {
    this.game.sound.launch(this.pull);
    this.game.haptics.tap("heavy");
    this.game.scene.effects.launch(this.pull);
    this.run.release();
    this.game.go(new RollState(this.game, this.run));
  }
}
