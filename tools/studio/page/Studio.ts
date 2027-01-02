import { AdBreaks } from "../../../src/ads/AdBreaks";
import { NoAds } from "../../../src/ads/Ads";
import { ControlKit } from "../../../src/input/controls/ControlKit";
import { Tilt } from "../../../src/input/Tilt";
import "@fontsource/bagel-fat-one/latin.css";
import { SoundKit } from "../../../src/audio/SoundKit";
import { Game } from "../../../src/game/Game";
import { RivalTapes } from "../../../src/game/ghosts/RivalTapes";
import { PlayerProfile } from "../../../src/game/PlayerProfile";
import type { Run } from "../../../src/game/Run";
import { AimState } from "../../../src/game/states/AimState";
import { RollState } from "../../../src/game/states/RollState";
import { DragInput } from "../../../src/input/DragInput";
import { Keyboard } from "../../../src/input/Keyboard";
import { Level } from "../../../src/level/Level";
import { STREETS } from "../../../src/level/streets";
import { EndlessStreet } from "../../../src/level/streets/EndlessStreet";
import { DailyStreet } from "../../../src/level/streets/DailyStreet";
import { MOD_CATALOGUE } from "../../../src/mods/catalogue";
import type { ModLevels } from "../../../src/mods/ModLoadout";
import { createHaptics } from "../../../src/platform/Haptics";
import { NoLeaderboard } from "../../../src/platform/Leaderboard";
import { createSharer } from "../../../src/platform/Sharer";
import { StepCounter } from "../../../src/platform/StepCounter";
import { GameScene } from "../../../src/render/GameScene";
import { TextureLibrary } from "../../../src/render/TextureLibrary";
import { SaveReader } from "../../../src/save/SaveReader";
import { seededRandom } from "../../../src/seededRandom";
import { PRODUCTS, SMALL_BAG } from "../../../src/shop/catalogue";
import { ClosedShop } from "../../../src/shop/Shop";
import { Till } from "../../../src/shop/Till";
import { Curtain } from "../../../src/ui/Curtain";
import "../../../src/ui/ui.css";
import { Bot } from "../../Bot";
import { AFTER_SPLASH, Editor, type Cut } from "./Cut";
import { EndCard } from "./EndCard";
import "./studio.css";
import { StudioClock } from "./StudioClock";
import { Tape } from "./Tape";

const STEP = 1 / 60; // s
const PULL_TIME = 1.15; // s to pull the band back
const LONGEST_RUN = 100; // s
const LONGEST_FILM = 60; // s
const TRIES = 25;

/** What the film should show. */
export interface Booking {
  street: string;
  day: string;
  mods: ModLevels;
  outfit: { icing?: string; topping?: string; trail?: string };
  seed: number;
  /** Seconds, without the end card. */
  seconds: number;
  hook: string;
}

export interface Take {
  score: number;
  seconds: number;
  cuts: Cut[];
}

/** The game without a player: a bot steers, and time only moves for the film. */
export class Studio {
  private readonly clock = new StudioClock();
  private readonly tape = new Tape(this.clock, LONGEST_FILM);
  private readonly card = new EndCard(document.body);
  private bot: Bot | null = null;
  private seed: number;
  private runTime = 0;
  private cuts: Cut[] = [];
  private lastScore = 0;
  private cardTime = 0;

  private constructor(
    private readonly game: Game,
    private readonly booking: Booking,
  ) {
    this.seed = booking.seed;
  }

  static async open(booking: Booking): Promise<Studio> {
    await document.fonts.load('64px "Bagel Fat One"');
    const { street, mods, outfit, day } = booking;
    // One crumb is already found, or the game would explain them in the middle of the film.
    const crumbs = { [STREETS[0]!.id]: [0] };
    const save = { version: 2, runs: 20, mods, street, crumbs, wardrobe: { bought: Object.values(outfit), worn: outfit }, dailyBonus: day };
    const profile = new PlayerProfile(MOD_CATALOGUE, SaveReader.read(JSON.stringify(save)));
    const daily = new DailyStreet(booking.day);
    const level = new Level(STREETS.find(({ id }) => id === booking.street) ?? daily.plan);
    const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
    const scene = await GameScene.create(canvas, new TextureLibrary("textures/"), level, () => {});
    const rivalTapes = new RivalTapes("ghosts/");
    await rivalTapes.load(level.plan.id);
    const curtain = document.createElement("div");
    curtain.innerHTML = `<svg><circle class="icing" /></svg><span></span>`;

    let studio: Studio | null = null;
    const keyboard = new Keyboard(window);
    const game = new Game({
      level, daily, scene, profile,
      journey: EndlessStreet.fresh(),
      store: { load: async () => null, save: async () => {} },
      rivalTapes,
      till: new Till(new ClosedShop(), PRODUCTS, SMALL_BAG, profile, async () => {}),
      curtain: new Curtain(curtain),
      sound: new SoundKit(false, { open: () => studio!.tape.open(), now: () => studio!.tape.now() }),
      input: new DragInput(canvas),
      keyboard,
      controls: new ControlKit(new Tilt(window), keyboard),
      ads: new NoAds(),
      breaks: new AdBreaks(profile),
      haptics: createHaptics(),
      leaderboard: new NoLeaderboard(),
      sharer: createSharer(""),
      steps: new StepCounter(null, profile.lessons),
      uiRoot: document.querySelector<HTMLElement>("#ui")!,
    });
    studio = new Studio(game, booking);
    return studio;
  }

