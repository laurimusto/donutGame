import type { AdBreaks } from "../ads/AdBreaks";
import type { Ads } from "../ads/Ads";
import type { SoundKit } from "../audio/SoundKit";
import type { DragInput } from "../input/DragInput";
import type { Keyboard } from "../input/Keyboard";
import type { ControlId } from "../input/controls/Control";
import type { ControlKit } from "../input/controls/ControlKit";
import { Level } from "../level/Level";
import type { LevelPlan } from "../level/LevelPlan";
import { DailyStreet } from "../level/streets/DailyStreet";
import { EndlessStreet } from "../level/streets/EndlessStreet";
import type { Outfit } from "../looks/Cosmetic";
import type { DonutMod } from "../mods/DonutMod";
import type { Haptics } from "../platform/Haptics";
import type { Leaderboard } from "../platform/Leaderboard";
import type { Sharer } from "../platform/Sharer";
import type { StepCounter } from "../platform/StepCounter";
import type { GameScene } from "../render/GameScene";
import type { SaveStore } from "../save/SaveStore";
import type { Till } from "../shop/Till";
import type { Curtain } from "../ui/Curtain";
import { GameUi, type GameView } from "../ui/GameUi";
import type { GameState } from "./GameState";
import type { RivalTapes } from "./ghosts/RivalTapes";
import type { Outing } from "./outings/Outing";
import { DailyOuting, StreetOuting } from "./outings/StreetOuting";
import { EndlessOuting } from "./outings/EndlessOuting";
import { SchoolOuting } from "./outings/SchoolOuting";
import { TripOuting } from "./outings/TripOuting";
import type { PlayerProfile, RunReport } from "./PlayerProfile";
import { QUIPS } from "./quips";
import { Run } from "./Run";
import { BenchState } from "./states/BenchState";
import { BoardState, ControlsState, KitchenState, LooksState, ShopState, StreetsState, TripState } from "./states/sheets";
import { TripRoute } from "./trip/TripRoute";

const LONGEST_FRAME = 0.1; // s

export interface GameParts {
  level: Level;
  daily: DailyStreet;
  /** The worlds of an endless run, for when the app starts with one. */
  journey: EndlessStreet;
  scene: GameScene;
  profile: PlayerProfile;
  store: SaveStore;
  /** With the runs for the first street already loaded. */
  rivalTapes: RivalTapes;
  input: DragInput;
  keyboard: Keyboard;
  controls: ControlKit;
  ads: Ads;
  breaks: AdBreaks;
  haptics: Haptics;
  leaderboard: Leaderboard;
  sharer: Sharer;
  /** Where new players stop. */
  steps: StepCounter;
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
  readonly controls: ControlKit;
  readonly ads: Ads;
  readonly haptics: Haptics;
  readonly leaderboard: Leaderboard;
  readonly sharer: Sharer;
  private readonly steps: StepCounter;
  readonly till: Till;
  readonly sound: SoundKit;
  readonly ui: GameUi;

  private readonly store: SaveStore;
  private readonly rivalTapes: RivalTapes;
  private readonly curtain: Curtain;
  private readonly breaks: AdBreaks;
  /** An ad stands before the next run. */
  private beforeSchool: LevelPlan | null = null;
  private isBreakDue = false;
  private knocks = 0;
  private level: Level;
  private today: DailyStreet;
  private outingNow: Outing;
  private journey: EndlessStreet;
  private state!: GameState;
  private lastTime = 0;
  private nextFrame = 0;

