import { MathUtils } from "three";
import type { DonutMod } from "../mods/DonutMod";
import type { Contact } from "../physics/Contact";
import { Surface } from "../physics/Surface";
import type { Game } from "./Game";
import { GameState } from "./GameState";
import type { Run, RunListener } from "./Run";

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

  override enter(): void {
    const { ui, scene, profile, sound } = this.game;
    scene.mode = "aim";
    ui.title.update(profile.best, profile.canBuySomething, sound.muted);
    ui.title.open();
  }

  override leave(): void {
    this.game.ui.title.isAiming = false;
    this.game.ui.title.close();
  }

  override onDragStart(): void {
    this.held = true;
  }

  override onDrag(dx: number, dy: number): void {
    const reach = Math.min(window.innerHeight * 0.27, 260);
    this.pull = MathUtils.clamp(dy / reach, 0, 1);
    this.aim = MathUtils.clamp(-dx / 110, -1, 1);
    this.game.ui.title.isAiming = this.pull > 0.04;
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
    if (!this.held) this.pull = Math.max(0, this.pull - dt * 5);
    if (!this.held && this.pull === 0) this.game.ui.title.isAiming = false;
    this.run.hold(this.pull, this.aim);
    this.game.scene.bandPull = this.pull;
  }

  private launch(): void {
    this.game.sound.launch(this.pull);
    this.game.haptics.tap("heavy");
    this.run.release();
    this.game.go(new RollState(this.game, this.run));
  }
}

/** The donut is on its way. One finger steers, buttons hop and boost. */
class RollState extends GameState implements RunListener {
  private static readonly FULL_STEER = 72; // px
  private finger: number | null = null;
  private steer = 0;
  private time = 0;
  private endWait = 0;
  private toldAboutIcing = false;

  constructor(
    game: Game,
    private readonly run: Run,
  ) {
    super(game);
  }

  override enter(): void {
    this.run.listener = this;
    this.game.scene.mode = "chase";
    this.game.ui.hud.open();
    if (this.game.profile.runs < 3) this.game.ui.hud.say("Slide your finger left or right to steer", 3.2);
  }

  override leave(): void {
    this.run.listener = null;
    this.game.ui.hud.close();
    this.game.sound.roll(0, Surface.Asphalt, false);
    this.game.sound.fizz(false);
  }

  override onDragStart(): void {
    this.finger = 0;
  }

  override onDrag(dx: number): void {
    const full = RollState.FULL_STEER;
    const extra = dx > full ? dx - full : dx < -full ? dx + full : 0;
    if (extra) this.game.input.recentre(extra);
    this.finger = MathUtils.clamp(dx / full, -1, 1);
  }

  override onDragEnd(): void {
    this.finger = null;
  }

  override onKey(key: string): void {
    if (key === "ArrowUp" || key === "KeyW") this.onHop();
    if (key === "Space") this.onFizz();
  }

  override onHop(): void {
    if (this.run.hop.charge < 1 || !this.run.hop.isAvailable) return;
    this.run.hop.request();
    this.game.sound.hop();
    this.game.haptics.tap("medium");
  }

  override onFizz(): void {
    if (this.run.fizz.fire()) this.game.haptics.tap("heavy");
  }

  override update(dt: number): void {
    const { run, game } = this;
    this.time += dt;
    const wish = this.finger ?? game.keyboard.steer;
    this.steer += (wish - this.steer) * Math.min(1, dt * 14);
    run.steering.steer = this.steer;
    run.advance(dt);

    const { footing } = run.world;
    game.sound.roll(run.speed, footing.surface, footing.grounded);
    game.sound.fizz(run.fizz.isBurning);
    game.ui.hud.update(run);
    this.teachIcing(footing.surface);

    if (run.reachedCup || run.phase === "over") this.endWait += dt;
    if (this.endWait > (run.reachedCup ? 3.2 : 0.35)) game.go(new ResultState(game, run));
  }

  onCoin(coin: Parameters<RunListener["onCoin"]>[0]): void {
    this.game.scene.effects.onCoin(coin);
    this.game.sound.coin();
  }

  onSmash(prop: Parameters<RunListener["onSmash"]>[0], coins: number): void {
    this.game.scene.effects.onSmash(prop, coins);
    this.game.sound.smash();
    this.game.haptics.tap("medium");
    this.game.ui.hud.float(`+${coins}`);
  }

  onImpact(speed: number, contact: Contact): void {
    if (contact.target) return; // counted as a smash
    this.game.scene.effects.onImpact(speed, contact);
    const force = MathUtils.clamp(speed / 9, 0, 1);
    if (force < 0.18) return;
    this.game.sound.thud(force);
    this.game.haptics.tap(force > 0.55 ? "heavy" : "medium");
  }

  onSplash(): void {
    this.game.scene.effects.onSplash();
    this.game.scene.mode = "cup";
    this.game.sound.splash();
    this.game.haptics.tap("heavy");
    this.game.ui.hud.say("Dunked!", 3);
  }

  private teachIcing(surface: Surface): void {
    if (this.toldAboutIcing || this.time < 3.4 || this.game.profile.runs > 1 || surface !== Surface.Icing) return;
    this.toldAboutIcing = true;
    this.game.ui.hud.say("Pink icing is slippery: stay on it to keep your speed", 3);
  }
}

/** The run is over. Pay the coins and show what happened. */
class ResultState extends GameState {
  constructor(
    game: Game,
    private readonly run: Run,
  ) {
    super(game);
  }

  override enter(): void {
    const { profile, scene, ui } = this.game;
    const reward = profile.finishRun(this.run);
    this.game.save();
    scene.mode = this.run.reachedCup ? "cup" : "rest";
    ui.result.show(this.run, reward, profile.canBuySomething);
    scene.coveredByUi = ui.result.coverage;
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
}

/** Spend coins on mods. The donut in the picture changes at once. */
export class KitchenState extends GameState {
  override enter(): void {
    this.game.newRun();
    this.game.scene.mode = "kitchen";
    this.game.ui.kitchen.refresh();
    this.game.ui.kitchen.open();
    this.game.scene.coveredByUi = this.game.ui.kitchen.coverage;
  }

  override leave(): void {
    this.game.ui.kitchen.close();
    this.game.scene.coveredByUi = 0;
  }

  override onBuy(mod: DonutMod): void {
    const { profile, scene, sound, haptics, ui } = this.game;
    if (!profile.buy(mod)) return;
    sound.unlock();
    sound.buy();
    haptics.tap("medium");
    scene.dress(profile.loadout);
    scene.celebrateMod();
    ui.kitchen.refresh();
    this.game.save();
  }
}