  /** Plays without drawing until the bot reaches the coffee, then picks the best parts. */
  rehearse(): Take {
    this.game.scene.stage.isDrawing = false;
    this.game.sound.muted = true;
    for (let i = 0; i < TRIES; i++) {
      this.seed = this.booking.seed + i;
      const scores: number[] = [];
      this.begin();
      let sinceSplash = 0;
      while (this.runTime < LONGEST_RUN && sinceSplash < AFTER_SPLASH) {
        this.play();
        const { run } = this; // null while the band is still pulled back
        if (run?.phase === "over" && !run.reachedCup) break;
        if (run?.reachedCup) sinceSplash += STEP;
        scores.push(run?.score ?? 0);
      }
      if (sinceSplash < AFTER_SPLASH) continue;
      this.cuts = new Editor(scores, STEP).cuts(this.booking.seconds);
      this.lastScore = scores.at(-1)!;
      this.begin();
      this.game.sound.muted = false;
      this.game.sound.unlock();
      return { score: this.lastScore, seconds: this.cuts.reduce((sum, { from, to }) => sum + to - from, 0), cuts: this.cuts };
    }
    throw new Error("The bot never reached the coffee. Give it better upgrades.");
  }

  /**
   * Moves the film on by one picture. Returns false after the end card.
   * @param isSeen false saves the time to draw a picture that nobody needs
   */
  advance(fps: number, cardSeconds: number, isSeen = true): boolean {
    const { stage } = this.game.scene;
    const until = this.runTime + 1 / fps;
    const cut = this.cuts.find(({ to }) => this.runTime < to - STEP / 2);
    if (!cut) return this.showCard(1 / fps, cardSeconds);

    if (this.runTime < cut.from - STEP / 2) {
      // Between two parts: play on without pictures and sound.
      stage.isDrawing = false;
      this.game.sound.muted = true;
      while (this.runTime < cut.from) this.play();
      this.game.sound.muted = false;
      this.game.ui.hud.clear();
    }
    stage.isDrawing = false;
    while (this.runTime < until - STEP * 1.5) this.play();
    stage.isDrawing = isSeen;
    this.play();
    this.clock.advance(1 / fps);
    this.card.hook = this.runTime < 3.4 ? this.booking.hook : "";
    return true;
  }

  develop(): Promise<string> {
    return this.tape.develop();
  }

  /** Plays up to this point and draws one picture, without words. For the list of streets. */
  postcard(metres: number): void {
    const { stage } = this.game.scene;
    stage.isDrawing = false;
    this.begin();
    while (this.runTime < LONGEST_RUN && (this.run?.distance ?? 0) < metres) this.play();
    stage.isDrawing = true;
    this.game.scene.render(0);
    document.querySelector<HTMLElement>("#ui")!.hidden = true;
  }

  private get run(): Run | null {
    const { current } = this.game;
    return current instanceof RollState ? current.run : null;
  }

  private begin(): void {
    this.runTime = 0;
    this.bot = null;
    this.game.go(new AimState(this.game));
    this.game.current.onDragStart(0, 0);
  }

  /** One small step of the game with the bot at the wheel. */
  private play(): void {
    const { current } = this.game;
    if (current instanceof AimState) {
      const share = Math.min(1, this.runTime / PULL_TIME);
      const eased = 1 - (1 - share) ** 2;
      current.onDrag(Math.sin(share * 5) * 14, eased * AimState.reach * 1.02);
      if (share >= 1) current.onDragEnd();
    } else if (current instanceof RollState && !current.run.reachedCup) {
      this.bot ??= new Bot(current.run, 1, seededRandom(this.seed));
      this.bot.think(STEP);
      current.wheel = current.run.steering.steer;
    }
    this.game.frame(STEP);
    this.runTime += STEP;
  }

  private showCard(dt: number, seconds: number): boolean {
    if (this.cardTime === 0) {
      this.game.sound.fanfare();
      this.card.open(this.lastScore, this.game.outing.isOwnDonut ? this.game.plan.name : "today's Daily Street");
    }
    this.cardTime += dt;
    this.game.scene.stage.isDrawing = false;
    this.clock.advance(dt);
    return this.cardTime < seconds;
  }
}
