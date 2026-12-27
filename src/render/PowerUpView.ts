import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  RingGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import type { Level } from "../level/Level";
import { PowerUpField, type Bubble, type PowerUpKind } from "../level/PowerUpField";
import { POWER_UP_TINTS } from "../looks/powerUpTints";
import { Aura } from "./Aura";
import { powerUpModel } from "./PowerUpModels";

const RANGE = 170; // m
/** In fog, light is gone after this share of the sight. Added light would shine through it. */
const [DIM_FROM, DIM_TO] = [0.3, 0.8] as const;
const RADIUS = 0.72;
const BEAM = 5; // m high
const POP_TIME = 0.24; // s

/** One bubble with its model, a ring on the road and a beam you see from far away. */
class Hanging {
  readonly group = new Group();
  private readonly aura: Aura;
  private popping = 0;
  private dressedAs: PowerUpKind | null = null;

  constructor(
    readonly bubble: Bubble,
    private readonly model: Mesh,
    private readonly ring: Mesh,
    private readonly beam: Mesh,
    slope: number,
    /** How far you can see here, m. Null on a clear day. */
    private readonly sight: number | null,
    private readonly modelOf: (kind: PowerUpKind) => BufferGeometry,
  ) {
    this.aura = new Aura(RADIUS, POWER_UP_TINTS[bubble.kind]);
    ring.position.y = 0.05 - PowerUpField.HEIGHT;
    ring.rotation.x = Math.atan(slope) - Math.PI / 2;
    beam.position.y = BEAM / 2 - PowerUpField.HEIGHT;
    this.group.add(model, this.aura, ring, beam);
    this.group.position.copy(bubble.position);
  }

  /** Something else may hang here in every run. */
  private dress(): void {
    const { kind } = this.bubble;
    if (kind === this.dressedAs) return;
    this.dressedAs = kind;
    this.model.geometry = this.modelOf(kind);
    this.aura.tint = POWER_UP_TINTS[kind];
    for (const { material } of [this.ring, this.beam]) (material as MeshBasicMaterial).color.set(POWER_UP_TINTS[kind]);
  }

  reset(): void {
    this.dress();
    this.popping = this.bubble.taken ? POP_TIME : 0; // a gift behind a door is not there yet
  }

  update(dt: number, time: number, ahead: number): void {
    const { bubble, group, model } = this;
    this.popping = bubble.taken ? this.popping + dt : 0;
    group.visible = ahead < (this.sight ? this.sight * DIM_TO : RANGE) && ahead > -4 && this.popping < POP_TIME;
    if (!group.visible) return;
    const t = this.popping / POP_TIME;
    const beat = time * 2.4 + bubble.position.z;
    this.aura.scale.setScalar(1 + t * 0.7);
    const clear = this.sight ? 1 - MathUtils.smoothstep(ahead, this.sight * DIM_FROM, this.sight * DIM_TO) : 1;
    this.aura.strength = (1 - t) ** 2 * clear;
    (this.beam.material as MeshBasicMaterial).opacity = clear;
    (this.ring.material as MeshBasicMaterial).opacity = 0.85 * clear;
    this.ring.visible = !bubble.taken;
    // The light must not fill the screen when the camera drives through it.
    this.beam.visible = !bubble.taken && ahead > 13;
    model.position.y = Math.sin(beat) * 0.05;
    model.rotation.y = Math.sin(time * 1.3 + bubble.position.z) * 0.75;
    const breath = bubble.kind === "giant" ? 1 + 0.32 * Math.sin(beat * 1.6) : 1.06;
    const squeeze = bubble.kind === "bounce" ? 1 + 0.18 * Math.sin(beat * 2.6) : 1;
    model.scale.set(breath / Math.sqrt(squeeze), breath * squeeze, breath / Math.sqrt(squeeze)).multiplyScalar(1 - t);
  }
}

/** All power-ups of a street. */
export class PowerUpView {
  readonly group = new Group();
  private readonly hanging: Hanging[];
  private time = 0;

  constructor(level: Level) {
    const models = new Map<PowerUpKind, BufferGeometry>();
    const glaze = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.1, emissive: "#ffffff", emissiveIntensity: 0.06 });
    const [ring, beam] = [new RingGeometry(0.62, 0.86, 44), PowerUpView.beam()];
    const modelOf = (kind: PowerUpKind) => {
      const geometry = models.get(kind) ?? powerUpModel(kind);
      models.set(kind, geometry);
      return geometry;
    };
    this.hanging = level.powerUps.items.map((bubble) => {
      const { kind, position } = bubble;
      const model = new Mesh(modelOf(kind), glaze);
      model.castShadow = true;
      const tint = new Color(POWER_UP_TINTS[kind]);
      const light = new MeshBasicMaterial({ color: tint, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, side: DoubleSide });
      const spot = new MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      return new Hanging(bubble, model, new Mesh(ring, spot), new Mesh(beam, light), level.hills.slopeAt(-position.z), level.plan.sight ?? null, modelOf);
    });
    for (const { group } of this.hanging) this.group.add(group);
  }

  reset(): void {
    for (const one of this.hanging) one.reset();
  }

  update(dt: number, viewer: Vector3): void {
    this.time += dt;
    for (const one of this.hanging) one.update(dt, this.time, viewer.z - one.bubble.position.z);
  }

  /** Light that fades to nothing at the top. */
  private static beam(): BufferGeometry {
    const geometry = new CylinderGeometry(0.62, 0.72, BEAM, 32, 1, true);
    const position = geometry.getAttribute("position");
    const colour = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) colour.fill(position.getY(i) < 0 ? 0.3 : 0, i * 3, i * 3 + 3);
    geometry.setAttribute("color", new BufferAttribute(colour, 3));
    return geometry;
  }
}
