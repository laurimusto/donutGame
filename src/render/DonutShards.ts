import { BufferAttribute, BufferGeometry, CircleGeometry, Group, type Material, MathUtils, Mesh, type MeshPhysicalMaterial, Quaternion, Vector3 } from "three";
import type { TorusShape } from "../physics/TorusShape";

const PIECES = 9;
const FALL = 13; // m/s²
/** Share of the bounce that the pieces keep. All of it would throw them behind the camera. */
const KEEP = 0.08;
const TAU = Math.PI * 2;

interface Shard {
  mesh: Group;
  velocity: Vector3;
  axis: Vector3;
  spin: number;
  /** Half of its thickness: it comes to rest this high over the road, m. */
  size: number;
}

/** The donut in pieces: slices with icing outside and crumb inside, that fly away and roll out. */
export class DonutShards {
  readonly group = new Group();
  private shards: Shard[] = [];
  private readonly turn = new Quaternion();

  get isEmpty(): boolean {
    return this.shards.length === 0;
  }

  /** @param parts what the donut is made of @param velocity of the donut right after the hit */
  burst(parts: readonly Mesh[], crumb: MeshPhysicalMaterial, shape: TorusShape, size: number, position: Vector3, orientation: Quaternion, velocity: Vector3): void {
    this.clear();
    for (let i = 0; i < PIECES; i++) {
      const [from, to] = [(i / PIECES) * TAU, ((i + 1) / PIECES) * TAU];
      const middle = (from + to) / 2;
      const out = new Vector3(0, Math.sin(middle), Math.cos(middle));
      const centre = out.clone().multiplyScalar(shape.ringRadius);
      const mesh = new Group();
      for (const { geometry, material } of parts) {
        const slice = DonutShards.slice(geometry, from, to, centre);
        if (slice) mesh.add(new Mesh(slice, material as Material));
      }
      for (const angle of [from, to]) mesh.add(DonutShards.cut(angle, angle === from ? -1 : 1, shape, centre, crumb));
      mesh.traverse((part) => (part.castShadow = true));
      mesh.scale.setScalar(size);
      mesh.quaternion.copy(orientation);
      mesh.position.copy(centre).multiplyScalar(size).applyQuaternion(orientation).add(position);
      out.applyQuaternion(orientation).multiplyScalar(1.4 + Math.random() * 2);
      out.z *= 0.5; // not into the camera
      this.shards.push({
        mesh,
        velocity: out.addScaledVector(velocity, KEEP).add(new Vector3(MathUtils.randFloatSpread(5), 2 + Math.random() * 3.5, MathUtils.randFloatSpread(1.6))),
        axis: new Vector3().randomDirection(),
        spin: 6 + Math.random() * 12,
        size: shape.tubeRadius * size * 0.75,
      });
      this.group.add(mesh);
    }
  }

  update(dt: number, groundAt: (position: Vector3) => number): void {
    for (const shard of this.shards) {
      const { mesh, velocity, axis, size } = shard;
      velocity.y -= FALL * dt;
      mesh.position.addScaledVector(velocity, dt);
      mesh.quaternion.premultiply(this.turn.setFromAxisAngle(axis, shard.spin * dt));
      const floor = groundAt(mesh.position) + size;
      if (mesh.position.y >= floor) continue;
      mesh.position.y = floor;
      const isResting = Math.abs(velocity.y) < 1.2;
      velocity.y = isResting ? 0 : -velocity.y * 0.38;
      const grip = Math.exp(-dt * (isResting ? 4 : 12));
      velocity.x *= grip;
      velocity.z *= grip;
      shard.spin *= grip;
    }
  }

  clear(): void {
    this.group.clear();
    // The materials belong to the donut.
    for (const { mesh } of this.shards) mesh.traverse((part) => part instanceof Mesh && part.geometry.dispose());
    this.shards = [];
  }

  /** The triangles between two angles around the hole. */
  private static slice(whole: BufferGeometry, from: number, to: number, centre: Vector3): BufferGeometry | null {
    const flat = whole.index ? whole.toNonIndexed() : whole;
    const position = flat.getAttribute("position");
    const kept: number[] = [];
    for (let i = 0; i < position.count; i += 3) {
      const y = position.getY(i) + position.getY(i + 1) + position.getY(i + 2);
      const z = position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2);
      const angle = (Math.atan2(y, z) + TAU) % TAU;
      if (angle >= from && angle < to) kept.push(i, i + 1, i + 2);
    }
    if (kept.length === 0) return null;
    const slice = new BufferGeometry();
    for (const [name, all] of Object.entries(flat.attributes)) {
      const { itemSize } = all;
      const values = new Float32Array(kept.length * itemSize);
      kept.forEach((from, i) => {
        for (let k = 0; k < itemSize; k++) values[i * itemSize + k] = all.getComponent(from, k);
      });
      slice.setAttribute(name, new BufferAttribute(values, itemSize));
    }
    return slice.translate(-centre.x, -centre.y, -centre.z);
  }

  /** The torn side, where the crumb shows. */
  private static cut(angle: number, side: 1 | -1, { ringRadius, tubeRadius }: TorusShape, centre: Vector3, crumb: MeshPhysicalMaterial): Mesh {
    const disc = new CircleGeometry(tubeRadius * 0.95, 18);
    const across = new Vector3(0, Math.cos(angle), -Math.sin(angle)).multiplyScalar(side);
    const mesh = new Mesh(disc, crumb);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), across);
    mesh.position.set(0, Math.sin(angle), Math.cos(angle)).multiplyScalar(ringRadius).sub(centre);
    return mesh;
  }
}
