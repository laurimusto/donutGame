import type { SoundKit } from "../audio/SoundKit";
import type { DragInput } from "../input/DragInput";
import type { Keyboard } from "../input/Keyboard";
import { Level } from "../level/Level";
import type { LevelPlan } from "../level/LevelPlan";
import { DailyStreet } from "../level/streets/DailyStreet";
import type { Outfit } from "../looks/Cosmetic";
import type { DonutMod } from "../mods/DonutMod";
import { ModLoadout } from "../mods/ModLoadout";
import type { Haptics } from "../platform/Haptics";
import type { Leaderboard } from "../platform/Leaderboard";
import type { Sharer } from "../platform/Sharer";
import type { GameScene } from "../render/GameScene";
import type { SaveStore } from "../save/SaveStore";
import type { Till } from "../shop/Till";
import type { Curtain } from "../ui/Curtain";
import { GameUi, type GameView } from "../ui/GameUi";
import type { GameState } from "./GameState";
import type { PlayerProfile, RunReport } from "./PlayerProfile";
import { Run } from "./Run";
import { AimState } from "./states/AimState";
import { BenchState } from "./states/BenchState";
import { BoardState, KitchenState, LooksState, ShopState, StreetsState } from "./states/sheets";

const LONGEST_FRAME = 0.1; // s

export interface GameParts {
  level: Level;
  daily: DailyStreet;
  scene: GameScene;
  profile: PlayerProfile;
  store: SaveStore;
  input: DragInput;
  keyboard: Keyboard;
  haptics: Haptics;
  leaderboard: Leaderboard;
  sharer: Sharer;
  till: Till;
  curtain: Curtain;
  sound: SoundKit;
  uiRoot: HTMLElement;
}

/** Holds the parts together and runs the clock. The states do the rest. */
export class Game implements GameView {
  readonly scene: GameScene;
  readonly profile: PlayerProfile;
  readonly input: DragInput;
  readonly keyboard: Keyboard;
  readonly haptics: Haptics;
  readonly leaderboard: Leaderboard;
  readonly sharer: Sharer;
  readonly till: Till;
  readonly sound: SoundKit;
  readonly ui: GameUi;

  private readonly store: SaveStore;
  private readonly curtain: Curtain;
  private level: Level;
  private today: DailyStreet;
  private state!: GameState;
  private lastTime = 0;
  private nextFrame = 0;

  constructor(parts: GameParts) {
    this.level = parts.level;
    this.today = parts.daily;
    this.scene = parts.scene;
    this.profile = parts.profile;
    this.store = parts.store;
    this.input = parts.input;
    this.keyboard = parts.keyboard;
    this.haptics = parts.haptics;
    this.leaderboard = parts.leaderboard;
    this.sharer = parts.sharer;
    this.till = parts.till;
    this.curtain = parts.curtain;
    this.sound = parts.sound;

    this.ui = new GameUi(parts.uiRoot, {
      roll: () => this.go(new AimState(this)),
      openKitchen: () => this.go(new KitchenState(this)),
      openStreets: () => this.go(new StreetsState(this)),
      openLooks: () => this.go(new LooksState(this)),
      openShop: () => this.go(new ShopState(this)),
      openBoard: (street) => this.go(new BoardState(this, street)),
      travel: (street) => void this.travel(street),
      toggleSound: () => this.toggleSound(),
      hop: () => this.state.onHop(),
      fizz: () => this.state.onFizz(),
      upgrade: (mod) => this.state.onUpgrade(mod),
      turnKitchen: (part) => this.state.onTurnTo(part),
      openBench: () => this.go(new BenchState(this)),
      takeShape: (idea) => this.state.onShapeIdea(idea),
      tryLook: (item) => this.state.onTryLook(item),
      takeLook: (item) => this.state.onTakeLook(item),
      share: (text) => this.sharer.share(text),
    });
    this.till.onDelivery = (product) => this.state.onDelivery(product);
    this.keyboard.onPress = (key) => this.state.onKey(key);
  }

  get plan(): LevelPlan {
    return this.level.plan;
  }

  get daily(): DailyStreet {
    return this.today;
  }

  get isDaily(): boolean {
    return this.plan.id === DailyStreet.ID;
  }

  /** Your own upgrades, or today's donut that everybody gets. */
  get loadout(): ModLoadout {
    return this.isDaily ? new ModLoadout(this.profile.loadout.catalogue, this.today.recipe) : this.profile.loadout;
  }

