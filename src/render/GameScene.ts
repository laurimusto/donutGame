import { Group, Plane, Quaternion, Raycaster, Vector2, Vector3 } from "three";
import type { Racer } from "../game/ghosts/Racer";
import type { Run } from "../game/Run";
import type { ThemeId } from "../level/LevelPlan";
import type { Level } from "../level/Level";
import type { Outfit } from "../looks/Cosmetic";
import type { DonutSpec } from "../mods/DonutSpec";
import type { ModLevels } from "../mods/ModLoadout";
import type { Outline } from "../physics/Outline";
import { CameraRig, type CameraMode } from "./CameraRig";
import { DonutShards } from "./DonutShards";
import { DonutModel } from "./DonutModel";
import { GhostPack } from "./ghosts/GhostPack";
import { KitchenMaterials } from "./KitchenMaterials";
import { RunEffects } from "./RunEffects";
import { SlingshotView } from "./SlingshotView";
import { Squash } from "./Squash";
import { Stage } from "./Stage";
import { StreetSet } from "./StreetSet";
import type { TextureLibrary } from "./TextureLibrary";
import { THEMES } from "./themes";
import { TrailView } from "./TrailView";
import { WishLine } from "./WishLine";

/** What a run looks like, apart from the physics. */
export interface Costume {
  mods: ModLevels;
  outfit: Outfit;
  /** Where the best run so far ended, m. 0 = show nothing. */
  furthest: number;
  /** Who rolls next to the player. */
  racers: readonly Racer[];
}

/** Shows a run. It reads the physics and never changes it. */
export class GameScene {
  readonly stage: Stage;
  readonly camera: CameraRig;
  /** Tell it what happens in the run, and it shows. */
  readonly effects: RunEffects;

  private readonly donut: DonutModel;
  private readonly shards = new DonutShards();
  private readonly slingshot: SlingshotView;
  private readonly ghosts: GhostPack;
  private readonly trail = new TrailView();
  private readonly wishLine = new WishLine();
  private readonly ray = new Raycaster();
  /** Squeezed from above, whichever way the donut inside is turned. */
  private readonly soft = new Group();
  private readonly squash = new Squash();

  private readonly position = new Vector3();
  private readonly orientation = new Quaternion();
  private readonly velocity = new Vector3();
  private readonly axis = new Vector3();
  private street!: StreetSet;
  private run!: Run;
  private pull = 0;
  private isFarAway = false;

  /** Use `create`: the first street has to be loaded before anything can be shown. */
  private constructor(
    canvas: HTMLCanvasElement,
    private readonly textures: TextureLibrary,
    level: Level,
  ) {
    this.stage = new Stage(canvas);
    this.camera = new CameraRig(this.stage.camera, level);
    const materials = new KitchenMaterials(textures);
    this.donut = new DonutModel(materials);
    this.slingshot = new SlingshotView(materials);
    this.ghosts = new GhostPack(materials);
    this.effects = new RunEffects(this.camera, this.squash);
    this.soft.add(this.donut.group);
    this.wishLine.mesh.visible = false;
    this.stage.scene.add(this.soft, this.slingshot.group, this.ghosts.group, this.effects.group, this.wishLine.mesh);
  }

  static async create(canvas: HTMLCanvasElement, textures: TextureLibrary, level: Level, onProgress: (done: number) => void): Promise<GameScene> {
    await textures.need(THEMES[level.plan.theme].textures, onProgress);
    const scene = new GameScene(canvas, textures, level);
    await scene.enter(level);
    return scene;
  }

  /** Takes the old street away and builds another one. */
  async enter(level: Level): Promise<void> {
    const theme = THEMES[level.plan.theme];
    await this.textures.need(theme.textures);
    this.street?.dispose();
    this.stage.light(theme.light, this.textures, level.plan.sight);
    this.street = new StreetSet(level, theme, this.textures);
    this.effects.street = this.street;
    this.stage.scene.add(this.street.group);
    this.camera.level = level;
    this.camera.cut();
    await this.stage.warmUp(this.textures);
  }

  /** Loads the pictures of a street that comes later. */
  async prepare(theme: ThemeId): Promise<void> {
    await this.textures.need(THEMES[theme].textures);
  }

  /** The same run, out of the tunnel and on another street. The slingshot stays behind. */
  goOn(): void {
    this.isFarAway = true;
    this.slingshot.group.visible = false;
    this.street.reset();
    this.street.best.showAt(0);
    this.camera.cut();
  }

  /** Starts showing a new run. */
  show(run: Run, { mods, outfit, furthest, racers }: Costume): void {
    this.run = run;
    this.pull = 0;
    this.isFarAway = false;
    this.effects.follow(run);
    this.shards.clear();
    this.dress(run.spec, mods, outfit);
    this.slingshot.setUp(run.level, run.slingshot, mods);
    this.street.reset();
    this.squash.reset();
    this.street.best.showAt(furthest);
    this.ghosts.lineUp(racers, run.level);
  }

  dress(spec: DonutSpec, mods: ModLevels, outfit: Outfit): void {
    this.donut.dress(spec, mods, outfit);
    const mesh = this.trail.wear(outfit.trail);
    if (mesh && !mesh.parent) this.stage.scene.add(mesh);
  }

