import { HEAVY } from "../../render/RunEffects";
import { SlowMotion } from "../SlowMotion";
import { MathUtils, type Vector3 } from "three";
import type { RoadMood } from "../../level/BoardPlan";
import type { Prop } from "../../level/Prop";
import type { DonutBody } from "../../physics/DonutBody";
import type { Bridge } from "../../level/Bridge";
import type { Crumb } from "../../level/CrumbField";
import type { LuckyGate, LuckyLane } from "../../level/LuckyGate";
import type { Contact } from "../../physics/Contact";
import { Surface } from "../../physics/Surface";
import type { Game } from "../Game";
import { GameState } from "../GameState";
import type { Target } from "../outings/Outing";
import type { TimeRecord } from "../TimeBook";
import type { Run, RunListener } from "../Run";

/** What the colours of the special roads mean. */
const MOOD_LESSONS: Readonly<Record<RoadMood, string>> = {
  risk: "Red is risky: many coins, easy to fall",
  safe: "Green is safe",
  luck: "Purple is pure luck. Pick a door!",
};
/** It gets dark this far before the end of a world, m. */
const DUSK = 62;
/** Everything is this much slower than the clock of the game, so there is time to think. */
const TEMPO = 0.82;
const LESSON_TEMPO = 0.7;
/** A text of the school stays this long, and time is slow for almost as long. Seconds. */
const READING = 5;
/** What the way into the coffee looked like. */
const dunkName = ({ axis, speed }: DonutBody): string => {
  if (Math.abs(axis.y) > 0.6) return "Belly flop!";
  return speed > 27 ? "Cannonball!" : speed > 17 ? "Slam dunk!" : "Dunked!";
};

const STUNT_NAMES = { close: "Close!", over: "Over it!", air: "Big air!" } as const;

/** The donut is on its way. The player steers in the way that was chosen. Buttons jump and boost. */
export class RollState extends GameState implements RunListener {
  /** Somebody else steers: the bot in the films. */
  private wheelWish: number | null = null;
  private time = 0;
  private endWait = 0;
  /** 1 for the first world of an endless run. */
  private world = 1;
  private isMovingOn = false;
  private toldAboutIcing = false;
  private toldAboutCrumbs = false;
  private tipsRead = 0;
  private readonly slowMotion = new SlowMotion();
  private splitsCalled = 0;
  /** The best time here so far. */
  private readonly record: TimeRecord | null;
  /** Scores that are still to pass, the next one first. */
  private readonly targets: Target[];

  constructor(
    game: Game,
    readonly run: Run,
  ) {
    super(game);
    this.targets = [...game.outing.targets];
    this.record = game.outing.donuts === null ? game.profile.times.of(game.outing.id) : null;
  }

  override enter(): void {
    this.run.listener = this;
    if (this.run.level.plan.leadsOn) this.game.lookAhead(2);
    this.game.scene.mode = "chase";
    this.game.ui.hud.place = this.game.outing.donuts === null ? "" : `${this.game.outing.title}, `;
    this.game.ui.hud.follow(this.game.outing.racers);
    this.game.ui.hud.open();
    const { controls, profile, ui } = this.game;
    controls.current.begin();
    controls.buttons.begin();
    ui.hud.hasWheel = controls.current.id === "buttons";
    if (profile.runs < 3 && !this.run.level.plan.tips) ui.hud.say(`${controls.words.steer} to steer`, 3.2);
  }

  /** In the endless run every street ends in a tunnel. Its dark hides that the next one is being built. */
  private watchTunnel(): void {
    const { run, game } = this;
    const { plan } = run.level;
    if (!plan.leadsOn) return;
    if (run.here > plan.length - DUSK) game.ui.hud.isDark = true;
    if (!run.isInTunnel || this.isMovingOn) return;
    this.isMovingOn = true;
    this.world++;
    void game.leaveTunnel(run, this.world).then(() => {
      this.isMovingOn = false;
      game.ui.hud.isDark = false;
      game.ui.hud.say(`World ${this.world}`, 2);
      game.sound.stunt(1);
      game.lookAhead(this.world + 1);
    });
  }

