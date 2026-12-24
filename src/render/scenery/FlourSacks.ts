import { Color, Matrix4, SphereGeometry, Vector3 } from "three";
import { SceneryPart, type Site } from "./SceneryPart";

const ROWS = 3;
const SACK = new Vector3(1.16, 0.68, 1.2); // m

/** Two walls of flour sacks that lead from the pavements to the door of the cup. */
export class FlourSacks extends SceneryPart {
  constructor(private readonly colour = "#e6d8bd") {
    super();
  }

  build({ level, batch, materials, random }: Site): void {
    const { funnel, plan } = level;
    const writer = batch.at(plan.length - 5, materials.trim);
    const sack = this.sack();
    const colour = new Color();
    for (const side of [-1, 1]) {
      for (let row = 0; row < ROWS; row++) {
        // Every second row starts half a sack later, like bricks.
        const count = Math.floor(funnel.length / 1.06) - (row % 2);
        for (let i = 0; i < count; i++) {
          const place = new Matrix4().makeRotationY(funnel.yaw(side) + (random() - 0.5) * 0.24).scale(SACK);
          const spot = funnel.spot(side, (i + 0.5 + (row % 2) * 0.5) / (count + (row % 2)));
          spot.y += 0.3 + row * 0.6;
          writer.add(sack, place.setPosition(spot), colour.set(this.colour).multiplyScalar(0.92 + random() * 0.12));
        }
      }
    }
  }

  /** A ball, blown up into a pillow. */
  private sack(): SphereGeometry {
    const shape = new SphereGeometry(0.5, 12, 8);
    const position = shape.getAttribute("position");
    const puff = (v: number, k: number) => Math.sign(v) * Math.abs(v * 2) ** k * 0.5;
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(i, puff(position.getX(i), 0.55), puff(position.getY(i), 0.75), puff(position.getZ(i), 0.6));
    }
    shape.computeVertexNormals();
    return shape;
  }
}
