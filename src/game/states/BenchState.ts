import type { ShapeIdea } from "../../mods/ShapeBench";
import { ShapeBench } from "../../mods/ShapeBench";
import type { CameraMode } from "../../render/CameraRig";
import { SheetState } from "./sheets";

const TICK_EVERY = 0.06; // of the radius: how often the dough clicks under the finger

/** The player shapes the donut with a finger. */
export class BenchState extends SheetState {
  protected readonly panel = this.game.ui.bench;
  protected override readonly camera: CameraMode = "bench";
  private readonly bench = new ShapeBench(this.game.profile.loadout.wish);
  /** Distance of the finger from the hole, as a share of the radius. Null = no finger. */
  private grip: number | null = null;
  private moved = 0;
  private isDirty = true;

  protected refresh(): void {
    this.panel.refresh(this.game);
  }

  override onDragStart(x: number, y: number): void {
    this.grip = this.game.scene.spotOnDonut(x, y)?.radius ?? null;
  }

  override onDrag(_dx: number, _dy: number, x: number, y: number): void {
    const spot = this.game.scene.spotOnDonut(x, y);
    if (!spot || this.grip === null) return;
    const distance = spot.radius - this.grip;
    this.grip = spot.radius;
    this.bench.push(spot.angle, distance);
    this.isDirty = true;
    this.moved += Math.abs(distance);
    if (this.moved < TICK_EVERY) return;
    this.moved = 0;
    this.game.haptics.tap("light");
  }

  override onDragEnd(): void {
    this.grip = null;
    this.game.save();
  }

  override onShapeIdea(idea: ShapeIdea): void {
    this.bench.take(idea);
    this.isDirty = true;
    this.game.sound.tick();
    this.game.haptics.tap("medium");
    this.show();
    this.game.save();
  }

  /** At most once for each picture, however fast the finger reports. */
  override update(): void {
    if (this.isDirty) this.show();
  }

  private show(): void {
    this.isDirty = false;
    const { loadout } = this.game.profile;
    loadout.wish = this.bench.outline;
    this.game.scene.knead(loadout.build().outline, loadout.wish);
    this.refresh();
  }
}
