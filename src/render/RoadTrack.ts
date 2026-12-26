import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial, type Vector3 } from "three";
import { GroundSample, type Ground } from "../physics/Ground";
import { Surface } from "../physics/Surface";

const PIECES = 150;
const PIECE_LENGTH = 0.32; // m
const LIFE = 2.6; // s
const WET_TIME = 1.1; // s that icing sticks to the donut after the stripe

interface Ink {
  colour: Color;
  strength: number;
}

const ink = (colour: string, strength: number): Ink => ({ colour: new Color(colour), strength });
const PINK = ink("#ff6fae", 0.95);
const RUBBER = ink("#2a211c", 0.5);
/** What the donut leaves on soft ground. Hard and dry ground stays clean. */
const SOFT = new Map<Surface, Ink>([
  [Surface.Snow, ink("#9db4d0", 0.75)],
  [Surface.Gravel, ink("#6b4f30", 0.5)],
  [Surface.Sand, ink("#8a4f2c", 0.5)],
  [Surface.MoonDust, ink("#5f5f6a", 0.6)],
  [Surface.Ice, ink("#f2fbff", 0.55)],
  [Surface.Wet, ink("#c3d2e2", 0.3)],
]);

/** The line the donut draws on the road: pink after icing, a furrow in snow, rubber when it slides. */
export class RoadTrack {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly position = new BufferAttribute(new Float32Array(PIECES * 4 * 3), 3);
  private readonly colour = new BufferAttribute(new Float32Array(PIECES * 4 * 4), 4);
  private readonly age = new Float32Array(PIECES).fill(LIFE);
  private readonly strength = new Float32Array(PIECES);
  private readonly sample = new GroundSample();
  private next = 0;
  private wet = 0;
  private last: { x: number; z: number; half: number } | null = null;
  /** Height of the lowest point of the donut, so the line lands on the right floor. */
  private feet = Infinity;

  constructor(private readonly ground: Ground) {
    const index: number[] = [];
    for (let i = 0; i < PIECES; i++) index.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", this.position);
    geometry.setAttribute("color", this.colour);
    geometry.setIndex(index);
    const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }

  reset(): void {
    this.age.fill(LIFE);
    this.last = null;
    this.wet = 0;
    this.fade(0);
  }

  /**
   * @param half half the width of the track, m
   * @param feet height of the lowest point of the donut
   */
  update(dt: number, donut: Vector3, surface: Surface, isTouching: boolean, slip: number, half: number, feet: number): void {
    this.feet = feet;
    this.wet = isTouching && surface === Surface.Icing ? WET_TIME : Math.max(0, this.wet - dt);
    const mark = isTouching ? this.inkFor(surface, slip) : null;
    if (!mark || donut.z > 0) this.last = null;
    else if (!this.last) this.last = { x: donut.x, z: donut.z, half };
    else if (Math.hypot(donut.x - this.last.x, donut.z - this.last.z) > PIECE_LENGTH) this.draw(donut, half, mark);
    this.fade(dt);
  }

  private inkFor(surface: Surface, slip: number): Ink | null {
    if (surface === Surface.Icing) return null; // pink on pink
    if (this.wet > 0) return { colour: PINK.colour, strength: PINK.strength * Math.min(1, this.wet / (WET_TIME * 0.7)) };
    return SOFT.get(surface) ?? (slip > 2.2 ? RUBBER : null);
  }

  private draw(donut: Vector3, half: number, { colour, strength }: Ink): void {
    const from = this.last!;
    const i = this.next;
    this.next = (this.next + 1) % PIECES;
    this.corner(i * 4, from.x - from.half, from.z);
    this.corner(i * 4 + 1, from.x + from.half, from.z);
    this.corner(i * 4 + 2, donut.x - half, donut.z);
    this.corner(i * 4 + 3, donut.x + half, donut.z);
    for (let k = 0; k < 4; k++) this.colour.setXYZ(i * 4 + k, colour.r, colour.g, colour.b);
    this.age[i] = 0;
    this.strength[i] = strength;
    this.last = { x: donut.x, z: donut.z, half };
    this.position.needsUpdate = true;
  }

  private corner(i: number, x: number, z: number): void {
    const { height, surface } = this.ground.sample(x, z, this.sample, this.feet);
    this.position.setXYZ(i, x, height + (surface === Surface.Icing ? 0.062 : 0.018), z);
  }

  private fade(dt: number): void {
    for (let i = 0; i < PIECES; i++) {
      this.age[i] = Math.min(LIFE, this.age[i]! + dt);
      const left = this.strength[i]! * (1 - this.age[i]! / LIFE);
      for (let k = 0; k < 4; k++) this.colour.setW(i * 4 + k, left);
    }
    this.colour.needsUpdate = true;
  }
}
