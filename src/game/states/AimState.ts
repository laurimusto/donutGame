import { MathUtils } from "three";
import type { Game } from "../Game";
import { GameState } from "../GameState";
import { QUIPS } from "../quips";
import type { Run } from "../Run";
import { StartStyle } from "../StartStyle";
import { RollState } from "./RollState";

/** The finger has to move this far before the game knows what it wants, px. */
const DECIDE = 10;
/** Radians for one pixel of the finger. */
const TURN = 0.0078;
const TILT = 0.0055;
/** Radians per second, with the arrow keys. */
const KEY_TURN = 2;

/** After this many seconds without a touch the donut gets bored. */
const BORING = 24;

/** What the finger does right now. */
type Grip = "nothing" | "pull" | "look";

/**
 * The donut sits in the band. Pull it back and let go to launch. A finger that
 * goes to the side instead turns the camera.
 */
export class AimState extends GameState {
  private pull = 0;
  private aim = 0;
  private grip: Grip = "nothing";
  private seenX = 0;
  private seenY = 0;
  private lastTick = 0;
  private waited = 0;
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

  override onDragStart(x: number, y: number): void {
    this.seenX = this.seenY = 0;
    this.take(this.game.scene.isOnDonut(x, y) ? "pull" : "nothing");
  }

  override onDrag(dx: number, dy: number): void {
    if (this.grip === "nothing" && Math.hypot(dx, dy) > DECIDE) this.take(dy > Math.abs(dx) * 0.8 ? "pull" : "look");
    if (this.grip === "pull") this.stretch(dx, dy);
    else if (this.grip === "look") this.look(dx, dy);
  }

  override onDragEnd(): void {
    const { grip } = this;
    this.take("nothing");
    this.game.sound.unlock();
    if (grip === "pull" && this.pull >= 0.12) this.launch();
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
    this.waited += dt;
    if (this.waited > BORING && this.game.profile.runs > 0) {
      this.waited = 0;
      this.game.ui.title.tell(QUIPS.idle.pick());
    }
    if (this.grip !== "pull") {
      this.pull = Math.max(0, this.pull - dt * 5);
      this.game.ui.title.power = this.pull;
    }
    const { steer } = this.game.keyboard;
    if (steer !== 0) this.game.scene.camera.turn(steer * KEY_TURN * dt, 0);
    this.game.ui.title.isLooking = this.grip === "look" || steer !== 0;
    this.run.hold(this.pull, this.aim);
    this.game.scene.bandPull = this.pull;
  }

  private take(grip: Grip): void {
    this.waited = 0;
    this.grip = grip;
    if (grip === "pull") this.game.scene.camera.swingBack();
  }

  private stretch(dx: number, dy: number): void {
    this.pull = MathUtils.clamp(dy / AimState.reach, 0, 1);
    this.aim = MathUtils.clamp(-dx / 110, -1, 1);
    this.game.ui.title.power = this.pull;
    this.game.ui.title.style = new StartStyle(this.pull).text;
    if (Math.abs(this.pull - this.lastTick) > 0.09) {
      this.lastTick = this.pull;
      this.game.sound.stretch(this.pull);
      this.game.haptics.tap("light");
    }
  }

  /** The street turns with the finger, as if you hold it. */
  private look(dx: number, dy: number): void {
    this.game.scene.camera.turn((this.seenX - dx) * TURN, (dy - this.seenY) * TILT);
    [this.seenX, this.seenY] = [dx, dy];
  }

  private launch(): void {
    const { scene, sound, haptics } = this.game;
    if (scene.camera.isTurned) scene.camera.cut();
    sound.launch(this.pull);
    haptics.tap("heavy");
    scene.effects.launch(this.pull);
    this.run.release();
    this.game.tilt.calibrate();
    this.game.go(new RollState(this.game, this.run));
  }
}
