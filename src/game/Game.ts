import { SoundKit } from "../audio/SoundKit";
import type { DragInput } from "../input/DragInput";
import type { Keyboard } from "../input/Keyboard";
import type { Level } from "../level/Level";
import type { Haptics } from "../platform/Haptics";
import type { GameScene } from "../render/GameScene";
import type { SaveStore } from "../save/SaveStore";
import { Hud } from "../ui/Hud";
import { KitchenPanel } from "../ui/KitchenPanel";
import { ResultPanel } from "../ui/ResultPanel";
import { TitlePanel } from "../ui/TitlePanel";
import type { GameState } from "./GameState";
import type { PlayerProfile } from "./PlayerProfile";
import { Run } from "./Run";
import { AimState, KitchenState } from "./states";

const LONGEST_FRAME = 0.1; // s

export interface GameParts {
  level: Level;
  scene: GameScene;
  profile: PlayerProfile;
  store: SaveStore;
  input: DragInput;
  keyboard: Keyboard;
  haptics: Haptics;
  uiRoot: HTMLElement;
}

/** Holds the parts together and runs the clock. The states do the rest. */
export class Game {
  readonly scene: GameScene;
  readonly profile: PlayerProfile;
  readonly input: DragInput;
  readonly keyboard: Keyboard;
  readonly haptics: Haptics;
  readonly sound: SoundKit;
  readonly ui: { title: TitlePanel; hud: Hud; result: ResultPanel; kitchen: KitchenPanel };

  private readonly level: Level;
  private readonly store: SaveStore;
  private state!: GameState;
  private lastTime = 0;
  private nextFrame = 0;

  constructor(parts: GameParts) {
    this.level = parts.level;
    this.scene = parts.scene;
    this.profile = parts.profile;
    this.store = parts.store;
    this.input = parts.input;
    this.keyboard = parts.keyboard;
    this.haptics = parts.haptics;
    this.sound = new SoundKit(parts.profile.muted);

    const toKitchen = () => this.go(new KitchenState(this));
    const toStreet = () => this.go(new AimState(this));
    const { uiRoot } = parts;
    this.ui = {
      title: new TitlePanel(uiRoot, { openKitchen: toKitchen, toggleSound: () => this.toggleSound() }),
      hud: new Hud(uiRoot, {
        hop: () => this.state.onHop(),
        fizz: () => this.state.onFizz(),
      }),
      result: new ResultPanel(uiRoot, { rollAgain: toStreet, openKitchen: toKitchen }),
      kitchen: new KitchenPanel(uiRoot, parts.profile, {
        buy: (mod) => this.state.onBuy(mod),
        leave: toStreet,
      }),
    };
    this.keyboard.onPress = (key) => this.state.onKey(key);
  }

  start(): void {
    this.go(new AimState(this));
    this.scene.camera.cut();
    this.resume();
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
    const run = new Run(this.level, this.profile.loadout.build());
    this.scene.show(run, this.profile.loadout, this.profile.best);
    return run;
  }

  /** One frame. Also used by the tests, with a fixed `dt`. */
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
