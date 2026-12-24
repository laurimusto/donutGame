import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import type { TorusShape } from "../physics/TorusShape";
import { seededRandom } from "../seededRandom";

const TAU = Math.PI * 2;

/** One rounded drip of icing: where it is, how wide and how long. */
interface Drip {
  at: number;
  width: number;
  length: number;
}

interface SurfacePoint {
  position: Vector3;
  normal: Vector3;
}

/**
 * Builds the donut surface. The hole points along x, the iced side is +x.
 *
 * `u` goes around the ring. `v` goes around the tube:
 * 0 = outer edge, π/2 = iced side, π = inside the hole, -π/2 = plain side.
 */
export class DonutGeometry {
  private readonly outerDrips = DonutGeometry.makeDrips(5, 15, 0.1, 0.5);
  private readonly innerDrips = DonutGeometry.makeDrips(9, 9, 0.05, 0.26);

  constructor(private readonly shape: TorusShape) {}

  /** A point `lift` metres above the dough. */
  surface(u: number, v: number, lift: number, out: SurfacePoint): SurfacePoint {
    const { ringRadius, tubeRadius } = this.shape;
    const lumps =
      0.011 * Math.sin(3 * u + 1 + Math.sin(v)) + 0.008 * Math.sin(7 * u - 2 * v) + 0.006 * Math.sin(5 * u + 3 * v + 2);
    const outside = Math.cos(v);
    const sideways = Math.sin(v);
    const radius = tubeRadius * (1 + lumps * (1 - 0.6 * Math.max(0, outside))) + lift;
    const flat = sideways < 0 ? 0.92 : 0.97;
    out.normal.set(sideways, outside * Math.cos(u), outside * Math.sin(u));
    out.position.set(
      sideways * radius * flat,
      (ringRadius + outside * radius) * Math.cos(u),
      (ringRadius + outside * radius) * Math.sin(u),
    );
    return out;
  }

  /** Where the icing ends on the outside. Drips reach past the rolling edge. */
  icingStart(u: number): number {
    return 0.1 - DonutGeometry.dripAt(this.outerDrips, u);
  }

  /** Where the icing ends inside the hole. */
  icingEnd(u: number): number {
    return Math.PI * 0.93 + DonutGeometry.dripAt(this.innerDrips, u);
  }

  dough(): BufferGeometry {
    const point = { position: new Vector3(), normal: new Vector3() };
    return this.sheet(160, 56, (u, q, write) => {
      const v = q * TAU;
      this.surface(u, v, 0, point);
      const signed = v > Math.PI ? v - TAU : v;
      const toEdge = Math.min(Math.abs(signed - this.icingStart(u)), Math.abs(v - this.icingEnd(u)));
      const crease = 1 - 0.42 * Math.exp(-((toEdge / 0.13) ** 2));
      const inHole = 1 - 0.3 * Math.max(0, -Math.cos(v)) ** 2;
      write(point.position, u / TAU, q, crease * inHole);
    });
  }

  icing(): BufferGeometry {
    const point = { position: new Vector3(), normal: new Vector3() };
    const { tubeRadius } = this.shape;
    return this.sheet(256, 44, (u, q, write) => {
      const from = this.icingStart(u);
      const to = this.icingEnd(u);
      const w = q - (Math.sin(TAU * q) / TAU) * 0.82; // more rows near the rim
      const v = from + (to - from) * w;
      const toRim = Math.min(w, 1 - w) * (to - from) * tubeRadius;
      const round = Math.sqrt(1 - (1 - Math.min(1, toRim / 0.03)) ** 2);
      const swell = 0.007 * Math.exp(-(((toRim - 0.034) / 0.022) ** 2));
      const wave = 0.003 * Math.sin(4 * u + 3 * v) + 0.002 * Math.sin(9 * u - 2 * v);
      this.surface(u, v, -0.006 + round * 0.029 + swell + wave * round, point);
      write(point.position, (u / TAU) * 4, (v * tubeRadius) / 0.6, 0.86 + 0.14 * round);
    });
  }

