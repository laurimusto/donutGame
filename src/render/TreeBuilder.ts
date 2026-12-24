import { Color, Matrix4, Quaternion, Vector3, CylinderGeometry } from "three";
import type { Materials } from "./Materials";
import type { StaticBatch } from "./StaticBatch";

const BARK = new Color("#6d5a48");
const UP = new Vector3(0, 1, 0);

/** Trees made from leaf cards. The cards are lit like one round crown. */
export class TreeBuilder {
  constructor(
    private readonly batch: StaticBatch,
    private readonly materials: Materials,
    private readonly random: () => number,
  ) {}

  tree(foot: Vector3, height: number, s: number): void {
    const trunkHeight = height * 0.45;
    const trunk = new CylinderGeometry(height * 0.018, height * 0.032, trunkHeight, 8, 1, true).translate(0, trunkHeight / 2, 0);
    const lean = new Matrix4().makeRotationZ((this.random() - 0.5) * 0.08).setPosition(foot);
    const wood = this.batch.at(s, this.materials.trim);
    wood.add(trunk, lean, BARK);

    const crown = foot.clone().setY(foot.y + height * 0.66);
    const radius = height * 0.3;
    for (let i = 0; i < 4; i++) {
      const tip = this.onBall().multiplyScalar(radius * 0.7).add(crown);
      const start = foot.clone().setY(foot.y + trunkHeight * 0.92);
      const branch = tip.clone().sub(start);
      const geometry = new CylinderGeometry(0.02, height * 0.013, branch.length(), 5, 1, true);
      const turn = new Quaternion().setFromUnitVectors(UP, branch.clone().normalize());
      wood.add(geometry, new Matrix4().makeRotationFromQuaternion(turn).setPosition(start.lerp(tip, 0.5)), BARK);
    }
    this.leaves(crown, new Vector3(radius, radius * 1.12, radius), 64, radius * 0.8, s);
  }

  hedge(centre: Vector3, halfLength: number, s: number): void {
    this.leaves(centre, new Vector3(0.42, 0.55, halfLength), Math.round(halfLength * 15), 0.62, s);
  }

  private leaves(centre: Vector3, spread: Vector3, count: number, cardSize: number, s: number): void {
    const writer = this.batch.at(s, this.materials.leaves);
    const right = new Vector3();
    const up = new Vector3();
    const tint = new Color();
    const hue = 0.24 + this.random() * 0.045;
    for (let i = 0; i < count; i++) {
      const out = this.onBall();
      const depth = 0.55 + 0.45 * Math.sqrt(this.random());
      const middle = out.clone().multiply(spread).multiplyScalar(depth).add(centre);
      const face = out.clone().add(this.onBall().multiplyScalar(0.7)).normalize();
      right.crossVectors(UP, face).normalize();
      up.crossVectors(face, right);
      const turn = this.random() * Math.PI * 2;
      const half = (cardSize * (0.75 + this.random() * 0.5)) / 2;
      const light = 0.5 + 0.5 * depth * (0.72 + 0.28 * out.y);
      tint.setHSL(hue + (this.random() - 0.5) * 0.03, 0.18, 0.62 + this.random() * 0.16).multiplyScalar(light * 1.35);

      const corners = [0, 1, 2, 3].map((k) => {
        const angle = turn + (k + 0.5) * (Math.PI / 2);
        const position = middle.clone().addScaledVector(right, Math.cos(angle) * half * 1.42).addScaledVector(up, Math.sin(angle) * half * 1.42);
        const normal = position.clone().sub(centre).divide(spread).normalize().lerp(UP, 0.2).normalize();
        return writer.vertex(position, normal, k === 1 || k === 2 ? 0 : 1, k < 2 ? 1 : 0, tint);
      });
      writer.triangle(corners[0]!, corners[1]!, corners[2]!);
      writer.triangle(corners[0]!, corners[2]!, corners[3]!);
    }
  }

  private onBall(): Vector3 {
    const y = this.random() * 2 - 1;
    const angle = this.random() * Math.PI * 2;
    const flat = Math.sqrt(1 - y * y);
    return new Vector3(Math.cos(angle) * flat, y, Math.sin(angle) * flat);
  }
}
