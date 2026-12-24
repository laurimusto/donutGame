import { MathUtils } from "three";
import type { Contact } from "../../physics/Contact";
import { Surface } from "../../physics/Surface";
import type { Game } from "../Game";
import { GameState } from "../GameState";
import type { Rival } from "../Rivals";
import type { Run, RunListener } from "../Run";

const FULL_STEER = 58; // px
const STUNT_NAMES = { close: "Close!", over: "Over it!", air: "Big air!" } as const;

/** The donut is on its way. One finger steers, buttons hop and boost. */
export class RollState extends GameState implements RunListener {
  private finger: number | null = null;
  private steer = 0;
  private time = 0;
  private endWait = 0;
  private toldAboutIcing = false;
  private rival: Rival | null;

  constructor(
    game: Game,
    readonly run: Run,
  ) {
    super(game);
    this.rival = game.outing.rivals?.after(0) ?? null;
  }

  override enter(): void {
    this.run.listener = this;
    this.game.scene.mode = "chase";
    this.game.ui.hud.place = this.game.outing.donuts === null ? "" : `${this.game.outing.title}, `;
    this.game.ui.hud.open();
    if (this.game.profile.runs < 3) this.game.ui.hud.say("Slide your finger left or right to steer", 3.2);
  }

  override leave(): void {
    this.run.listener = null;
    this.game.ui.hud.close();
    this.game.sound.roll(0, Surface.Asphalt, false);
    this.game.sound.fizz(false);
    this.game.sound.icing(false);
  }

  private get effects(): RunListener {
    return this.game.scene.effects;
  }

  override onDragStart(): void {
    this.finger = 0;
  }

  override onDrag(dx: number): void {
    const extra = dx > FULL_STEER ? dx - FULL_STEER : dx < -FULL_STEER ? dx + FULL_STEER : 0;
    if (extra) this.game.input.recentre(extra);
    const share = MathUtils.clamp(dx / FULL_STEER, -1, 1);
    // Reacts early: a small move of the finger already turns the donut.
    this.finger = Math.sign(share) * Math.abs(share) ** 0.8;
  }

  override onDragEnd(): void {
    this.finger = null;
  }

  /** Steers without a finger, for the bot in the films. */
  set wheel(steer: number) {
    this.finger = MathUtils.clamp(steer, -1, 1);
  }

  override onKey(key: string): void {
    if (key === "ArrowUp" || key === "KeyW") this.onHop();
    if (key === "Space") this.onFizz();
  }

  override onHop(): void {
    if (!this.run.jump()) return;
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
    this.steer += (wish - this.steer) * Math.min(1, dt * 20);
    run.steering.steer = this.steer;
    run.advance(dt);

    const { footing } = run.world;
    game.sound.roll(run.speed, footing.surface, footing.grounded);
    game.sound.fizz(run.fizz.isBurning || run.turbo.isBurning);
    game.sound.icing(run.isOnIcing);
    game.ui.hud.update(run, dt);
    this.watchRivals();
    this.teachIcing(footing.surface);

    if (run.reachedCup || run.phase === "over") this.endWait += dt;
    if (this.endWait > (run.reachedCup ? 3 : 0.3)) game.go(game.outing.next(game, run));
  }

  onCoin(...[coin, points]: Parameters<RunListener["onCoin"]>): void {
    this.effects.onCoin(coin, points);
    this.game.sound.coin();
  }

  onSmash(...[prop, points]: Parameters<RunListener["onSmash"]>): void {
    this.effects.onSmash(prop, points);
    this.game.sound.smash();
    this.game.haptics.tap("medium");
    this.game.ui.hud.float(`+${points}`);
  }

  onPad(...[pad, points]: Parameters<RunListener["onPad"]>): void {
    this.effects.onPad(pad, points);
    this.game.sound.boost();
    this.game.haptics.tap("heavy");
    this.game.ui.hud.float(`Sugar rush! +${points}`);
  }

  onPowerUp(...[powerUp, points, bubble]: Parameters<RunListener["onPowerUp"]>): void {
    this.effects.onPowerUp(powerUp, points, bubble);
    this.game.sound.power(powerUp.kind);
    if (powerUp.kind === "bounce") this.game.sound.boing();
    this.game.haptics.tap("heavy");
    this.game.ui.hud.float(powerUp.title);
  }

  onCrush(...[obstacle, points]: Parameters<RunListener["onCrush"]>): void {
    this.effects.onCrush(obstacle, points);
    this.game.sound.crush();
    this.game.haptics.tap("heavy");
    this.game.ui.hud.float(`Crushed! +${points}`);
  }

  onStunt(...[stunt, points]: Parameters<RunListener["onStunt"]>): void {
    this.game.sound.stunt(stunt.feat === "close" ? 0 : 1);
    this.game.ui.hud.float(`${STUNT_NAMES[stunt.feat]} +${points}`);
  }

  onImpact(speed: number, contact: Contact): void {
    if (contact.target) return; // counted as a smash
    this.effects.onImpact(speed, contact);
    const force = MathUtils.clamp(speed / 9, 0, 1);
    if (force < 0.18) return;
    this.game.sound.thud(force);
    this.game.haptics.tap(force > 0.55 ? "heavy" : "medium");
  }

  onSave(savesLeft: number, byShield: boolean): void {
    this.effects.onSave(savesLeft, byShield);
    if (byShield) this.game.sound.shatter();
    this.game.sound.boing();
    this.game.haptics.tap("heavy");
    const saved = byShield ? "Saved by the shield!" : "Saved by the crust!";
    this.game.ui.hud.say(savesLeft > 0 && !byShield ? `${saved} ${savesLeft} left` : saved, 1.4);
  }

  onSplash(points: number): void {
    this.effects.onSplash(points);
    this.game.scene.mode = "cup";
    this.game.sound.splash();
    this.game.haptics.tap("heavy");
    this.game.ui.hud.say(`Dunked! +${points}`, 3);
  }

  /** Tells the player when a pastry on the highscore list falls behind. */
  private watchRivals(): void {
    // At the coffee the result sheet tells it.
    if (!this.rival || this.run.reachedCup || this.run.score < this.rival.score) return;
    this.game.ui.hud.say(`You passed ${this.rival.name}!`, 1.8);
    this.game.sound.buy();
    this.rival = this.game.outing.rivals?.after(this.run.score) ?? null;
  }

  private teachIcing(surface: Surface): void {
    if (this.toldAboutIcing || this.game.profile.runs > 1 || surface !== Surface.Icing) return;
    this.toldAboutIcing = true;
    this.game.ui.hud.say("Pink icing pushes you: stay on it!", 2.4);
  }
}
