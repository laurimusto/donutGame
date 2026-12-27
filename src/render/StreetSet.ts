import { CanvasTexture, Group, InstancedMesh, Mesh, Points, Sprite, type BufferGeometry, type Material, type Vector3 } from "three";
import type { Coin } from "../level/CoinField";
import type { Level } from "../level/Level";
import type { Obstacle } from "../level/Obstacle";
import { SugarPad } from "../level/SugarPad";
import { BestMarker } from "./BestMarker";
import { CaramelView } from "./CaramelView";
import { CoinView } from "./CoinView";
import { ContactShadow } from "./ContactShadow";
import { CrumbView } from "./CrumbView";
import { CupView } from "./CupView";
import { IcingView } from "./IcingView";
import { LevelView } from "./LevelView";
import { Materials } from "./Materials";
import { ObstacleView } from "./ObstacleView";
import { PowerUpView } from "./PowerUpView";
import { PropView } from "./PropView";
import { RoadTrack } from "./RoadTrack";
import { LuckyDiscs } from "./roads/LuckyDiscs";
import { SyrupView } from "./roads/SyrupView";
import type { TextureLibrary } from "./TextureLibrary";
import type { Theme } from "./themes/Theme";
import { Weather } from "./Weather";

/** Everything on screen that belongs to one street, and goes away with it. */
export class StreetSet {
  readonly group = new Group();
  readonly shadow: ContactShadow;
  readonly best: BestMarker;
  readonly track: RoadTrack;

  private readonly view: LevelView;
  private readonly props: PropView;
  private readonly coins: CoinView;
  private readonly cup: CupView;
  private readonly pads: CaramelView;
  private readonly icing: IcingView;
  private readonly syrup: SyrupView;
  private readonly discs: LuckyDiscs;
  private readonly obstacles: ObstacleView;
  private readonly powerUps: PowerUpView;
  private readonly crumbs: CrumbView;
  private readonly weather: Weather | null;

  constructor(
    readonly level: Level,
    theme: Theme,
    textures: TextureLibrary,
  ) {
    const materials = new Materials(textures);
    this.view = new LevelView(level, theme, materials);
    this.props = new PropView(level.props, materials);
    this.coins = new CoinView(level.coins.items);
    this.icing = new IcingView(level, materials);
    this.syrup = new SyrupView(level, materials);
    this.discs = new LuckyDiscs(level);
    this.obstacles = new ObstacleView(level, theme, materials);
    this.powerUps = new PowerUpView(level);
    this.crumbs = new CrumbView(level.crumbs.items, level.plan.sight);
    this.track = new RoadTrack(level.ground);
    this.cup = new CupView(level, theme, materials);
    const { LENGTH, HALF_WIDTH } = SugarPad;
    this.pads = new CaramelView(level, level.plan.pads.map(({ at, x }) => ({ from: at, length: LENGTH, x, halfWidth: HALF_WIDTH })));
    this.best = new BestMarker(level);
    this.shadow = new ContactShadow(level.ground);
    this.weather = theme.weather ? new Weather(theme.weather) : null;
    this.group.add(this.view.group, this.props.group, this.coins.mesh, this.cup.group, this.pads.mesh, this.best.group, this.shadow.mesh);
    this.group.add(this.syrup.group, this.discs.group);
    this.group.add(this.icing.group, this.obstacles.group, this.powerUps.group, this.crumbs.group, this.track.mesh);
    if (this.weather) this.group.add(this.weather.points);
  }

  /** Puts everything back for a new run. */
  reset(): void {
    this.cup.reset();
    this.coins.reset();
    this.obstacles.reset();
    this.discs.reset();
    this.powerUps.reset();
    this.crumbs.reset();
    this.track.reset();
  }

  crush(obstacle: Obstacle): void {
    this.obstacles.crush(obstacle);
  }

  popCoin(coin: Coin): void {
    this.coins.pop(coin);
  }

  splash(point: Vector3, force: number): void {
    this.cup.splash(point, force);
  }

  /** @param isOnIcing the donut is on a stripe right now */
  update(dt: number, viewer: Vector3, donut: Vector3, pixels: number, isOnIcing: boolean): void {
    this.view.update(dt, viewer);
    this.props.update(donut.z);
    this.coins.update(dt, donut.z, donut);
    this.cup.update(dt, viewer.z);
    this.pads.update(dt);
    this.icing.update(dt, isOnIcing);
    this.syrup.update(dt);
    this.discs.update(dt, viewer);
    this.obstacles.update(dt, viewer);
    this.powerUps.update(dt, viewer);
    this.crumbs.update(dt, viewer, donut);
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
