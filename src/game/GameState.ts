import type { DragListener } from "../input/DragInput";
import type { ControlId } from "../input/controls/Control";
import type { AnyCosmetic } from "../looks/Cosmetic";
import type { DonutMod, ModPart } from "../mods/DonutMod";
import type { ShapeIdea } from "../mods/ShapeBench";
import type { Product } from "../shop/Product";
import type { Game } from "./Game";
import type { Recipe } from "./trip/Recipe";

/**
 * One phase of the game (State pattern).
 * The game always has exactly one state. A state decides which one comes next.
 */
export abstract class GameState implements DragListener {
  constructor(protected readonly game: Game) {}

  enter(): void {}
  leave(): void {}
  update(_dt: number): void {}
  onDragStart(_x: number, _y: number): void {}
  onDrag(_dx: number, _dy: number, _x: number, _y: number): void {}
  onDragEnd(): void {}
  onKey(_key: string): void {}
  onHop(): void {}
  /** The player wants to watch an ad for more coins. */
  onWatchAd(): void {}
  onFizz(): void {}
  onUpgrade(_mod: DonutMod): void {}
  onTurnTo(_part: ModPart): void {}
  onShapeIdea(_idea: ShapeIdea): void {}
  onTryLook(_item: AnyCosmetic): void {}
  onTakeLook(_item: AnyCosmetic): void {}
  /** One of three recipes on a road trip. */
  onRecipe(_recipe: Recipe): void {}
  onSteerBy(_id: ControlId): void {}
  onFeel(_level: number): void {}
  /** Something from the shop has arrived. */
  onDelivery(_product: Product): void {}
}
