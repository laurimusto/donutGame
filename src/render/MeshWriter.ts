import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from "three";

const corner = new Vector3();
const edgeA = new Vector3();
const edgeB = new Vector3();
const facing = new Vector3();

type Corners = readonly [Vector3, Vector3, Vector3, Vector3];
type Uv = readonly [number, number];

/**
 * Collects many small shapes into one big mesh.
 * One big mesh is much cheaper to draw on a phone than hundreds of small ones.
 */
export class MeshWriter {
  private positions: number[] = [];
  /** Where every corner was written, for parts that move later. */
  private home: Float32Array | null = null;
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colours: number[] = [];
  private readonly indices: number[] = [];
  private built: BufferGeometry | null = null;

  get isEmpty(): boolean {
    return this.indices.length === 0;
  }

  /** Corners so far. */
  get size(): number {
    return (this.home ?? this.positions).length / 3;
  }

  /** Moves corners of the finished mesh, measured from where they were written. */
  move(from: number, to: number, matrix: Matrix4): void {
    const position = this.built!.getAttribute("position") as BufferAttribute;
    for (let i = from; i < to; i++) {
      corner.fromArray(this.home!, i * 3).applyMatrix4(matrix);
      position.setXYZ(i, corner.x, corner.y, corner.z);
    }
    position.addUpdateRange(from * 3, (to - from) * 3);
    position.needsUpdate = true;
  }

  vertex(position: Vector3, normal: Vector3, u: number, v: number, colour: Color, shade = 1): number {
    this.positions.push(position.x, position.y, position.z);
    this.normals.push(normal.x, normal.y, normal.z);
    this.uvs.push(u, v);
    this.colours.push(colour.r * shade, colour.g * shade, colour.b * shade);
    return this.positions.length / 3 - 1;
  }

  triangle(a: number, b: number, c: number): void {
    this.indices.push(a, b, c);
  }

  /** Four corners, anticlockwise when seen from outside. */
  quad(corners: Corners, colour: Color, uvs?: readonly [Uv, Uv, Uv, Uv], shades: readonly number[] = [1, 1, 1, 1]): void {
    const [a, b, , d] = corners;
    facing.crossVectors(edgeA.subVectors(b, a), edgeB.subVectors(d, a)).normalize();
    const width = edgeA.length();
    const height = edgeB.length();
    const map = uvs ?? ([[0, 0], [width, 0], [width, height], [0, height]] as const);
    const first = this.positions.length / 3;
    corners.forEach((point, i) => this.vertex(point, facing, map[i]![0], map[i]![1], colour, shades[i]!));
    this.indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  /**
   * A box. `size` is the full size, `matrix` puts it in place.
   * Texture coordinates are in metres, divided by `tile`.
   */
  box(size: Vector3, matrix: Matrix4, colour: Color, tile = 1): void {
    const h = corner.copy(size).multiplyScalar(0.5);
    const [x, y, z] = [h.x, h.y, h.z];
    const faces: [number[], number, number][] = [
      [[-x, -y, z, x, -y, z, x, y, z, -x, y, z], size.x, size.y],
      [[x, -y, -z, -x, -y, -z, -x, y, -z, x, y, -z], size.x, size.y],
      [[x, -y, z, x, -y, -z, x, y, -z, x, y, z], size.z, size.y],
      [[-x, -y, -z, -x, -y, z, -x, y, z, -x, y, -z], size.z, size.y],
      [[-x, y, z, x, y, z, x, y, -z, -x, y, -z], size.x, size.z],
      [[-x, -y, -z, x, -y, -z, x, -y, z, -x, -y, z], size.x, size.z],
    ];
    for (const [p, w, t] of faces) {
      const points = [0, 3, 6, 9].map((i) => new Vector3(p[i], p[i + 1], p[i + 2]).applyMatrix4(matrix));
      const [u, v] = [w / tile, t / tile];
      this.quad(points as unknown as Corners, colour, [[0, 0], [u, 0], [u, v], [0, v]]);
    }
  }

  /** Copies any Three.js geometry in. */
  add(geometry: BufferGeometry, matrix: Matrix4, colour: Color): void {
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const uv = geometry.getAttribute("uv");
    const own = geometry.getAttribute("color");
    const first = this.positions.length / 3;
    const tint = new Color();
    for (let i = 0; i < position.count; i++) {
      corner.fromBufferAttribute(position, i).applyMatrix4(matrix);
      facing.fromBufferAttribute(normal, i).transformDirection(matrix);
      tint.copy(colour);
      if (own) tint.multiply(new Color(own.getX(i), own.getY(i), own.getZ(i)));
      this.vertex(corner, facing, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0, tint);
    }
    const { index } = geometry;
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i++) this.indices.push(first + (index ? index.getX(i) : i));
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(this.uvs), 2));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(this.colours), 3));
    const big = this.positions.length / 3 > 65535;
    geometry.setIndex(new BufferAttribute(big ? new Uint32Array(this.indices) : new Uint16Array(this.indices), 1));
    geometry.computeBoundingSphere();
    this.built = geometry;
    // The lists would take five times the memory of the mesh.
    this.home = new Float32Array(this.positions);
    this.positions = [];
    for (const list of [this.normals, this.uvs, this.colours, this.indices]) list.length = 0;
    return geometry;
  }
}