  /** Pushes the donut on the bench into another outline. The dashes show what the player asked for. */
  knead(outline: Outline, wish: Outline): void {
    this.donut.knead(outline);
    this.wishLine.draw(wish, this.run.donut.shape.outerRadius);
  }

  /** Where a finger is on the donut: angle of the dough, and distance from the hole as a share of the radius. */
  spotOnDonut(x: number, y: number): { angle: number; radius: number } | null {
    const finger = new Vector2((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2);
    this.ray.setFromCamera(finger, this.stage.camera);
    const { position, shape } = this.run.donut;
    const face = new Plane(new Vector3(1, 0, 0), -position.x);
    const spot = this.ray.ray.intersectPlane(face, new Vector3());
    if (!spot) return null;
    const [up, back] = [spot.y - position.y, spot.z - position.z];
    return { angle: Math.atan2(back, up), radius: Math.hypot(up, back) / shape.outerRadius };
  }

  /** Is this spot of the screen on the donut, or close to it? CSS pixels. */
  isOnDonut(x: number, y: number): boolean {
    const { position, shape } = this.run.donut;
    const { camera } = this.stage;
    const middle = position.clone().project(camera);
    const edge = position.clone().addScaledVector(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion), shape.outerRadius).project(camera);
    const [half, high] = [window.innerWidth / 2, window.innerHeight / 2];
    const radius = Math.hypot((edge.x - middle.x) * half, (edge.y - middle.y) * high);
    return Math.hypot(x - half * (1 + middle.x), y - high * (1 - middle.y)) < radius * 1.35;
  }

  /** Sprinkles jump off the donut. */
  celebrate(): void {
    this.effects.celebrate(this.position);
  }

  /** The donut breaks into slices. @param velocity how they fly on, m/s */
  shred(velocity: Vector3): void {
    const { shape } = this.run.donut;
    if (!this.shards.group.parent) this.stage.scene.add(this.shards.group);
    this.shards.burst(this.donut.solid, this.donut.inside, shape, this.run.donut.size, this.position, this.orientation, velocity);
  }

  set mode(mode: CameraMode) {
    this.camera.mode = mode;
    this.wishLine.mesh.visible = mode === "bench";
    const isOnStreet = mode !== "kitchen" && mode !== "bench";
    this.ghosts.group.visible = isOnStreet;
    this.slingshot.group.visible = isOnStreet && !this.isFarAway; // they would hide the donut
  }

  /** Tells the camera how much of the screen a sheet hides, 0..1. */
  set coveredByUi(share: number) {
    this.camera.covered = share;
  }

  set bandPull(pull: number) {
    this.pull = pull;
  }

  render(dt: number): void {
    const { run, street, stage, effects } = this;
    run.readPose(this.position, this.orientation);
    run.readVelocity(this.velocity);
    this.soft.position.copy(this.position);
    this.wishLine.mesh.position.copy(this.position);
    this.donut.group.quaternion.copy(this.orientation);
    const isWhole = !run.isShredded || this.camera.mode === "kitchen" || this.camera.mode === "bench";
    this.donut.group.visible = isWhole;
    this.shards.group.visible = !isWhole;
    this.shards.update(dt, (position) => this.groundAt(position));

    const { shape, size: grown } = run.donut;
    const { size } = run;
    this.axis.set(1, 0, 0).applyQuaternion(this.orientation);
    const upright = Math.sqrt(Math.max(0, 1 - this.axis.y ** 2));
    const toFloor = shape.tubeRadius + shape.ringRadius * upright;
    const isRolling = run.phase === "rolling" && !run.reachedCup;
    street.shadow.update(this.position, isWhole ? toFloor : -99, upright, size);
    this.squash.update(dt, this.soft, toFloor, grown);
    this.markRoad(dt, isRolling);

    this.slingshot.update(run.slingshot, run.donut, run.band.isHooked, dt);
    const viewer = stage.camera.position;
    effects.update(dt, this.position, stage.camera, (position) => this.groundAt(position));
    if (this.camera.mode === "kitchen") this.trail.showOff(dt, this.position, viewer);
    else this.trail.update(dt, this.position, this.velocity, this.groundAt(this.position), isRolling, viewer);

    this.ghosts.update(run.poseSeconds, this.position, viewer);
    this.camera.update(dt, { position: this.position, velocity: this.velocity, pull: this.pull, size, rush: effects.rush, bridge: run.bridge });
    street.update(dt, viewer, this.position, stage.pixels, isRolling && run.isOnIcing);
    stage.followWithSun(this.position);
    stage.render(dt);
  }

  private markRoad(dt: number, isRolling: boolean): void {
    const { footing } = this.run.world;
    const { tubeRadius } = this.run.donut.shape;
    this.street.track.update(dt, this.position, footing.surface, isRolling && footing.airTime < 0.05, footing.slipSpeed, tubeRadius * 0.62, this.run.donut.lowest);
  }

  /** Height of the road or the bridge under this spot, or of the coffee at the end of the road. */
  private groundAt({ x, y, z }: Vector3): number {
    const { level } = this.street;
    if (-z > level.plan.length + 0.5) return level.cup.centre.y;
    return level.bridgeUnder(x, -z, y)?.floorAt(-z) ?? level.hills.heightAt(-z);
  }
}
