import type { ControlId } from "../../input/controls/Control";
import type { AnyCosmetic } from "../../looks/Cosmetic";
import type { DonutMod, ModPart } from "../../mods/DonutMod";
import type { CameraMode } from "../../render/CameraRig";
import type { Product } from "../../shop/Product";
import type { Panel } from "../../ui/Panel";
import type { Game } from "../Game";
import { GameState } from "../GameState";

/** A sheet lies over the lower part of the screen, the donut waits above it. */
export abstract class SheetState extends GameState {
  protected abstract readonly panel: Panel;
  protected readonly camera: CameraMode = "kitchen";

  override enter(): void {
    this.game.newRun();
    this.game.scene.mode = this.camera;
    if (this.camera !== "aim") this.game.dress();
    this.refresh();
    this.panel.open();
    this.game.scene.coveredByUi = this.panel.coverage;
  }

  override leave(): void {
    this.panel.close();
    this.game.scene.coveredByUi = 0;
  }

  protected abstract refresh(): void;

  override onDelivery(_product: Product): void {
    this.refresh();
  }
}

/** Spend coins on upgrades. The donut or the slingshot in the picture changes at once. */
export class KitchenState extends SheetState {
  protected readonly panel = this.game.ui.kitchen;
  private part: ModPart = "donut";

  protected refresh(): void {
    this.panel.refresh(this.game, this.part);
  }

  override onTurnTo(part: ModPart): void {
    this.part = part;
    this.game.sound.tick();
    this.game.scene.mode = part === "donut" ? "kitchen" : "slingshot";
    this.refresh();
  }

  override onUpgrade(mod: DonutMod): void {
    if (!this.game.upgrade(mod)) return;
    this.game.rebuild();
    this.game.scene.celebrate();
    this.refresh();
  }
}

/** Choose a street. */
export class StreetsState extends SheetState {
  protected readonly panel = this.game.ui.streets;
  protected override readonly camera = "aim";

  protected refresh(): void {
    this.panel.refresh(this.game);
  }
}

/** The road trip: how it goes, what is in the bowl, and the way back in. */
export class TripState extends SheetState {
  protected readonly panel = this.game.ui.trip;
  protected override readonly camera = "aim";

  protected refresh(): void {
    this.panel.refresh(this.game);
  }
}

/** The highscore list of one street. */
export class BoardState extends SheetState {
  protected readonly panel = this.game.ui.board;
  protected override readonly camera = "aim";

  constructor(
    game: Game,
    private readonly street: string,
  ) {
    super(game);
  }

  protected refresh(): void {
    this.panel.refresh(this.game, this.street);
  }
}

/** Try on icing, toppings and trails, and buy them with coins. */
export class LooksState extends SheetState {
  protected readonly panel = this.game.ui.looks;
  private trying: AnyCosmetic | null = null;

  protected refresh(): void {
    this.panel.refresh(this.game, this.trying);
  }

  /** Shows it on the donut, also when the player does not own it yet. */
  override onTryLook(item: AnyCosmetic): void {
    const { wardrobe } = this.game.profile;
    this.trying = wardrobe.owns(item) ? null : item;
    if (wardrobe.wear(item)) this.game.save();
    // A secret stays one until it is found.
    this.game.dress(item.unlock.by === "secret" && this.trying ? wardrobe.outfit : wardrobe.tryOn(item));
    this.game.scene.celebrate();
    this.game.sound.tick();
    this.refresh();
  }

  override onTakeLook(item: AnyCosmetic): void {
    const { profile, sound, haptics, scene } = this.game;
    if (!profile.buyLook(item)) return;
    this.trying = null;
    sound.buy();
    haptics.tap("medium");
    scene.celebrate();
    this.game.dress();
    this.game.save();
    this.refresh();
  }
}

/** Real money. */
export class ShopState extends SheetState {
  protected readonly panel = this.game.ui.shop;

  override enter(): void {
    super.enter();
    const { till } = this.game;
    if (!till.isOpen) void till.open().then(() => this.game.current === this && this.refresh());
  }

  protected refresh(): void {
    this.panel.refresh(this.game);
  }

  override onDelivery(product: Product): void {
    this.game.sound.fanfare();
    this.game.dress();
    this.game.scene.celebrate();
    this.refresh();
    this.panel.say(`${product.title}: added`);
  }
}

/** Choose how to steer. */
export class ControlsState extends SheetState {
  protected readonly panel = this.game.ui.controls;

  protected refresh(isRefused = false): void {
    this.game.profile.lessons.isNew("steering");
    this.panel.refresh(this.game, isRefused);
  }

  override onSteerBy(id: ControlId): void {
    this.game.sound.tick();
    void this.game.steerBy(id).then((isAllowed) => this.refresh(!isAllowed));
  }

  override onFeel(level: number): void {
    this.game.sound.tick();
    this.game.setFeel(level);
    this.refresh();
  }
}
