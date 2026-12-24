import { Group, MathUtils, Quaternion, Vector3 } from "three";
import type { Run, RunListener } from "../game/Run";
import type { Level } from "../level/Level";
import type { ModLoadout } from "../mods/ModLoadout";
import type { Contact } from "../physics/Contact";
import { Surface } from "../physics/Surface";
import { BestMarker } from "./BestMarker";
import { CameraRig, type CameraMode } from "./CameraRig";
import { CoinView } from "./CoinView";
import { ContactShadow } from "./ContactShadow";
import { CupView } from "./CupView";
import { DonutModel } from "./DonutModel";
import { LevelView } from "./LevelView";
import { Materials } from "./Materials";
import { BURSTS, Particles } from "./Particles";
import { PropView } from "./PropView";
import { SlingshotView } from "./SlingshotView";
import { SpeedLines } from "./SpeedLines";
import { Squash } from "./Squash";
import { Stage } from "./Stage";
import type { TextureLibrary } from "./TextureLibrary";

/** Shows a run. It reads the physics and never changes it. */
export class GameScene {
  readonly stage: Stage;
  readonly camera: CameraRig;

  private readonly level: Level;
  private readonly street: LevelView;
  private readonly donut: DonutModel;
  private readonly slingshot: SlingshotView;
  private readonly props: PropView;
  private readonly coins: CoinView;
  private readonly cup: CupView;
  private readonly best: BestMarker;
  private readonly shadow: ContactShadow;
  private readonly particles = new Particles();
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
  private run!: Run;
  private pull = 0;

  constructor(canvas: HTMLCanvasElement, textures: TextureLibrary, level: Level) {
    this.level = level;
    this.stage = new Stage(canvas, textures);
    this.camera = new CameraRig(this.stage.camera, level);
    const materials = new Materials(textures);
    this.street = new LevelView(level, materials);
    this.donut = new DonutModel(materials);
    this.slingshot = new SlingshotView(materials);
    this.props = new PropView(level.props, materials);
    this.coins = new CoinView(level.coins.coins);
    this.cup = new CupView(level, materials);
    this.best = new BestMarker(level);
    this.shadow = new ContactShadow(level.ground);
    this.soft.add(this.donut.group);
    this.stage.scene.add(
      this.street.group,
      this.soft,
      this.slingshot.group,
      this.props.group,
      this.coins.mesh,
      this.cup.group,
      this.best.group,
      this.shadow.mesh,
      this.particles.mesh,
      this.speedLines.mesh,
    );
  }

  /** Starts showing a new run with the mods the player owns. */
  show(run: Run, loadout: ModLoadout, bestDistance: number): void {
    this.run = run;
    this.pull = 0;
    this.dress(loadout);
    this.slingshot.setUp(run.slingshot, loadout.toJSON().band ?? 0);
    this.props.reset();
    this.coins.reset();
    this.squash.reset();
    this.best.showAt(bestDistance);
  }

  dress(loadout: ModLoadout): void {
    this.donut.dress(loadout.build(), loadout.toJSON());
  }

  celebrateMod(): void {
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
    onCoin: (coin) => this.coins.pop(coin),
    onSmash: (prop) => {
      this.particles.burst(BURSTS.crumbs, prop.position, this.drift.copy(this.velocity).multiplyScalar(0.5));
      this.camera.shake(0.32);
    },
    onImpact: (speed, contact) => this.showImpact(speed, contact),
    onSplash: () => {
      this.cup.splash(this.run.donut.position);
      this.particles.burst(BURSTS.coffee, this.spot.copy(this.run.donut.position), this.drift.set(0, 5, 0));
      this.camera.shake(0.7);
    },
  };

  render(dt: number): void {
    const { run } = this;
    run.readPose(this.position, this.orientation);
    run.readVelocity(this.velocity);
    this.soft.position.copy(this.position);
    this.donut.group.quaternion.copy(this.orientation);

    this.axis.set(1, 0, 0).applyQuaternion(this.orientation);
    const upright = Math.sqrt(Math.max(0, 1 - this.axis.y ** 2));
    const { ringRadius, tubeRadius } = run.donut.shape;
    this.shadow.update(this.position, tubeRadius + ringRadius * upright, upright);
    this.squash.update(dt, this.soft, tubeRadius + ringRadius * upright);

    this.slingshot.update(run.slingshot, run.donut, run.band.isHooked, dt);
    this.props.update();
    this.coins.update(dt, this.position.z);
    this.spray(dt);
    this.particles.update(dt, this.stage.camera.position, ({ z }) => this.level.hills.heightAt(Math.min(-z, this.level.plan.length)));

    this.camera.update(dt, { position: this.position, velocity: this.velocity, pull: this.pull });
    this.speedLines.update(dt, this.stage.camera, run.phase === "rolling" ? run.speed : 0);
    this.street.update(this.stage.camera.position);
    this.cup.update(dt, this.stage.camera.position.z);
    this.stage.followWithSun(this.position);
    this.stage.render(dt);
  }

  private showImpact(speed: number, contact: Contact): void {
    const force = MathUtils.clamp((speed - 1.5) / 8, 0, 1);
    if (force <= 0) return;
    if (contact.isGround) this.squash.hit(force);
    this.camera.shake(contact.isGround ? force * 0.55 : 0.25 + force * 0.75);
    this.drift.copy(this.velocity).multiplyScalar(0.35).addScaledVector(contact.normal, 1.2);
    this.particles.burst(BURSTS.crumbs, contact.point, this.drift, 0.3 + force * 1.2);
  }

  /** Sugar when the donut slides, foam when the soda fires. */
  private spray(dt: number): void {
    const { donut, world, fizz, phase } = this.run;
    if (phase !== "rolling") return;
    const { footing } = world;
    const sliding = footing.grounded && footing.slipSpeed > 1.2 && donut.speed > 2;
    if (sliding && Math.random() < dt * Math.min(70, footing.slipSpeed * 14)) {
      this.spot.copy(donut.position).addScaledVector(footing.normal, -donut.shape.outerRadius * 0.95);
      this.drift.copy(this.velocity).multiplyScalar(0.55).setY(1.1);
      this.particles.burst(BURSTS.sugar, this.spot, this.drift, footing.surface === Surface.Icing ? 2 : 1);
    }
    if (fizz.isBurning && Math.random() < dt * 62) {
      this.spot.copy(donut.position).addScaledVector(donut.velocity, -0.6 / Math.max(1, donut.speed));
      this.drift.copy(this.velocity).multiplyScalar(0.45);
      this.particles.burst(BURSTS.foam, this.spot, this.drift);
    }
  }
}
