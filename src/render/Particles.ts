import {
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";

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
  /** Pieces start on a ring this wide and fly outwards, metres. */
  ring?: number;
}

/** A bubble pops: many drops in one colour. */
export const popIn = (colour: string): Burst => ({ count: 34, colours: [colour, "#ffffff", colour], size: 0.05, spread: 5.4, life: 0.65, fall: 0.35 });

export const BURSTS = {
  crumbs: { count: 14, colours: ["#d99a52", "#f1cf98", "#b8702f", "#f27fa9"], size: 0.036, spread: 3.2, life: 0.9 },
  sprinkles: { count: 40, colours: ["#ffffff", "#ffd447", "#46d3b4", "#4a9cf0", "#e23b52"], size: 0.026, spread: 3.4, life: 1.1 },
  sugar: { count: 1, colours: ["#ffffff", "#fbd3e1"], size: 0.032, spread: 1.1, life: 0.45 },
  snow: { count: 2, colours: ["#ffffff", "#eaf3ff"], size: 0.042, spread: 1.2, life: 0.55 },
  sand: { count: 2, colours: ["#e2a66f", "#c9824f", "#f0c08c"], size: 0.03, spread: 1.2, life: 0.55 },
  ash: { count: 2, colours: ["#b9b9c4", "#8f8f9a", "#dcdce4"], size: 0.032, spread: 1.4, life: 1.1, fall: 0.4 },
  spray: { count: 3, colours: ["#dfeaf6", "#ffffff", "#b4c7db"], size: 0.024, spread: 1.5, life: 0.42 },
  syrup: { count: 2, colours: ["#7a3508", "#a8561a", "#d58a4a"], size: 0.034, spread: 1.3, life: 0.6 },
  dust: { count: 2, colours: ["#cdb48a", "#b99c70", "#dcc9a4"], size: 0.03, spread: 1.1, life: 0.5 },
  icing: { count: 3, colours: ["#ff5fa4", "#ff8dbf", "#ffd3e6"], size: 0.034, spread: 1.7, life: 0.5 },
  steam: { count: 3, colours: ["#ff9a3d", "#ffd08a", "#fff1dc", "#7a4526"], size: 0.034, spread: 1, life: 0.42, fall: 0.15 },
  glass: { count: 46, colours: ["#e4f8ff", "#9fe2ff", "#ffffff"], size: 0.05, spread: 5.2, life: 0.9 },
  wreck: { count: 30, colours: ["#c8ccd0", "#8b9299", "#ffcf6b", "#5b6066"], size: 0.062, spread: 5, life: 1 },
  caramel: { count: 16, colours: ["#ffcf3f", "#ff8a00", "#ffe27a"], size: 0.034, spread: 2.6, life: 0.7 },
  foam: { count: 7, colours: ["#ffffff", "#f6eee0"], size: 0.036, spread: 1.7, life: 0.5, fall: 0.2 },
  coffee: { count: 110, colours: ["#4a2512", "#6b3a1c", "#8d5730"], size: 0.095, spread: 4.6, life: 2.2, ring: 0.5 },
} as const satisfies Record<string, Burst>;

/** Small things that fly around. Fixed number of pieces, the oldest are reused. */
export class Particles {
  readonly mesh: InstancedMesh;
  private readonly pool: Particle[] = [];
  private next = 0;
  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly axis = new Vector3();
  private readonly scale = new Vector3();
  private readonly colour = new Color();

  private constructor(
    geometry: BufferGeometry,
    material: Material,
    /** Share of the fall speed left after a hop. 0 = sinks in and is gone. */
    private readonly bounce: number,
  ) {
    this.mesh = new InstancedMesh(geometry, material, CAPACITY);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    for (let i = 0; i < CAPACITY; i++) {
      this.pool.push({ position: new Vector3(), velocity: new Vector3(), spin: new Vector3(1, 0, 0), size: 0, life: 1, age: 2, fall: 1 });
      this.mesh.setMatrixAt(i, this.matrix.makeScale(0, 0, 0));
      this.mesh.setColorAt(i, this.colour.set("#ffffff"));
    }
  }

  /** Crumbs, sugar, snow and foam. */
  static crumbs(): Particles {
    return new Particles(Particles.lump(), new MeshStandardMaterial({ roughness: 0.7 }), 0.35);
  }

  /** Coffee: smooth, shiny, and gone when it falls back into the cup. */
  static drops(): Particles {
    return new Particles(new SphereGeometry(1, 12, 8), new MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1 }), 0);
  }

  /** A ball with dents. Reads as a crumb or a bit of foam. */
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
      if (kind.ring) {
        const angle = Math.random() * Math.PI * 2;
        const outward = this.axis.set(Math.cos(angle), 0, Math.sin(angle));
        piece.position.addScaledVector(outward, kind.ring);
        piece.velocity.multiplyScalar(0.55).addScaledVector(outward, 2.4 * Math.random());
      }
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
      if (piece.position.y < floor && piece.velocity.y < 0) {
        piece.position.y = floor;
        piece.velocity.set(piece.velocity.x * 0.6, -piece.velocity.y * this.bounce, piece.velocity.z * 0.6);
        if (this.bounce === 0) piece.age = piece.life;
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
