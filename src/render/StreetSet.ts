import { CanvasTexture, Group, InstancedMesh, Mesh, Points, Sprite, type BufferGeometry, type Material, type Vector3 } from "three";
import type { Coin } from "../level/CoinField";
import type { Level } from "../level/Level";
import { BestMarker } from "./BestMarker";
import { CoinView } from "./CoinView";
import { ContactShadow } from "./ContactShadow";
import { CupView } from "./CupView";
import { LevelView } from "./LevelView";
import { Materials } from "./Materials";
import { PadView } from "./PadView";
import { PropView } from "./PropView";
import type { TextureLibrary } from "./TextureLibrary";
import type { Theme } from "./themes/Theme";
import { Weather } from "./Weather";

/** Everything on screen that belongs to one street, and goes away with it. */
export class StreetSet {
  readonly group = new Group();
  readonly shadow: ContactShadow;
  readonly best: BestMarker;

  private readonly view: LevelView;
  private readonly props: PropView;
  private readonly coins: CoinView;
  private readonly cup: CupView;
  private readonly pads: PadView;
  private readonly weather: Weather | null;

  constructor(
    readonly level: Level,
    theme: Theme,
    textures: TextureLibrary,
  ) {
    const materials = new Materials(textures);
    this.view = new LevelView(level, theme, materials);
    this.props = new PropView(level.props, materials);
    this.coins = new CoinView(level.coins.coins);
    this.cup = new CupView(level, theme, materials);
    this.pads = new PadView(level);
    this.best = new BestMarker(level);
    this.shadow = new ContactShadow(level.ground);
    this.weather = theme.weather ? new Weather(theme.weather) : null;
    this.group.add(this.view.group, this.props.group, this.coins.mesh, this.cup.group, this.pads.mesh, this.best.group, this.shadow.mesh);
    if (this.weather) this.group.add(this.weather.points);
  }

  /** Puts everything back for a new run. */
  reset(): void {
    this.coins.reset();
  }

  popCoin(coin: Coin): void {
    this.coins.pop(coin);
  }

  splash(point: Vector3): void {
    this.cup.splash(point);
  }

  update(dt: number, viewer: Vector3, donut: Vector3, pixels: number): void {
    this.view.update(dt, viewer);
    this.props.update(donut.z);
    this.coins.update(dt, donut.z, donut);
    this.cup.update(dt, viewer.z);
    this.pads.update(dt);
    this.weather?.update(dt, viewer, pixels);
  }

  /** Gives the graphics memory back. Pictures from the library are kept. */
  dispose(): void {
    this.group.removeFromParent();
    this.group.traverse((object) => {
      if (!(object instanceof Mesh || object instanceof Points || object instanceof Sprite)) return;
      (object.geometry as BufferGeometry).dispose();
      if (object instanceof InstancedMesh) object.dispose();
      const materials: Material[] = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        const { map } = material as Material & { map?: unknown };
        if (map instanceof CanvasTexture) map.dispose();
        material.dispose();
      }
    });
  }
}
