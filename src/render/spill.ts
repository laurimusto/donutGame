import { BufferAttribute, BufferGeometry } from "three";
import type { Level } from "../level/Level";
import type { Spill } from "../level/Spill";

const ACROSS = 14;
const STEP = 0.2; // m

/** Something thick and glossy on the road, with a round rim. Same outline as the physics uses. */
export const pourSpill = (level: Level, spill: Spill): BufferGeometry => {
  const { from, to, x } = spill.plan;
  const rows = Math.round((to - from) / STEP);
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rows; r++) {
    const s = from + ((to - from) * r) / rows;
    const left = spill.halfWidthAt(s, -1);
    const right = spill.halfWidthAt(s, 1);
    for (let c = 0; c <= ACROSS; c++) {
      const q = -Math.cos((c / ACROSS) * Math.PI); // more points near the rim
      const px = x + (q < 0 ? q * left : q * right);
      const toRim = (1 - Math.abs(q)) * Math.min(left, right);
      const round = Math.sqrt(1 - (1 - Math.min(1, toRim / 0.045)) ** 2);
      const swell = 0.012 * Math.exp(-(((toRim - 0.06) / 0.05) ** 2));
      position.push(px, level.hills.heightAt(s) - 0.006 + round * 0.034 + swell, -s);
      uv.push(px / 1.6, s / 1.6);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < ACROSS; c++) {
      const a = r * (ACROSS + 1) + c;
      const b = a + ACROSS + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
};