  constructor(parts: GameParts) {
    this.level = parts.level;
    this.today = parts.daily;
    this.journey = parts.journey;
    this.scene = parts.scene;
    this.profile = parts.profile;
    this.store = parts.store;
    this.rivalTapes = parts.rivalTapes;
    this.input = parts.input;
    this.keyboard = parts.keyboard;
    this.controls = parts.controls;
    this.controls.set(this.profile.control);
    this.controls.feel = this.profile.feel;
    this.ads = parts.ads;
    this.breaks = parts.breaks;
    this.haptics = parts.haptics;
    this.leaderboard = parts.leaderboard;
    this.sharer = parts.sharer;
    this.steps = parts.steps;
    this.till = parts.till;
    this.curtain = parts.curtain;
    this.sound = parts.sound;
    this.outingNow = this.outingHere();

    this.ui = new GameUi(parts.uiRoot, {
      roll: () => this.go(this.outing.begin(this)),
      again: () => void this.again(),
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
      openControls: () => this.go(new ControlsState(this)),
      steerBy: (id) => this.state.onSteerBy(id),
      setFeel: (level) => this.state.onFeel(level),
      holdWheel: (side, isHeld) => this.controls.buttons.hold(side, isHeld),
      watchAd: () => this.state.onWatchAd(),
      chooseAds: () => void this.ads.showChoices(),
      knock: () => this.knock(),
      leaveSchool: () => void this.leaveSchool(),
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
    this.go(this.outing.begin(this));
    this.scene.camera.cut();
    this.resume();
    // Both ask Apple something, so the game does not wait for them.
    void this.till.open();
    void this.leaderboard.signIn();
    this.openAds();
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
    this.countStep(run);
    this.openAds();
    this.save();
    this.isBreakDue ||= this.breaks.isDue(report, performance.now() / 1000);
    if (outing.isForTheWorld(report)) void this.leaderboard.submit(outing.id, report.trip?.total ?? report.score);
    return report;
  }

  private countStep(run: Run): void {
    const { steps, profile, outing } = this;
    if (outing instanceof SchoolOuting) {
      if (run.reachedCup) steps.reach("school");
    } else if (profile.runs === 1) steps.reach("run-1");
    else if (profile.runs === 3) steps.reach("run-3");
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
    if (street === EndlessStreet.ID) return this.runEndless();
    const plan = street === DailyStreet.ID ? this.today.plan : this.profile.atlas.find(street);
    if (plan && this.profile.atlas.isOpen(street)) {
      await this.pauseForAd();
      if (street === SchoolOuting.ID && this.plan !== plan) this.beforeSchool = this.plan;
      await this.moveTo(plan);
    }
  }

  /** To a street that nobody has seen before. */
  private async runEndless(): Promise<void> {
    await this.pauseForAd();
    this.journey = EndlessStreet.fresh();
    await this.moveTo(this.journey.world(1), "Laying a new road");
  }

  /** Gets the pictures of the next world before the donut is there. */
  lookAhead(world: number): void {
    if (world <= EndlessStreet.WORLDS) void this.scene.prepare(this.journey.themeOf(world)).catch(() => {});
  }

  /** The donut is in the dark of a tunnel. Behind it lies another world. */
  async leaveTunnel(run: Run, world: number): Promise<void> {
    const plan = this.journey.world(world);
    try {
      await this.scene.prepare(plan.theme);
      await this.carryOn(run, plan);
    } catch {
      // On a website the pictures may not arrive. Then the next world looks like this one.
      await this.carryOn(run, { ...plan, theme: this.plan.theme });
    }
  }

  private async carryOn(run: Run, plan: LevelPlan): Promise<void> {
    const level = new Level(plan);
    await this.scene.enter(level);
    this.level = level;
    run.goOn(level);
    this.scene.goOn();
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
    await this.moveTo(trip.stop.plan, trip.stop.number === 1 ? "Packing the donuts" : undefined);
  }

  /** Once more. After the end of a road trip that means a new one. */
  async again(): Promise<void> {
    if (this.outing instanceof SchoolOuting && this.outing.isDone) return this.leaveSchool();
    if (this.outing instanceof EndlessOuting) return this.runEndless();
    await this.pauseForAd();
    if (this.outing instanceof TripOuting && this.outing.trip.isOver) void this.startTrip();
    else this.go(this.outing.begin(this));
  }

  /** From the school to the street where the player came from. New players go to the first one. */
  async leaveSchool(): Promise<void> {
    this.profile.lessons.isNew(SchoolOuting.ID);
    await this.moveTo(this.beforeSchool ?? this.profile.atlas.streets[0]!, "Now with real traffic");
  }

  /** Shows an ad when one is due. The street stands still and is quiet meanwhile. */
  private async pauseForAd(): Promise<void> {
    if (!this.isBreakDue) return;
    this.isBreakDue = false;
    this.sound.pause();
    await this.ads.showBreak();
    this.sound.wake();
  }

  /** New players do not see ads, so they are not asked about them either. */
  private openAds(): void {
    if (this.breaks.mayOffer) void this.ads.open();
  }

  /** An ad is ready, and this player is not new any more. */
  get canOfferAd(): boolean {
    return this.ads.canReward && this.breaks.mayOffer;
  }

  /** The law lets this player change the answer about ads. */
  get hasAdChoices(): boolean {
    return this.ads.hasChoices;
  }

  /** Shows an ad that the player asked for. True when it was watched to the end. */
  async watchAd(): Promise<boolean> {
    this.sound.pause();
    const isEarned = await this.ads.showReward();
    this.sound.wake();
    return isEarned;
  }

  /** Building a street takes a moment, so a curtain falls. */
  private async moveTo(plan: LevelPlan, text = QUIPS.loading.pick()): Promise<void> {
    if (plan !== this.plan) {
      await this.curtain.fall(text);
      try {
        const level = new Level(plan);
        await Promise.all([this.scene.enter(level), this.rivalTapes.load(plan.id)]);
        this.level = level;
        this.profile.street = plan.id;
        this.outingNow = this.outingHere();
        this.save();
      } catch {
        // On a website the pictures of a new street may not arrive. The old street is still there.
        await this.curtain.tell("No connection. This street has to wait");
      }
    }
    this.go(this.outing.begin(this));
    this.curtain.rise();
  }

  /** What the player is out for on the street that was just built. */
  private outingHere(): Outing {
    const { profile, plan, today } = this;
    if (profile.trip && plan === profile.trip.stop.plan) return new TripOuting(profile, profile.trip);
    if (plan.id === DailyStreet.ID) return new DailyOuting(profile, today);
    if (plan.id === EndlessStreet.ID) return new EndlessOuting(profile, plan);
    if (plan.id === SchoolOuting.ID) return new SchoolOuting(profile, plan);
    return new StreetOuting(profile, plan, this.rivalTapes.of(plan.id));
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

  /** @returns false when the phone does not allow this way to steer */
  async steerBy(id: ControlId): Promise<boolean> {
    if (!(await this.controls.choose(id))) return false;
    this.profile.control = id;
    this.save();
    return true;
  }

  /** @param level 0 = calm, 1 = normal, 2 = quick */
  setFeel(level: number): void {
    this.controls.feel = this.profile.feel = level;
    this.save();
  }

  /** Somebody taps the name of the game. Whoever does that seven times deserves something. */
  private knock(): void {
    this.knocks++;
    this.sound.unlock();
    this.sound.tick();
    if (this.knocks < 7) return;
    this.knocks = 0;
    const secret = this.profile.secrets.open("tyre");
    if (!secret) return;
    this.save();
    this.sound.fanfare();
    this.ui.title.tell(secret.cheer);
  }

  private toggleSound(): boolean {
    this.sound.unlock();
    this.sound.muted = !this.sound.muted;
    this.profile.muted = this.sound.muted;
    this.save();
    return this.sound.muted;
  }
}
