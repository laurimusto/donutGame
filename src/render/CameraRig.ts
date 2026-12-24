import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import type { Level } from "../level/Level";

export type CameraMode = "aim" | "chase" | "kitchen" | "rest" | "cup";

const DONUT_SIZE = 1.2; // m, with some air around it
/** Further than this (m) the camera jumps, instead of flying through houses. */
const LONGEST_GLIDE = 25;

/** What the camera needs to know about the donut in this frame. */
export interface CameraSubject {
  position: Vector3;
  velocity: Vector3;
  /** How far the band is pulled, 0..1. */
  pull: number;
}

const SETTLE: Record<CameraMode, number> = { aim: 5, chase: 8.5, kitchen: 4.5, rest: 2.2, cup: 2.4 };

/** Follows the donut smoothly and shakes on hard hits. */
export class CameraRig {
  mode: CameraMode = "aim";
  /** Part of the screen that a sheet covers from below, 0..1. */
  covered = 0;

  private readonly place = new Vector3();
  private readonly look = new Vector3();
  private readonly wantedPlace = new Vector3();
  private readonly wantedLook = new Vector3();
  private fov = 60;
  private wantedFov = 60;
  private lift = 0;
  private shaking = 0;
  private orbit = 0;
  private time = 0;
  private fresh = true;

  constructor(
    private readonly camera: PerspectiveCamera,
    /** The street under the camera. Changes when the player picks another one. */
    public level: Level,
  ) {}

  /** `strength` 0..1. */
  shake(strength: number): void {
    this.shaking = Math.min(1, Math.max(this.shaking, strength));
  }

  /** Opens the view for a moment, `degrees` wider. Feels like a push. */
  kick(degrees: number): void {
    this.fov = Math.min(88, this.fov + degrees);
  }

  /** Jumps to the next view instead of gliding there. */
  cut(): void {
    this.fresh = true;
  }

  update(dt: number, subject: CameraSubject): void {
    this.time += dt;
    this.orbit = this.mode === "rest" ? this.orbit + dt * 0.25 : 0;
    this[this.mode](subject);

    if (this.place.distanceTo(this.wantedPlace) > LONGEST_GLIDE) this.fresh = true;
    const blend = this.fresh ? 1 : 1 - Math.exp(-SETTLE[this.mode] * dt);
    this.fresh = false;
    if (this.mode === "chase") {
      // Never lag behind along the street, only sideways and up.
      this.place.z = MathUtils.lerp(this.place.z, this.wantedPlace.z, 1 - Math.exp(-16 * dt)) + subject.velocity.z * dt * 0.92;
      this.look.z += subject.velocity.z * dt * 0.92;
    }
    this.place.lerp(this.wantedPlace, blend);
    this.look.lerp(this.wantedLook, blend);
    this.fov += (this.wantedFov - this.fov) * (1 - Math.exp(-3 * dt));
    this.lift += (this.covered - this.lift) * blend;
    this.apply(dt);
  }

  private aim({ position, pull }: CameraSubject): void {
    const s = -position.z;
    const back = 6.4 - pull * 2.2;
    this.put(position.x * 0.4 + 1.5 * (1 - pull), s - back, 2.35 - pull * 0.7);
    this.lookAt(position.x * 0.2 - 1.1 * (1 - pull), s + 6.5, 0.5);
    this.wantedFov = 58 - pull * 5;
  }

  private chase({ position, velocity }: CameraSubject): void {
    const speed = velocity.length();
    const s = -position.z;
    const x = MathUtils.clamp(position.x * 0.93 + velocity.x * 0.09, -7.9, 7.9);
    this.put(x, s - 4.2 - speed * 0.045, 1.85);
    const flying = position.y - 0.6 - this.groundAt(s);
    if (flying > 0) this.wantedPlace.y += flying * 0.62;
    this.lookAt(position.x * 0.8 + velocity.x * 0.2, s + 8.5, 0.3);
    if (flying > 0) this.wantedLook.y += flying * 0.4;
    this.wantedFov = 60 + MathUtils.clamp((speed - 7) * 0.95, 0, 17);
  }

  /** Looks at the iced side of the donut. */
  private kitchen({ position }: CameraSubject): void {
    this.wantedFov = 44;
    const distance = this.distanceToFit(0.86);
    const angle = 1.06 + Math.sin(this.time * 0.5) * 0.09;
    this.wantedPlace.set(
      position.x + Math.sin(angle) * distance,
      position.y + distance * 0.17,
      position.z + Math.cos(angle) * distance,
    );
    this.wantedLook.copy(position);
  }

  /** Slow circle around the donut after the run. */
  private rest({ position }: CameraSubject): void {
    this.wantedFov = 48;
    const distance = Math.max(3.2, this.distanceToFit(0.62));
    const angle = 0.5 + this.orbit;
    this.wantedPlace.set(
      MathUtils.clamp(position.x + Math.sin(angle) * distance * 0.8, -7.6, 7.6),
      position.y + distance * 0.5,
      position.z + Math.cos(angle) * distance * 0.8,
    );
    this.wantedPlace.y = Math.max(this.wantedPlace.y, this.groundAt(-this.wantedPlace.z) + 0.7);
    this.wantedLook.copy(position);
  }

  /** Distance at which the donut fills `share` of the free part of the screen. */
  private distanceToFit(share: number): number {
    const free = 1 - this.covered;
    const height = 2 * Math.tan(MathUtils.degToRad(this.wantedFov) / 2);
    const byHeight = DONUT_SIZE / (height * free * share);
    const byWidth = DONUT_SIZE / (height * this.camera.aspect * 0.86);
    return Math.max(byHeight, byWidth);
  }

  /** Stands in the doorway of the cup and looks down at the splash. */
  private cup({ position }: CameraSubject): void {
    const end = this.level.plan.length;
    const { centre } = this.level.cup;
    this.put(position.x * 0.3, end - 1.1, 3.3);
    this.wantedLook.set(position.x * 0.7, centre.y, position.z * 0.7 + centre.z * 0.3 + 0.8);
    this.wantedFov = 60;
  }

  private groundAt(s: number): number {
    return this.level.hills.heightAt(Math.min(s, this.level.plan.length));
  }

  private put(x: number, s: number, up: number): void {
    this.wantedPlace.set(x, this.groundAt(s) + up, -s);
  }

  private lookAt(x: number, s: number, up: number): void {
    this.wantedLook.set(x, this.groundAt(s) + up, -s);
  }

  private apply(dt: number): void {
    this.shaking = Math.max(0, this.shaking - dt * 1.9);
    const jolt = this.shaking ** 2 * 0.16;
    const t = this.time * 38;
    this.camera.position.copy(this.place);
    this.camera.position.x += Math.sin(t) * jolt;
    this.camera.position.y += Math.sin(t * 1.31 + 2) * jolt;
    this.camera.lookAt(this.look);
    this.camera.rotateZ(Math.sin(t * 0.83 + 4) * jolt * 0.22);
    this.camera.fov = this.fov;
    // Slides the picture up, so its middle is the middle of the free area.
    this.camera.setViewOffset(1000 * this.camera.aspect, 1000, 0, this.lift * 500, 1000 * this.camera.aspect, 1000);
  }
}
