import { BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, LatheGeometry, Matrix4, SphereGeometry, TorusGeometry, Vector2 } from "three";
import { MeshWriter } from "../MeshWriter";

const still = new Matrix4();
const lift = (y: number) => new Matrix4().makeTranslation(0, y, 0);
const PLAIN = new Color("#ffffff");

/**
 * A flat spiral of two colours on a stick, `radius` across. It stands on y = 0 and faces z.
 * @param isNear false saves triangles, for the ones far from the road
 */
export function lollipop(radius: number, stick: number, colours: readonly [string, string], isNear = true): BufferGeometry {
  const [rings, around] = isNear ? [16, 64] : [9, 36];
  const paints = colours.map((hex) => new Color(hex));
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  for (const face of [1, -1]) {
    const first = position.length / 3;
    for (let r = 0; r <= rings; r++) {
      const t = r / rings;
      const thick = 0.17 * radius * Math.sqrt(Math.max(0, 1 - t ** 5));
      for (let a = 0; a <= around; a++) {
        const angle = (a / around) * Math.PI * 2;
        position.push(Math.cos(angle) * radius * t * face, Math.sin(angle) * radius * t, thick * face);
        const turn = (angle / (Math.PI * 2)) * 3 + t * 2.6;
        paints[turn % 1 < 0.5 ? 0 : 1]!.toArray(colour, colour.length);
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let a = 0; a < around; a++) {
        const p = first + r * (around + 1) + a;
        const q = p + around + 1;
        index.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
  }
  const disc = new BufferGeometry();
  disc.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  disc.setAttribute("color", new BufferAttribute(new Float32Array(colour), 3));
  disc.setIndex(index);
  disc.computeVertexNormals();
  const writer = new MeshWriter();
  writer.add(disc, lift(stick + radius * 0.92), PLAIN);
  writer.add(new CylinderGeometry(radius * 0.055, radius * 0.06, stick + radius * 0.3, 10), lift((stick + radius * 0.3) / 2), new Color("#fffaf2"));
  return writer.build();
}

/** A cupcake with a paper cup, cream and a cherry. `size` is half its width and half its height. */
export function cupcake(size: number, cream: string, paper: readonly [string, string]): BufferGeometry {
  const writer = new MeshWriter();
  const folds = 26;
  const [low, high, top] = [0.66, 0.9, 0.95];
  const at = (i: number, radius: number, y: number) => {
    const angle = (i / folds) * Math.PI * 2;
    const out = radius * (i % 2 ? 1 : 0.94);
    return [Math.cos(angle) * out * size, y * size, Math.sin(angle) * out * size];
  };
  const position: number[] = [];
  const colour: number[] = [];
  const paints = paper.map((hex) => new Color(hex));
  for (let i = 0; i < folds; i++) {
    const p = [at(i + 1, low, 0), at(i, low, 0), at(i, high, top), at(i + 1, high, top)];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      position.push(...p[k]!);
      paints[i % 2]!.toArray(colour, colour.length);
    }
  }
  const cup = new BufferGeometry();
  cup.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  cup.setAttribute("color", new BufferAttribute(new Float32Array(colour), 3));
  cup.computeVertexNormals();
  writer.add(cup, still, PLAIN);

  const cake = new Color("#c98a4b");
  writer.add(new TorusGeometry(0.74 * size, 0.2 * size, 12, 40).rotateX(Math.PI / 2), lift(0.98 * size), cake);
  const icing = new Color(cream);
  for (const [radius, thick, y] of [[0.62, 0.23, 1.14], [0.44, 0.21, 1.36], [0.25, 0.19, 1.56]] as const) {
    writer.add(new TorusGeometry(radius * size, thick * size, 12, 40).rotateX(Math.PI / 2 + 0.05), lift(y * size), icing);
  }
  writer.add(new ConeGeometry(0.24 * size, 0.3 * size, 20), lift(1.72 * size), icing);
  writer.add(new SphereGeometry(0.13 * size, 16, 12), lift(1.86 * size), new Color("#d3142f"));
  return writer.build();
}

/** A soft dome of sugar jelly, one metre high. A small one needs fewer corners. */
export function gumdrop(isSmall = false): BufferGeometry {
  const outline = isSmall
    ? ([[0.54, 0], [0.54, 0.24], [0.41, 0.68], [0.18, 0.96], [0, 1]] as const)
    : ([[0.5, 0], [0.56, 0.05], [0.55, 0.2], [0.47, 0.52], [0.34, 0.82], [0.18, 0.97], [0, 1]] as const);
  return new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), isSmall ? 12 : 24);
}
