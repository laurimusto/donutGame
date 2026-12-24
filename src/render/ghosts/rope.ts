import { Color, MathUtils, Vector3, type Curve } from "three";
import type { MeshWriter } from "../MeshWriter";

const TAU = Math.PI * 2;

/** A roll of dough along a line, as thick or thin as you want. */
export interface RopeShape {
  curve: Curve<Vector3>;
  /** Half of the thickness, metres. `t` goes from 0 to 1 along the rope. */
  radiusAt(t: number): number;
  colourAt(t: number, around: number, out: Color): Color;
  segments: number;
  sides: number;
}

/** Writes a rope with round ends. */
export function writeRope(writer: MeshWriter, { curve, radiusAt, colourAt, segments, sides }: RopeShape): void {
  const { normals, binormals } = curve.computeFrenetFrames(segments, false);
  const length = curve.getLength();
  const [centre, out, spot, tint] = [new Vector3(), new Vector3(), new Vector3(), new Color()];
  const rows: number[][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, centre);
    const toEnd = Math.min(t, 1 - t) * length;
    const full = radiusAt(t);
    const radius = full * Math.sqrt(1 - (1 - MathUtils.clamp(toEnd / full, 0, 1)) ** 2);
    const row: number[] = [];
    for (let k = 0; k <= sides; k++) {
      const around = (k / sides) * TAU;
      out.copy(normals[i]!).multiplyScalar(Math.cos(around)).addScaledVector(binormals[i]!, Math.sin(around));
      spot.copy(centre).addScaledVector(out, radius);
      row.push(writer.vertex(spot, out, (t * length) / 0.9, k / sides, colourAt(t, around, tint)));
    }
    rows.push(row);
  }
  for (let i = 0; i < segments; i++) {
    for (let k = 0; k < sides; k++) {
      const [a, b, c, d] = [rows[i]![k]!, rows[i + 1]![k]!, rows[i]![k + 1]!, rows[i + 1]![k + 1]!];
      writer.triangle(a, c, b);
      writer.triangle(b, c, d);
    }
  }
}
