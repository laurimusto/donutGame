import type { Outing } from "../game/outings/Outing";
import type { PlayerProfile } from "../game/PlayerProfile";
import type { Recipe } from "../game/trip/Recipe";
import type { LevelPlan } from "../level/LevelPlan";
import type { DailyStreet } from "../level/streets/DailyStreet";
import type { AnyCosmetic } from "../looks/Cosmetic";
import type { DonutMod, ModPart } from "../mods/DonutMod";
import type { ShapeIdea } from "../mods/ShapeBench";
import type { Leaderboard } from "../platform/Leaderboard";
import type { ShareOutcome } from "../platform/Sharer";
import type { Till } from "../shop/Till";
import { BenchPanel } from "./BenchPanel";
import { BoardPanel } from "./BoardPanel";
import type { Side } from "../input/controls/ButtonControl";
import type { ControlId } from "../input/controls/Control";
import type { ControlKit } from "../input/controls/ControlKit";
import { ControlsPanel } from "./ControlsPanel";
import { ChoicePanel } from "./ChoicePanel";
import { Hud } from "./Hud";
import { KitchenPanel } from "./KitchenPanel";
import { LooksPanel } from "./LooksPanel";
import { ResultPanel } from "./ResultPanel";
import { ShopPanel } from "./ShopPanel";
import { StreetsPanel } from "./StreetsPanel";
import { TitlePanel } from "./TitlePanel";
import { TripPanel } from "./TripPanel";

/** What the screens may read. They never change the game themselves. */
export interface GameView {
  readonly profile: PlayerProfile;
  readonly plan: LevelPlan;
  readonly daily: DailyStreet;
  /** What the player is out for. */
  readonly outing: Outing;
  readonly till: Till;
  readonly leaderboard: Leaderboard;
  readonly controls: ControlKit;
  /** The law lets this player change the answer about ads. */
  readonly hasAdChoices: boolean;
  refreshDay(): void;
}

/** Everything the player can ask for by tapping. */
export interface GameActions {
  /** Back to the donut, ready to roll. */
  roll(): void;
  /** Once more, after a run. */
  again(): void;
  /** The screen behind the title. */
  openOverview(): void;
  openKitchen(): void;
  openStreets(): void;
  openLooks(): void;
  openShop(): void;
  openBoard(street: string): void;
  travel(street: string): void;
  openTrip(): void;
  /** Leaves for a new road trip, also when one is still going on. */
  startTrip(): void;
  /** Goes on with the road trip, or starts one. */
  driveOn(): void;
  takeRecipe(recipe: Recipe): void;
  /** Returns true when the sound is off now. */
  toggleSound(): boolean;
  openControls(): void;
  /** Chooses finger, buttons or tilting. */
  steerBy(id: ControlId): void;
  /** 0 = calm, 1 = normal, 2 = quick. */
  setFeel(level: number): void;
  /** A thumb lands on one of the two buttons on the road, or leaves it. */
  holdWheel(side: Side, isHeld: boolean): void;
  /** Watches an ad to get the coins of the run once more. */
  watchAd(): void;
  /** Opens the question about ads again. */
  chooseAds(): void;
  /** Taps the name of the game. */
  knock(): void;
  /** Skips the lesson. */
  leaveSchool(): void;
  hop(): void;
  fizz(): void;
  upgrade(mod: DonutMod): void;
  /** Shows the upgrades of the donut, or those of the slingshot. */
  turnKitchen(part: ModPart): void;
  openBench(): void;
  takeShape(idea: ShapeIdea): void;
  tryLook(item: AnyCosmetic): void;
  takeLook(item: AnyCosmetic): void;
  share(text: string): Promise<ShareOutcome>;
}

/** All screens of the game. */
export class GameUi {
  readonly title: TitlePanel;
  readonly hud: Hud;
  readonly result: ResultPanel;
  readonly kitchen: KitchenPanel;
  readonly bench: BenchPanel;
  readonly streets: StreetsPanel;
  readonly trip: TripPanel;
  readonly choice: ChoicePanel;
  readonly board: BoardPanel;
  readonly looks: LooksPanel;
  readonly shop: ShopPanel;
  readonly controls: ControlsPanel;

  constructor(root: HTMLElement, actions: GameActions) {
    root.insertAdjacentHTML("beforeend", `<small class="version">${import.meta.env.VITE_VERSION ?? ""}</small>`);
    this.title = new TitlePanel(root, actions);
    this.hud = new Hud(root, actions);
    this.result = new ResultPanel(root, actions);
    this.kitchen = new KitchenPanel(root, actions);
    this.bench = new BenchPanel(root, actions);
    this.streets = new StreetsPanel(root, actions);
    this.trip = new TripPanel(root, actions);
    this.choice = new ChoicePanel(root, actions);
    this.board = new BoardPanel(root, actions);
    this.looks = new LooksPanel(root, actions);
    this.shop = new ShopPanel(root, actions);
    this.controls = new ControlsPanel(root, actions);
  }
}
