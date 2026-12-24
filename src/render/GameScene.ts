import { Group, MathUtils, Quaternion, Vector3 } from "three";
import type { Run, RunListener } from "../game/Run";
import type { Level } from "../level/Level";
import type { Outfit } from "../looks/Cosmetic";
import type { ModLoadout } from "../mods/ModLoadout";
import type { Contact } from "../physics/Contact";
import { Surface } from "../physics/Surface";
import { CameraRig, type CameraMode } from "./CameraRig";
import { DonutModel } from "./DonutModel";
import { KitchenMaterials } from "./KitchenMaterials";
import { BURSTS, Particles } from "./Particles";
import { SlingshotView } from "./SlingshotView";
import { SpeedLines } from "./SpeedLines";
import { Squash } from "./Squash";
import { Stage } from "./Stage";
import { StreetSet } from "./StreetSet";
import type { TextureLibrary } from "./TextureLibrary";
import { THEMES } from "./themes";
import { TrailView } from "./TrailView";

/** Shows a run. It reads the physics and never changes it. */
export class GameScene {
  readonly stage: Stage;
  readonly camera: CameraRig;

  private readonly donut: DonutModel;
  private readonly slingshot: SlingshotView;
  private readonly trail = new TrailView();
  private readonly particles = Particles.crumbs();
  private readonly drops = Particles.drops();
  private readonly speedLines = new SpeedLines();
  /** Squeezed from above, whichever way the donut inside is turned. */
  private readonly soft = new Group();
  private readonly squash = new Squash();

