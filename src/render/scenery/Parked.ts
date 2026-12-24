import { Color, Matrix4, SphereGeometry, Vector3 } from "three";
import { END_WALL } from "../../level/Level";
import { ObstacleBuilder } from "./ObstacleBuilder";
import { SceneryPart, type Site } from "./SceneryPart";

/** The solid things on the road. */
export class Parked extends SceneryPart {
  build(site: Site): void {
    const { level, batch, materials, theme, random } = site;
    const builder = new ObstacleBuilder(batch, materials, theme.lampsLit, random);
    level.obstacles.forEach((obstacle, i) => builder.place(obstacle, level.hills.slopeAt(obstacle.plan.at), i));
  }
}

/** Soft barrier of flour sacks at the end of both pavements. */
export class FlourSacks extends SceneryPart {
  constructor(private readonly colour = "#e6d8bd") {
    super();
  }

  build(site: Site): void {
    const { level, batch, materials, random } = site;
    const { x, half } = END_WALL;
    const s = level.plan.length - half.z;
    const writer = batch.at(s, materials.trim);
    const sack = new SphereGeometry(0.5, 14, 10);
    const position = sack.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const puff = (v: number, k: number) => Math.sign(v) * Math.abs(v * 2) ** k * 0.5;
      position.setXYZ(i, puff(position.getX(i), 0.55), puff(position.getY(i), 0.75), puff(position.getZ(i), 0.6));
    }
    sack.computeVertexNormals();
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const count = 3 - (row === 2 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const px = side * x + (i - (count - 1) / 2) * 1.08;
          const place = new Matrix4().makeRotationY((random() - 0.5) * 0.3).scale(new Vector3(1.12, 0.66, 1.15));
          writer.add(sack, place.setPosition(px, this.height(site, s) + 0.42 + row * 0.58, -s), new Color(this.colour));
        }
      }
    }
  }
}
