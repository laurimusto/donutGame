import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from "three";
import { GroundSample, type Ground } from "../physics/Ground";

const FLAT = new Vector3(0, 0, 1);

/** Soft dark spot right under the donut. Without it the donut seems to float. */
export class ContactShadow {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly sample = new GroundSample();
  private readonly turn = new Quaternion();

  constructor(private readonly ground: Ground) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const pen = canvas.getContext("2d")!;
    const spot = pen.createRadialGradient(32, 32, 1, 32, 32, 32);
    spot.addColorStop(0, "rgba(10,8,14,0.95)");
    spot.addColorStop(0.35, "rgba(10,8,14,0.5)");
    spot.addColorStop(1, "rgba(10,8,14,0)");
    pen.fillStyle = spot;
    pen.fillRect(0, 0, 64, 64);
    const material = new MeshBasicMaterial({
      map: new CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material);
    this.mesh.renderOrder = 2;
  }

  /** `upright` 1 = rolling on the edge, 0 = lying flat. `size` 1 = a normal donut. */
  update(donut: Vector3, lowest: number, upright: number, size = 1): void {
    this.ground.sample(donut.x, donut.z, this.sample, donut.y - lowest);
    const gap = Math.max(0, donut.y - lowest - this.sample.height);
    this.mesh.visible = gap < 1.2;
    this.mesh.material.opacity = Math.max(0, 1 - gap / 1.2) * 0.85;
    this.turn.setFromUnitVectors(FLAT, this.sample.normal);
    this.mesh.quaternion.copy(this.turn);
    this.mesh.position.set(donut.x, this.sample.height + 0.045, donut.z);
    const spread = (1 + gap * 0.8) * size;
    this.mesh.scale.set((0.46 + (1 - upright) * 0.95) * spread, (0.82 + (1 - upright) * 0.6) * spread, 1);
  }
}
