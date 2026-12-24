import type { PlayerProfile } from "../game/PlayerProfile";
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
import { Hud } from "./Hud";
import { KitchenPanel } from "./KitchenPanel";
import { LooksPanel } from "./LooksPanel";
import { ResultPanel } from "./ResultPanel";
import { ShopPanel } from "./ShopPanel";
import { StreetsPanel } from "./StreetsPanel";
import { TitlePanel } from "./TitlePanel";

/** What the screens may read. They never change the game themselves. */
export interface GameView {
  readonly profile: PlayerProfile;
  readonly plan: LevelPlan;
  readonly daily: DailyStreet;
  readonly isDaily: boolean;
  readonly till: Till;
  readonly leaderboard: Leaderboard;
  refreshDay(): void;
}

/** Everything the player can ask for by tapping. */
export interface GameActions {
  roll(): void;
  openKitchen(): void;
  openStreets(): void;
  openLooks(): void;
  openShop(): void;
  openBoard(street: string): void;
  travel(street: string): void;
  /** Returns true when the sound is off now. */
  toggleSound(): boolean;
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
  readonly board: BoardPanel;
  readonly looks: LooksPanel;
  readonly shop: ShopPanel;

  constructor(root: HTMLElement, actions: GameActions) {
    this.title = new TitlePanel(root, actions);
    this.hud = new Hud(root, actions);
    this.result = new ResultPanel(root, actions);
    this.kitchen = new KitchenPanel(root, actions);
    this.bench = new BenchPanel(root, actions);
    this.streets = new StreetsPanel(root, actions);
    this.board = new BoardPanel(root, actions);
    this.looks = new LooksPanel(root, actions);
    this.shop = new ShopPanel(root, actions);
  }
}
