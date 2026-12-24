import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import type { Outline } from "../physics/Outline";

const DASHES = 56;
const AIR = 0.045; // m between the dough and the line
const FRONT = 0.16; // m, in front of the middle of the dough
const AXIS = new Vector3(1, 0, 0);

/** White dashes around the donut: the outline the player drew. */
export class WishLine {
  readonly mesh = new InstancedMesh(new BoxGeometry(0.006, 0.011, 0.034), new MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), DASHES);
  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly spot = new Vector3();
  private readonly one = new Vector3(1, 1, 1);

  constructor() {
    this.mesh.frustumCulled = false;
  }

  draw(outline: Outline, radius: number): void {
    const at = (angle: number) => radius * outline.at(angle) + AIR;
    for (let i = 0; i < DASHES; i++) {
      const angle = (i / DASHES) * Math.PI * 2;
      // A dash lies along the outline, not just around the middle.
      const lean = Math.atan2(at(angle + 0.02) - at(angle - 0.02), 0.04 * at(angle));
      this.turn.setFromAxisAngle(AXIS, angle - lean);
      this.spot.set(FRONT, Math.cos(angle) * at(angle), Math.sin(angle) * at(angle));
      this.mesh.setMatrixAt(i, this.matrix.compose(this.spot, this.turn, this.one));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
