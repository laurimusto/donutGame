import type { InstancedMesh, Mesh, Vector3 } from "three";
import { Matrix4, Vector3 as Point } from "three";
import type { Outline } from "../physics/Outline";
import type { TorusShape } from "../physics/TorusShape";

/** How much of a lump moves the ring. The rest makes the tube thicker or thinner. */
const RING_SHARE = 0.55;

/**
 * Pushes a round donut into the outline of the dough. It remembers the round
 * one, so the player can shape the donut again and again without making it anew.
 */
export class DoughBender {
  private readonly round = new Map<Mesh, Float32Array>();
  private readonly point = new Point();
  private readonly matrix = new Matrix4();

  constructor(private readonly shape: TorusShape) {}

  /** Call once for each part, while it is still round. */
  remember(part: Mesh): void {
    const source = DoughBender.isInstanced(part) ? part.instanceMatrix.array : part.geometry.getAttribute("position").array;
    this.round.set(part, Float32Array.from(source));
  }

  bend(outline: Outline): void {
    for (const [part, round] of this.round) {
      if (DoughBender.isInstanced(part)) this.moveCopies(part, round, outline);
      else this.moveCorners(part, round, outline);
    }
  }

  /** Moves one point of the round donut to its place on the bent one. The hole points along x. */
  private place(p: Vector3, outline: Outline): Vector3 {
    const { ringRadius, tubeRadius, outerRadius } = this.shape;
    const radius = Math.hypot(p.y, p.z);
    if (radius < 1e-6) return p;
    const bump = outerRadius * (outline.at(Math.atan2(p.z, p.y)) - 1);
    const outside = Math.min(1.3, Math.max(-1.3, (radius - ringRadius) / tubeRadius));
    const stretch = (radius + bump * (RING_SHARE + (1 - RING_SHARE) * outside)) / radius;
    return p.set(p.x * (1 + ((1 - RING_SHARE) * bump) / tubeRadius), p.y * stretch, p.z * stretch);
  }

  private moveCorners(part: Mesh, round: Float32Array, outline: Outline): void {
    const position = part.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      this.place(this.point.fromArray(round, i * 3), outline).toArray(position.array, i * 3);
    }
    position.needsUpdate = true;
    part.geometry.computeBoundingSphere();
  }

  private moveCopies(part: InstancedMesh, round: Float32Array, outline: Outline): void {
    for (let i = 0; i < part.count; i++) {
      this.matrix.fromArray(round, i * 16);
      this.place(this.point.setFromMatrixPosition(this.matrix), outline);
      part.setMatrixAt(i, this.matrix.setPosition(this.point));
    }
    part.instanceMatrix.needsUpdate = true;
  }

  private static isInstanced(part: Mesh): part is InstancedMesh {
    return "isInstancedMesh" in part;
  }
}
