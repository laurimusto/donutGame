import type { SoundKit } from "../audio/SoundKit";
import type { DragInput } from "../input/DragInput";
import type { Keyboard } from "../input/Keyboard";
import { Level } from "../level/Level";
import type { LevelPlan } from "../level/LevelPlan";
import { DailyStreet } from "../level/streets/DailyStreet";
import type { Outfit } from "../looks/Cosmetic";
import type { DonutMod } from "../mods/DonutMod";
import type { Haptics } from "../platform/Haptics";
import type { Leaderboard } from "../platform/Leaderboard";
import type { Sharer } from "../platform/Sharer";
import type { GameScene } from "../render/GameScene";
import type { SaveStore } from "../save/SaveStore";
import type { Till } from "../shop/Till";
import type { Curtain } from "../ui/Curtain";
import { GameUi, type GameView } from "../ui/GameUi";
import type { GameState } from "./GameState";
import type { RivalTapes } from "./ghosts/RivalTapes";
import type { Outing } from "./outings/Outing";
import { DailyOuting, StreetOuting } from "./outings/StreetOuting";
import { TripOuting } from "./outings/TripOuting";
import type { PlayerProfile, RunReport } from "./PlayerProfile";
import { Run } from "./Run";
import { BenchState } from "./states/BenchState";
import { BoardState, KitchenState, LooksState, ShopState, StreetsState, TripState } from "./states/sheets";
import { TripRoute } from "./trip/TripRoute";

const LONGEST_FRAME = 0.1; // s

export interface GameParts {
  level: Level;
  daily: DailyStreet;
  scene: GameScene;
  profile: PlayerProfile;
  store: SaveStore;
  /** With the runs for the first street already loaded. */
  rivalTapes: RivalTapes;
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
  private readonly rivalTapes: RivalTapes;
  private readonly curtain: Curtain;
  private level: Level;
  private today: DailyStreet;
  private outingNow!: Outing;
  private state!: GameState;
  private lastTime = 0;
  private nextFrame = 0;

  constructor(parts: GameParts) {
    this.level = parts.level;
    this.today = parts.daily;
    this.scene = parts.scene;
    this.profile = parts.profile;
    this.store = parts.store;
    this.rivalTapes = parts.rivalTapes;
    this.input = parts.input;
    this.keyboard = parts.keyboard;
    this.haptics = parts.haptics;
    this.leaderboard = parts.leaderboard;
    this.sharer = parts.sharer;
    this.till = parts.till;
    this.curtain = parts.curtain;
    this.sound = parts.sound;

    this.ui = new GameUi(parts.uiRoot, {
      roll: () => this.go(this.outing.begin(this)),
      again: () => this.again(),
      openOverview: () => this.go(this.outing.overview(this)),
      openKitchen: () => this.go(new KitchenState(this)),
      openStreets: () => this.go(new StreetsState(this)),
      openLooks: () => this.go(new LooksState(this)),
      openShop: () => this.go(new ShopState(this)),
      openBoard: (street) => this.go(new BoardState(this, street)),
      travel: (street) => void this.travel(street),
      openTrip: () => this.go(new TripState(this)),
      startTrip: () => void this.startTrip(),
      driveOn: () => void this.driveOn(),
      takeRecipe: (recipe) => this.state.onRecipe(recipe),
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

  /** What the player is out for. */
  get outing(): Outing {
    return this.outingNow;
  }

  start(): void {
    this.profile.startDay(this.today.day);
    this.profile.street = this.plan.id;
    this.setOut();
    this.go(this.outing.begin(this));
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
    const { outing, profile } = this;
    this.level.reset();
    this.level.crumbs.leaveOut(profile.crumbs.on(this.plan.id));
    const { spec, rules } = outing.bake();
    const run = new Run(this.level, spec, rules);
    this.scene.show(run, { mods: outing.loadout.toJSON(), outfit: profile.wardrobe.outfit, furthest: outing.furthest, racers: outing.racers });
    return run;
  }

  /** Shows the player's own donut and slingshot again, after an upgrade. */
  rebuild(): void {
    this.level.reset();
    const { loadout, wardrobe } = this.profile;
    const { furthest, racers } = this.outing;
    this.scene.show(new Run(this.level, loadout.build()), { mods: loadout.toJSON(), outfit: wardrobe.outfit, furthest, racers });
  }

  /** Changes the donut on screen to the player's own one, for example while trying something on. */
  dress(outfit: Outfit = this.profile.wardrobe.outfit): void {
    const { loadout } = this.profile;
    this.scene.dress(loadout.build(), loadout.toJSON(), outfit);
  }

  /** Books a finished run and tells the online list about a new best. */
  finish(run: Run): RunReport {
    const { outing } = this;
    const report = outing.finish(run);
    this.save();
    if (outing.isForTheWorld(report)) void this.leaderboard.submit(outing.id, report.trip?.total ?? report.score);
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

  /** Goes to another street of the list. */
  async travel(street: string): Promise<void> {
    this.refreshDay();
    if (street === TripRoute.ID) return this.go(new TripState(this));
    const plan = street === DailyStreet.ID ? this.today.plan : this.profile.atlas.find(street);
    if (plan && this.profile.atlas.isOpen(street)) await this.moveTo(plan, "Paving the street");
  }

  /** Leaves for a new road trip. */
  async startTrip(): Promise<void> {
    if (!this.profile.atlas.isOpen(TripRoute.ID)) return;
    this.profile.startTrip(Math.floor(Math.random() * 1e6), this.today.day);
    await this.driveOn();
  }

  /** To the street where the road trip is now. */
  async driveOn(): Promise<void> {
    const { trip } = this.profile;
    if (!trip) return this.startTrip();
    await this.moveTo(trip.stop.plan, trip.stop.number === 1 ? "Packing the donuts" : "Driving on");
  }

  /** Once more. After the end of a road trip that means a new one. */
  again(): void {
    if (this.outing instanceof TripOuting && this.outing.trip.isOver) void this.startTrip();
    else this.go(this.outing.begin(this));
  }

  /** Building a street takes a moment, so a curtain falls. */
  private async moveTo(plan: LevelPlan, text: string): Promise<void> {
    if (plan !== this.plan) {
      await this.curtain.fall(text);
      try {
        const level = new Level(plan);
        await Promise.all([this.scene.enter(level), this.rivalTapes.load(plan.id)]);
        this.level = level;
        this.profile.street = plan.id;
        this.setOut();
        this.save();
      } catch {
        // On a website the pictures of a new street may not arrive. The old street is still there.
        await this.curtain.tell("No connection. This street has to wait");
      }
    }
    this.go(this.outing.begin(this));
    this.curtain.rise();
  }

  /** Finds out what the player is out for on the street that was just built. */
  private setOut(): void {
    const { profile, plan, today } = this;
    if (profile.trip && plan === profile.trip.stop.plan) this.outingNow = new TripOuting(profile, profile.trip);
    else if (plan.id === DailyStreet.ID) this.outingNow = new DailyOuting(profile, today);
    else this.outingNow = new StreetOuting(profile, plan, this.rivalTapes.of(plan.id));
  }

  /** A new day brings a new Daily Street with an empty list. */
  refreshDay(): void {
    const day = DailyStreet.dayOf(new Date());
    if (day === this.today.day) return;
    const wasDaily = this.outing instanceof DailyOuting;
    this.today = new DailyStreet(day);
    this.profile.startDay(day);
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