  private readonly position = new Vector3();
  private readonly orientation = new Quaternion();
  private readonly velocity = new Vector3();
  private readonly spot = new Vector3();
  private readonly drift = new Vector3();
  private readonly axis = new Vector3();
  private street!: StreetSet;
  private run!: Run;
  private pull = 0;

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
    this.soft.add(this.donut.group);
    this.stage.scene.add(this.soft, this.slingshot.group, this.particles.mesh, this.drops.mesh, this.speedLines.mesh);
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
    this.stage.light(theme.light, this.textures);
    this.street = new StreetSet(level, theme, this.textures);
    this.stage.scene.add(this.street.group);
    this.camera.level = level;
    this.camera.cut();
    await this.stage.warmUp(this.textures);
  }

  /** Starts showing a new run. */
  show(run: Run, loadout: ModLoadout, outfit: Outfit, furthest: number): void {
    this.run = run;
    this.pull = 0;
    this.dress(loadout, outfit);
    this.slingshot.setUp(run.slingshot, loadout.toJSON().band ?? 0);
    this.street.reset();
    this.squash.reset();
    this.street.best.showAt(furthest);
  }

  dress(loadout: ModLoadout, outfit: Outfit): void {
    this.donut.dress(loadout.build(), loadout.toJSON(), outfit);
    const mesh = this.trail.wear(outfit.trail);
    if (mesh && !mesh.parent) this.stage.scene.add(mesh);
  }

  /** Sprinkles jump off the donut. */
  celebrate(): void {
    this.squash.hit(0.8);
    this.particles.burst(BURSTS.sprinkles, this.position, this.drift.set(0, 2.4, 0), 1.6);
  }

  set mode(mode: CameraMode) {
    this.camera.mode = mode;
    this.slingshot.group.visible = mode !== "kitchen"; // it would hide the donut
  }

  /** Tells the camera how much of the screen a sheet hides, 0..1. */
  set coveredByUi(share: number) {
    this.camera.covered = share;
  }

  set bandPull(pull: number) {
    this.pull = pull;
  }

  /** Effects for things that happen in the run. */
  readonly effects: RunListener = {
    onCoin: (coin) => this.street.popCoin(coin),
    onSmash: (prop) => {
      this.particles.burst(BURSTS.crumbs, prop.position, this.drift.copy(this.velocity).multiplyScalar(0.5));
      this.camera.shake(0.32);
    },
    onPad: () => {
      this.particles.burst(BURSTS.caramel, this.position, this.drift.copy(this.velocity).multiplyScalar(0.7));
      this.camera.kick(9);
    },
    onStunt: () => {},
    onImpact: (speed, contact) => this.showImpact(speed, contact),
    onSave: () => {
      this.particles.burst(BURSTS.crumbs, this.position, this.drift.set(0, 3, 0), 2.6);
      this.squash.hit(1);
      this.camera.shake(0.9);
    },
    onSplash: () => {
      this.street.splash(this.run.donut.position);
      this.drops.burst(BURSTS.coffee, this.run.donut.position, this.drift.set(0, 6.5, 0));
      this.camera.shake(0.7);
    },
  };

  /** The band lets go: the harder the pull, the bigger the kick. */
  launch(pull: number): void {
    this.camera.kick(6 + pull * 12);
    this.camera.shake(0.25 + pull * 0.45);
  }

  render(dt: number): void {
    const { run, street, stage } = this;
    run.readPose(this.position, this.orientation);
    run.readVelocity(this.velocity);
    this.soft.position.copy(this.position);
    this.donut.group.quaternion.copy(this.orientation);

    this.axis.set(1, 0, 0).applyQuaternion(this.orientation);
    const upright = Math.sqrt(Math.max(0, 1 - this.axis.y ** 2));
    const { ringRadius, tubeRadius } = run.donut.shape;
    street.shadow.update(this.position, tubeRadius + ringRadius * upright, upright);
    this.squash.update(dt, this.soft, tubeRadius + ringRadius * upright);

    this.slingshot.update(run.slingshot, run.donut, run.band.isHooked, dt);
    this.spray(dt);
    const viewer = stage.camera.position;
    const ground = this.groundAt(this.position);
    this.particles.update(dt, viewer, (position) => this.groundAt(position));
    this.drops.update(dt, viewer, (position) => this.groundAt(position));
    if (this.camera.mode === "kitchen") this.trail.showOff(dt, this.position, viewer);
    else this.trail.update(dt, this.position, this.velocity, ground, run.phase === "rolling" && !run.reachedCup, viewer);

    this.camera.update(dt, { position: this.position, velocity: this.velocity, pull: this.pull });
    this.speedLines.update(dt, stage.camera, run.phase === "rolling" ? run.speed : 0);
    street.update(dt, viewer, this.position, stage.pixels);
    stage.followWithSun(this.position);
    stage.render(dt);
  }

  /** Height of the road, or of the coffee at the end of it. */
  private groundAt({ z }: Vector3): number {
    const { hills, plan, cup } = this.street.level;
    return -z > plan.length + 0.5 ? cup.centre.y : hills.heightAt(-z);
  }

  private showImpact(speed: number, contact: Contact): void {
    const force = MathUtils.clamp((speed - 1.5) / 8, 0, 1);
    if (force <= 0) return;
    if (contact.isGround) this.squash.hit(force);
    this.camera.shake(contact.isGround ? force * 0.55 : 0.25 + force * 0.75);
    this.drift.copy(this.velocity).multiplyScalar(0.35).addScaledVector(contact.normal, 1.2);
    this.particles.burst(contact.surface === Surface.Snow ? BURSTS.snow : BURSTS.crumbs, contact.point, this.drift, 0.3 + force * 1.2);
  }

  /** Sugar when the donut slides, foam when the soda fires. */
  private spray(dt: number): void {
    const { donut, world, fizz, phase } = this.run;
    if (phase !== "rolling") return;
    const { footing } = world;
    const isLoose = footing.surface === Surface.Snow || footing.surface === Surface.Gravel;
    const sliding = footing.grounded && footing.slipSpeed > 1.2 && donut.speed > 2;
    const amount = sliding ? Math.min(70, footing.slipSpeed * 14) : isLoose && footing.grounded ? donut.speed * 1.6 : 0;
    if (Math.random() < dt * amount) {
      this.spot.copy(donut.position).addScaledVector(footing.normal, -donut.shape.outerRadius * 0.95);
      this.drift.copy(this.velocity).multiplyScalar(0.55).setY(1.1);
      const kind = footing.surface === Surface.Snow ? BURSTS.snow : footing.surface === Surface.Gravel ? BURSTS.dust : BURSTS.sugar;
      this.particles.burst(kind, this.spot, this.drift, footing.surface === Surface.Icing ? 2 : 1);
    }
    if (fizz.isBurning && Math.random() < dt * 62) {
      this.spot.copy(donut.position).addScaledVector(donut.velocity, -0.6 / Math.max(1, donut.speed));
      this.drift.copy(this.velocity).multiplyScalar(0.45);
      this.particles.burst(BURSTS.foam, this.spot, this.drift);
    }
  }
}
