import { Color, CylinderGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from "three";
import type { Level } from "../level/Level";
import { StreetSection } from "../level/StreetSection";
import { MeshWriter } from "./MeshWriter";

const YELLOW = new Color("#ffcf33");
const POLE = new Color("#f7f2e8");

/** A ribbon on the road that shows the best run so far. */
export class BestMarker {
  readonly group = new Group();

  constructor(private readonly level: Level) {
    const writer = new MeshWriter();
    const half = StreetSection.ROAD - 0.05;
    const p = (x: number, y: number, z: number) => new Vector3(x, y, z);
    for (let i = 0; i < 20; i++) {
      const x0 = -half + (i / 20) * half * 2;
      const x1 = x0 + half / 10;
      const colour = i % 2 ? POLE : YELLOW;
      writer.quad([p(x0, 0.012, 0.17), p(x1, 0.012, 0.17), p(x1, 0.012, -0.17), p(x0, 0.012, -0.17)], colour);
    }
    const pole = new CylinderGeometry(0.025, 0.03, 1.7, 8);
    for (const side of [-1, 1]) {
      const x = side * (half + 0.45);
      writer.add(pole, new Matrix4().setPosition(x, 0.95, 0), POLE);
      const tip = p(x - side * 0.75, 1.52, 0);
      const [top, low] = [p(x, 1.76, 0), p(x, 1.28, 0)];
      const [a, b] = side > 0 ? [top, low] : [low, top];
      writer.quad([tip, b, a, a], YELLOW);
      writer.quad([tip.clone(), a.clone(), b.clone(), b.clone()], YELLOW);
    }
    const mesh = new Mesh(writer.build(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.group.visible = false;
  }

  showAt(distance: number): void {
    this.group.visible = distance > 12 && distance < this.level.plan.length - 3;
    this.group.position.copy(this.level.placeAt(0, distance));
    this.group.rotation.x = -Math.atan(-this.level.hills.slopeAt(distance));
  }
}
