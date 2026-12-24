import {
  Color,
  DoubleSide,
  ExtrudeGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import type { Trail, TrailShape } from "../looks/Cosmetic";

const MOST = 150; // pieces in the air at the same time
const FAST_ENOUGH = 2.5; // m/s

interface Piece {
  position: Vector3;
  velocity: Vector3;
  axis: Vector3;
  spin: number;
  size: number;
  age: number;
  life: number;
}

const flat = (shape: Shape, thick: number) => new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);

/** One metre wide. The trail scales it down. */
const PIECES: Record<Exclude<TrailShape, "none">, () => BufferGeometry> = {
  lump: () => new IcosahedronGeometry(0.5, 1),
  bubble: () => new SphereGeometry(0.5, 14, 10),
  paper: () => new PlaneGeometry(1, 0.6),
  heart: () => {
    const shape = new Shape().moveTo(0, -0.45);
    shape.bezierCurveTo(-0.75, 0.05, -0.42, 0.62, 0, 0.24);
    shape.bezierCurveTo(0.42, 0.62, 0.75, 0.05, 0, -0.45);
    return flat(shape, 0.22);
  },
  star: () => {
    const shape = new Shape();
    for (let i = 0; i < 10; i++) {
      const far = i % 2 ? 0.23 : 0.5;
      const angle = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) shape.moveTo(Math.cos(angle) * far, Math.sin(angle) * far);
      else shape.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
    }
    return flat(shape, 0.18);
  },
  flake: () => {
    const shape = new Shape();
    for (let i = 0; i < 24; i++) {
      const far = [0.5, 0.2, 0.34, 0.2][i % 4]!;
      const angle = (i / 24) * Math.PI * 2;
      if (i === 0) shape.moveTo(Math.cos(angle) * far, Math.sin(angle) * far);
      else shape.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
    }
    return flat(shape, 0.06);
  },
};

/** What the donut leaves behind: hearts, stars, bubbles. Only for looks. */
export class TrailView {
  mesh: InstancedMesh | null = null;
  private trail: Trail | null = null;
  private pieces: Piece[] = [];
  private next = 0;
  private owed = 0;
  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly scale = new Vector3();
  private readonly spot = new Vector3();

  /** Changes the trail. Returns the new mesh, or null for no trail. */
  wear(trail: Trail): InstancedMesh | null {
    if (trail === this.trail) return this.mesh;
    this.trail = trail;
    this.dispose();
    if (trail.shape === "none") return null;
    const material = trail.isBright
      ? new MeshBasicMaterial({ side: DoubleSide })
      : new MeshStandardMaterial({ roughness: 0.35, side: DoubleSide, transparent: trail.shape === "bubble", opacity: trail.shape === "bubble" ? 0.45 : 1 });
    const mesh = new InstancedMesh(PIECES[trail.shape](), material, MOST);
    mesh.frustumCulled = false;
    const tint = new Color();
    this.pieces = Array.from({ length: MOST }, (_, i) => {
      mesh.setMatrixAt(i, this.matrix.makeScale(0, 0, 0));
      mesh.setColorAt(i, tint.set(trail.colours[i % trail.colours.length]!).multiplyScalar(trail.isBright ? 1.25 : 1));
      return { position: new Vector3(), velocity: new Vector3(), axis: new Vector3(0, 1, 0), spin: 0, size: 0, age: 1, life: 0 };
    });
    this.mesh = mesh;
    return mesh;
  }

  /** @param ground height of the road under the donut */
  update(dt: number, donut: Vector3, velocity: Vector3, ground: number, isRolling: boolean, viewer: Vector3): void {
    if (!this.trail) return;
    const speed = velocity.length();
    if (isRolling && speed > FAST_ENOUGH) this.owed += speed * this.trail.density * dt;
    for (; this.owed >= 1; this.owed--) this.drop(donut, velocity, ground, dt);
    this.fly(dt, viewer);
  }

  /** Lets pieces fly off a donut that stands still, so the player can see the trail. */
  showOff(dt: number, donut: Vector3, viewer: Vector3): void {
    if (!this.trail) return;
    this.owed += this.trail.density * 13 * dt;
    for (; this.owed >= 1; this.owed--) {
      const angle = Math.random() * Math.PI * 2;
      this.spot.set(0.16, Math.sin(angle), Math.cos(angle));
      const piece = this.nextPiece(this.trail);
      piece.position.copy(donut).addScaledVector(this.spot, 0.56);
      piece.velocity.copy(this.spot).multiplyScalar(0.9);
    }
    this.fly(dt, viewer);
  }

  private fly(dt: number, viewer: Vector3): void {
    const { mesh, trail } = this;
    if (!mesh || !trail) return;
    this.pieces.forEach((piece, i) => {
      if (piece.age >= piece.life) return;
      piece.age += dt;
      piece.velocity.y += trail.rise * dt;
      piece.velocity.multiplyScalar(1 - Math.min(1, 1.6 * dt));
      piece.position.addScaledVector(piece.velocity, dt);
      const t = Math.min(1, piece.age / piece.life);
      this.turn.setFromAxisAngle(piece.axis, piece.spin * piece.age);
      const clear = MathUtils.smoothstep(piece.position.distanceTo(viewer), 0.9, 2.4);
      this.scale.setScalar(piece.size * Math.min(1, t * 8) * (1 - t * t) * clear);
      mesh.setMatrixAt(i, this.matrix.compose(piece.position, this.turn, this.scale));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  private drop(donut: Vector3, velocity: Vector3, ground: number, dt: number): void {
    const piece = this.nextPiece(this.trail!);
    this.spot.copy(velocity).setLength(0.35);
    piece.position.copy(donut).sub(this.spot).addScaledVector(velocity, -Math.random() * dt);
    piece.position.x += TrailView.either() * 0.14;
    piece.position.y = Math.max(ground + 0.08, donut.y - 0.4 + Math.random() * 0.45);
    this.spot.set(TrailView.either() * 0.8, 0.5 + Math.random() * 0.9, TrailView.either() * 0.5);
    piece.velocity.copy(velocity).multiplyScalar(0.16).add(this.spot);
  }

  /** The oldest piece starts again, with a new size, spin and life. */
  private nextPiece({ size, life }: Trail): Piece {
    const piece = this.pieces[this.next]!;
    this.next = (this.next + 1) % MOST;
    piece.axis.set(TrailView.either() * 0.5, 1, TrailView.either() * 0.5).normalize();
    piece.spin = TrailView.either() * 5;
    piece.size = size * (0.7 + Math.random() * 0.7);
    piece.life = life * (0.7 + Math.random() * 0.6);
    piece.age = 0;
    return piece;
  }

  /** -1..1 */
  private static either(): number {
    return Math.random() * 2 - 1;
  }

  private dispose(): void {
    this.mesh?.geometry.dispose();
    (this.mesh?.material as MeshBasicMaterial | undefined)?.dispose();
    this.mesh?.dispose();
    this.mesh?.removeFromParent();
    this.mesh = null;
  }
}