  start(): void {
    this.profile.scores.keepOnly(DailyStreet.ID, this.today.day);
    this.go(new AimState(this));
    this.scene.camera.cut();
    this.resume();
    // Both ask Apple something, so the game does not wait for them.
    void this.till.open();
    void this.leaderboard.signIn();
  }

  go(next: GameState): void {
    this.state?.leave();
    this.state = next;
    this.input.listener = next;
    next.enter();
  }

  /** Resets the street and puts a fresh donut in the slingshot. */
  newRun(): Run {
    this.level.reset();
    const { loadout } = this;
    const run = new Run(this.level, loadout.build());
    this.scene.show(run, loadout, this.profile.wardrobe.outfit, this.profile.scores.furthest(this.plan.id));
    return run;
  }

  /** Shows the player's own donut and slingshot again, after an upgrade. */
  rebuild(): void {
    this.level.reset();
    const { loadout, wardrobe, scores } = this.profile;
    this.scene.show(new Run(this.level, loadout.build()), loadout, wardrobe.outfit, scores.furthest(this.plan.id));
  }

  /** Changes the donut on screen to the player's own one, for example while trying something on. */
  dress(outfit: Outfit = this.profile.wardrobe.outfit): void {
    this.scene.dress(this.profile.loadout, outfit);
  }

  /** Books a finished run and tells the online list about a new best. */
  finish(run: Run): RunReport {
    const report = this.profile.finishRun(run, this.plan, this.today.day);
    this.save();
    // Whoever rolls past midnight is still on the street of yesterday. That does not count today.
    const isCurrent = !this.isDaily || DailyStreet.today().day === this.today.day;
    if (report.isBest && isCurrent) void this.leaderboard.submit(this.plan.id, report.score);
    return report;
  }

  /** Buys the next level of an upgrade with coins. */
  upgrade(mod: DonutMod): boolean {
    if (!this.profile.buy(mod)) return false;
    this.sound.unlock();
    this.sound.buy();
    this.haptics.tap("medium");
    this.save();
    return true;
  }

  /** Goes to another street. Building it takes a moment, so a curtain falls. */
  async travel(street: string): Promise<void> {
    this.refreshDay();
    const plan = street === DailyStreet.ID ? this.today.plan : this.profile.atlas.find(street);
    if (!plan || !this.profile.atlas.isOpen(street)) return;
    if (plan !== this.plan) {
      await this.curtain.fall("Paving the street");
      try {
        const level = new Level(plan);
        await this.scene.enter(level);
        this.level = level;
        this.profile.street = street;
        this.save();
      } catch {
        // On a website the pictures of a new street may not arrive. The old street is still there.
        await this.curtain.tell("No connection. This street has to wait");
      }
    }
    this.go(new AimState(this));
    this.curtain.rise();
  }

  /** A new day brings a new Daily Street with an empty list. */
  refreshDay(): void {
    const day = DailyStreet.dayOf(new Date());
    if (day === this.today.day) return;
    const wasDaily = this.isDaily;
    this.today = new DailyStreet(day);
    this.profile.scores.keepOnly(DailyStreet.ID, day);
    if (wasDaily) void this.travel(DailyStreet.ID);
  }

  get current(): GameState {
    return this.state;
  }

  /** One frame. Films call it themselves, with a fixed `dt`. */
  frame(dt: number): void {
    this.state.update(dt);
    this.scene.render(dt);
  }

  save(): void {
    void this.store.save(this.profile.toSave());
  }

  /** Call when the app goes to the background. */
  pause(): void {
    cancelAnimationFrame(this.nextFrame);
    this.sound.pause();
  }

  resume(): void {
    cancelAnimationFrame(this.nextFrame); // never two loops at once
    this.lastTime = performance.now();
    this.nextFrame = requestAnimationFrame(this.tick);
    this.sound.wake();
  }

  private readonly tick = (now: number): void => {
    const dt = Math.min(LONGEST_FRAME, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.frame(dt);
    this.nextFrame = requestAnimationFrame(this.tick);
  };

  private toggleSound(): boolean {
    this.sound.unlock();
    this.sound.muted = !this.sound.muted;
    this.profile.muted = this.sound.muted;
    this.save();
    return this.sound.muted;
  }
}