  /** Jam that swells out of the hole. More levels = more jam. */
  jam(amount: number): BufferGeometry {
    const point = { position: new Vector3(), normal: new Vector3() };
    const drips = DonutGeometry.makeDrips(17, 8, 0.25, 0.5 + amount * 0.5);
    return this.sheet(128, 24, (u, q, write) => {
      const from = this.icingEnd(u) - 0.14;
      const to = Math.PI * 1.12 + DonutGeometry.dripAt(drips, u) * (0.5 + amount);
      const v = from + (to - from) * q;
      const round = Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 4));
      const swell = (0.02 + 0.035 * amount) * (1 + 0.35 * Math.sin(6 * u + 1) * Math.sin(3 * u));
      this.surface(u, v, -0.008 + round * swell, point);
      write(point.position, u, q, 1);
    });
  }

  /** A closed ring of quads, with smooth normals across the seam. */
  private sheet(
    columns: number,
    rows: number,
    shape: (u: number, q: number, write: (p: Vector3, tu: number, tv: number, shade: number) => void) => void,
  ): BufferGeometry {
    const count = (columns + 1) * (rows + 1);
    const position = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2);
    const colour = new Float32Array(count * 3);
    let i = 0;
    const write = (p: Vector3, tu: number, tv: number, shade: number) => {
      p.toArray(position, i * 3);
      uv.set([tu, tv], i * 2);
      colour.fill(shade, i * 3, i * 3 + 3);
      i++;
    };
    for (let c = 0; c <= columns; c++) {
      for (let r = 0; r <= rows; r++) shape((c / columns) * TAU, r / rows, write);
    }

    const index: number[] = [];
    for (let c = 0; c < columns; c++) {
      for (let r = 0; r < rows; r++) {
        const a = c * (rows + 1) + r;
        const b = a + rows + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(position, 3));
    geometry.setAttribute("uv", new BufferAttribute(uv, 2));
    geometry.setAttribute("color", new BufferAttribute(colour, 3));
    geometry.setIndex(index);
    geometry.userData = { columns, rows };
    DonutGeometry.smooth(geometry);
    return geometry;
  }

  /** Fresh normals for a sheet, for example after it was bent. */
  static smooth(geometry: BufferGeometry): void {
    const { columns, rows } = geometry.userData as { columns: number; rows: number };
    geometry.computeVertexNormals();
    DonutGeometry.joinSeam(geometry, columns, rows);
  }

  private static joinSeam(geometry: BufferGeometry, columns: number, rows: number): void {
    const normal = geometry.getAttribute("normal");
    const position = geometry.getAttribute("position");
    const a = new Vector3();
    const b = new Vector3();
    const average = (i: number, j: number) => {
      a.fromBufferAttribute(normal, i).add(b.fromBufferAttribute(normal, j)).normalize();
      normal.setXYZ(i, a.x, a.y, a.z);
      normal.setXYZ(j, a.x, a.y, a.z);
    };
    for (let r = 0; r <= rows; r++) average(r, columns * (rows + 1) + r);
    a.fromBufferAttribute(position, 0);
    b.fromBufferAttribute(position, rows);
    if (a.distanceTo(b) > 1e-4) return; // open sheet, such as the icing
    for (let c = 0; c <= columns; c++) average(c * (rows + 1), c * (rows + 1) + rows);
  }

  private static makeDrips(seed: number, count: number, shortest: number, longest: number): Drip[] {
    const random = seededRandom(seed);
    return Array.from({ length: count }, (_, i) => ({
      at: ((i + 0.15 + random() * 0.7) / count) * TAU,
      width: (0.62 + random() * 0.5) * (TAU / count),
      length: shortest + (longest - shortest) * random() ** 1.6,
    }));
  }

  private static dripAt(drips: readonly Drip[], u: number): number {
    let longest = 0;
    for (const { at, width, length } of drips) {
      const away = Math.abs(((u - at + Math.PI * 3) % TAU) - Math.PI) / width;
      if (away < 1) longest = Math.max(longest, length * (1 - away ** 2.6));
    }
    return longest;
  }
}
