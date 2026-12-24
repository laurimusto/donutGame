import { Color, IcosahedronGeometry, InstancedMesh, MathUtils, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";

const CAPACITY = 220;

interface Particle {
  position: Vector3;
  velocity: Vector3;
  spin: Vector3;
  size: number;
  life: number;
  age: number;
  fall: number;
}

/** What one puff looks like. */
export interface Burst {
  count: number;
  colours: readonly string[];
  /** Metres. */
  size: number;
  /** Random speed in all directions, m/s. */
  spread: number;
  /** Seconds each piece lives. */
  life: number;
  /** 1 = falls like a stone, 0 = floats. */
  fall?: number;
}

export const BURSTS = {
  crumbs: { count: 14, colours: ["#d99a52", "#f1cf98", "#b8702f", "#f27fa9"], size: 0.036, spread: 3.2, life: 0.9 },
  sprinkles: { count: 40, colours: ["#ffffff", "#ffd447", "#46d3b4", "#4a9cf0", "#e23b52"], size: 0.026, spread: 3.4, life: 1.1 },
  sugar: { count: 1, colours: ["#ffffff", "#fbd3e1"], size: 0.032, spread: 1.1, life: 0.45 },
  foam: { count: 7, colours: ["#ffffff", "#f6eee0"], size: 0.036, spread: 1.7, life: 0.5, fall: 0.2 },
  coffee: { count: 70, colours: ["#5a3018", "#7a4522", "#b07a45"], size: 0.15, spread: 6.5, life: 1.5 },
} as const satisfies Record<string, Burst>;

/** Crumbs, sugar and foam. Fixed number of pieces, oldest are reused. */
export class Particles {
  readonly mesh: InstancedMesh;
  private readonly pool: Particle[] = [];
  private next = 0;
  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly axis = new Vector3();
  private readonly scale = new Vector3();
  private readonly colour = new Color();

  constructor() {
    const material = new MeshStandardMaterial({ roughness: 0.7 });
    this.mesh = new InstancedMesh(Particles.lump(), material, CAPACITY);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    for (let i = 0; i < CAPACITY; i++) {
      this.pool.push({ position: new Vector3(), velocity: new Vector3(), spin: new Vector3(1, 0, 0), size: 0, life: 1, age: 2, fall: 1 });
      this.mesh.setMatrixAt(i, this.matrix.makeScale(0, 0, 0));
      this.mesh.setColorAt(i, this.colour.set("#ffffff"));
    }
  }

  /** A ball with dents. Reads as a crumb, a drop or a bit of foam. */
  private static lump(): IcosahedronGeometry {
    const geometry = new IcosahedronGeometry(1, 1);
    const position = geometry.getAttribute("position");
    const corner = new Vector3();
    for (let i = 0; i < position.count; i++) {
      corner.fromBufferAttribute(position, i);
      const dent = Math.sin(corner.x * 7.1 + corner.y * 3.7) * Math.cos(corner.z * 5.3 - corner.y * 4.1);
      corner.multiplyScalar(1 + dent * 0.24);
      position.setXYZ(i, corner.x, corner.y, corner.z);
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  burst(kind: Burst, position: Vector3, drift: Vector3, amount = 1): void {
    const count = Math.max(1, Math.round(kind.count * amount));
    for (let i = 0; i < count; i++) {
      const piece = this.pool[this.next]!;
      const random = () => Math.random() * 2 - 1;
      piece.position.copy(position);
      piece.velocity.set(random(), Math.random() * 1.2, random()).multiplyScalar(kind.spread).add(drift);
      piece.spin.set(random(), random(), random()).normalize();
      piece.size = kind.size * (0.5 + Math.random() * 0.9);
      piece.life = kind.life * (0.6 + Math.random() * 0.6);
      piece.age = 0;
      piece.fall = kind.fall ?? 1;
      this.colour.set(kind.colours[Math.floor(Math.random() * kind.colours.length)]!);
      this.mesh.setColorAt(this.next, this.colour);
      this.next = (this.next + 1) % CAPACITY;
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** Pieces right in front of the lens shrink away, so they never block the view. */
  update(dt: number, viewer: Vector3, floorAt: (position: Vector3) => number): void {
    this.pool.forEach((piece, i) => {
      if (piece.age > piece.life) return;
      piece.age += dt;
      piece.velocity.y -= 9.81 * piece.fall * dt;
      piece.velocity.multiplyScalar(1 - Math.min(1, 0.6 * dt));
      piece.position.addScaledVector(piece.velocity, dt);
      const floor = floorAt(piece.position) + piece.size * 0.5;
      if (piece.position.y < floor) {
        piece.position.y = floor;
        piece.velocity.set(piece.velocity.x * 0.6, Math.abs(piece.velocity.y) * 0.35, piece.velocity.z * 0.6);
      }
      const t = Math.min(1, piece.age / piece.life);
      this.turn.setFromAxisAngle(this.axis.copy(piece.spin), piece.age * 9);
      const clear = MathUtils.smoothstep(piece.position.distanceTo(viewer), 0.8, 2.6);
      this.scale.setScalar(piece.size * (1 - t * t) * clear);
      this.mesh.setMatrixAt(i, this.matrix.compose(piece.position, this.turn, this.scale));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