  override leave(): void {
    this.game.ui.hud.isDark = false;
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
    if (this.game.controls.current.press()) this.onHop();
  }

  override onDrag(dx: number, _dy: number, x: number, y: number): void {
    if (this.game.controls.current.drag(this.time, dx, x, y)) this.onHop();
  }

  override onDragEnd(): void {
    this.game.controls.current.lift();
  }

  /** Steers without a hand, for the bot in the films. */
  set wheel(steer: number) {
    this.wheelWish = MathUtils.clamp(steer, -1, 1);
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

  /** Seconds in the game for one second of the player. */
  private get tempo(): number {
    return this.run.level.plan.tips ? LESSON_TEMPO : TEMPO;
  }

  override update(real: number): void {
    const dt = real * this.tempo * this.slowMotion.pass(real);
    const { run, game } = this;
    this.time += real;
    const { position, velocity } = run.donut;
    run.steering.steer = this.wheelWish ?? game.controls.steer({ x: position.x, drift: velocity.x, power: run.steering.power }, dt);
    run.advance(dt);

    const { footing } = run.world;
    game.sound.roll(run.speed, footing.surface, footing.grounded);
    game.sound.fizz(run.fizz.isBurning || run.turbo.isBurning);
    game.sound.icing(run.isOnIcing);
    game.ui.hud.update(run, dt);
    this.watchTargets();
    this.teachIcing(footing.surface);
    this.teachCrumbs();
    this.teachRoads();
    this.teachJump();
    this.readTips();
    this.callSplits();
    this.watchTunnel();

    if (run.reachedCup || run.phase === "over") this.endWait += real;
    if (this.endWait > (run.reachedCup ? 3 : run.isShredded ? 2 : 1)) game.go(game.outing.next(game, run));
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

  onTreasure(chest: Prop, coins: number): void {
    this.effects.onTreasure(chest, coins);
    this.game.sound.fanfare();
    this.game.haptics.tap("heavy");
    this.game.ui.hud.say(`Hidden treasure! +${coins} coins`, 2);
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

  onCrumb(crumb: Crumb): void {
    this.effects.onCrumb(crumb);
    this.game.sound.fanfare();
    this.game.haptics.tap("heavy");
    const { crumbs } = this.run.level;
    const found = crumbs.items.filter(({ taken }) => taken).length;
    this.game.ui.hud.say(`Golden crumb! ${found} of ${crumbs.items.length}`, 2.4);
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

  onBridge(bridge: Bridge, points: number, coins: number): void {
    this.effects.onBridge(bridge, points, coins);
    if (!bridge.plan.hasRails) this.game.sound.buy();
    this.game.sound.stunt(1);
    this.game.haptics.tap("medium");
    this.game.ui.hud.float(`${bridge.plan.hasRails ? "Over the bridge!" : "Didn't fall!"} +${points}, ${coins} coins`);
  }

  onLeap(points: number, coins: number): void {
    this.effects.onLeap(points, coins);
    this.game.sound.stunt(1);
    this.game.haptics.tap("light");
    this.game.ui.hud.float(`Cleared the hole! +${points}, ${coins} coins`);
  }

  onLuck(gate: LuckyGate, lane: LuckyLane): void {
    this.effects.onLuck(gate, lane);
    this.game.sound.luck(lane.fortune.kind);
    this.game.haptics.tap("heavy");
    this.game.ui.hud.say(lane.fortune.title, 1.6);
  }

  onImpact(speed: number, contact: Contact): void {
    if (contact.target) return; // counted as a smash
    this.effects.onImpact(speed, contact);
    const force = MathUtils.clamp(speed / 9, 0, 1);
    if (force < 0.18) return;
    this.game.sound.thud(force);
    if (speed >= HEAVY) this.game.sound.boom();
    this.game.haptics.tap(force > 0.55 ? "heavy" : "medium");
  }

  onSave(savesLeft: number, byShield: boolean): void {
    this.effects.onSave(savesLeft, byShield);
    if (byShield) this.game.sound.shatter();
    this.game.sound.boing();
    this.game.haptics.tap("heavy");
    const saved = byShield ? "Saved by the shield!" : "Saved by the crust!";
    this.game.ui.hud.say(savesLeft > 0 && savesLeft < 20 && !byShield ? `${saved} ${savesLeft} left` : saved, 1.4);
  }

  onShred(velocity: Vector3): void {
    this.effects.onShred(velocity);
    this.game.scene.shred(velocity);
    this.game.sound.boom();
    this.game.sound.smash();
    this.game.haptics.tap("heavy");
    this.game.ui.hud.say("Crumbs!", 1.6);
  }

  onSplash(points: number): void {
    this.effects.onSplash(points);
    this.game.scene.mode = "cup";
    this.game.sound.boom();
    this.game.sound.splash();
    this.game.ui.hud.splat();
    this.game.haptics.tap("heavy");
    this.game.ui.hud.say(`${dunkName(this.run.donut)} +${points}`, 3);
  }

  /** Counts down to the next score on the list, and tells the player when it falls behind. */
  private watchTargets(): void {
    const { hud } = this.game.ui;
    const next = this.targets[0];
    // At the coffee the result sheet tells the rest.
    const isShown = next !== undefined && !this.run.reachedCup;
    hud.goal = isShown ? { name: next.name, points: next.score - this.run.score } : null;
    if (!isShown || this.run.score < next.score) return;
    this.targets.shift();
    hud.say(next.cheer, 1.8);
    this.game.sound.buy();
  }

  /** Explains each kind of special road once, when the first one comes up. */
  private teachRoads(): void {
    const { run, game } = this;
    if (run.level.plan.tips) return;
    const s = run.here;
    const isComing = (at: number) => at - s > 24 && at - s < 58;
    const { boards, gates } = run.level.plan;
    const mood = boards.find(({ at }) => isComing(at))?.mood ?? (gates.some(({ at }) => isComing(at)) ? "luck" : null);
    if (mood && game.profile.lessons.isNew(mood)) game.ui.hud.say(MOOD_LESSONS[mood], 2.2);
  }

  /** The words that belong to a street that teaches. */
  private readTips(): void {
    const { tips = [] } = this.run.level.plan;
    const tip = tips[this.tipsRead];
    if (!tip || this.run.distance < tip.at) return;
    this.tipsRead++;
    const { words } = this.game.controls;
    this.game.ui.hud.say(tip.text.replace("{steer}", words.steer).replace("{jump}", words.jump), READING);
    this.slowMotion.start(READING - 1.5);
  }

  /** At a quarter, half and three quarters of the street: faster or slower than your best time? */
  private callSplits(): void {
    const { splits } = this.run;
    if (splits.length === this.splitsCalled) return;
    const i = this.splitsCalled++;
    const best = this.record?.splits[i];
    if (best !== undefined) this.game.ui.hud.split(splits[i]! - best);
  }

  /** Before the first hole in an upper floor. */
  private teachJump(): void {
    const { run, game } = this;
    if (!run.level.plan.tips && run.holeAhead < run.donut.speed * 1.3 && game.profile.lessons.isNew("jump")) game.ui.hud.say(`A hole! ${game.controls.words.jump} to jump`, 2);
  }

  /** Until the first one is found, the game tells where to look. */
  private teachCrumbs(): void {
    const { run, game } = this;
    if (this.toldAboutCrumbs || game.profile.crumbs.total > 0 || run.crumbs.length > 0) return;
    const { x, z } = run.donut.position;
    const near = run.level.crumbs.items.find(({ position, taken }) => !taken && z - position.z > 0 && z - position.z < 62);
    if (!near) return;
    this.toldAboutCrumbs = true;
    const side = near.position.x - x;
    const where = run.level.plan.crumbs![near.index]!.height > 2 ? "up in the air" : Math.abs(side) < 1.5 ? "straight ahead" : side < 0 ? "on the left" : "on the right";
    game.ui.hud.say(`A golden crumb, ${where}!`, 2);
  }

  private teachIcing(surface: Surface): void {
    if (this.toldAboutIcing || this.run.level.plan.tips || this.game.profile.runs > 1 || surface !== Surface.Icing) return;
    this.toldAboutIcing = true;
    this.game.ui.hud.say("Pink icing pushes you: stay on it!", 2.4);
  }
}
