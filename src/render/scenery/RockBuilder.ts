import { BufferAttribute, IcosahedronGeometry, Vector3, type BufferGeometry } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { seededRandom } from "../../seededRandom";

const KINDS = 5;

/** Rocks with flat sides and round edges. Every kind is made once. */
export class RockBuilder {
  private static readonly made = new Map<string, BufferGeometry>();

  /**
   * A rock of about one metre in every direction, standing on y = 0.
   * @param tile metres of rock for one picture, seen at the size it is used
   * @param isNear false saves triangles, for the ones beside the road
   */
  static rock(kind: number, tile = 1, isNear = true): BufferGeometry {
    const key = `${kind % KINDS}:${tile}:${isNear}`;
    const known = RockBuilder.made.get(key) ?? RockBuilder.chip(kind % KINDS, tile, isNear ? 7 : 3);
    RockBuilder.made.set(key, known);
    return known;
  }

  /** Cuts a ball with a few planes. That is how stone breaks. */
  private static chip(kind: number, tile: number, detail: number): BufferGeometry {
    const random = seededRandom(300 + kind);
    const geometry = mergeVertices(new IcosahedronGeometry(0.5, detail).deleteAttribute("uv").deleteAttribute("normal"));
    const position = geometry.getAttribute("position");
    const cuts = Array.from({ length: 11 }, () => ({
      way: new Vector3(random() - 0.5, random() - 0.35, random() - 0.5).normalize(),
      at: 0.31 + random() * 0.13,
    }));
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      for (const { way, at } of cuts) {
        const over = point.dot(way) - at;
        if (over > 0) point.addScaledVector(way, -over * 0.93);
      }
      const rough = 1 + 0.035 * Math.sin(point.x * 19 + kind) * Math.sin(point.z * 23) + 0.03 * Math.sin(point.y * 31 + point.x * 11);
      point.multiplyScalar(rough);
      position.setXYZ(i, point.x, Math.max(-0.36, point.y) + 0.36, point.z);
    }
    geometry.computeVertexNormals();
    return RockBuilder.wrap(geometry, tile);
  }

  /** Lays the picture on from three sides, so it never gets stretched much. */
  private static wrap(geometry: BufferGeometry, tile: number): BufferGeometry {
    const flat = geometry.toNonIndexed();
    const position = flat.getAttribute("position");
    const normal = flat.getAttribute("normal");
    const uv = new Float32Array(position.count * 2);
    const facing = new Vector3();
    const corner = new Vector3();
    for (let i = 0; i < position.count; i += 3) {
      facing.set(0, 0, 0);
      for (let k = 0; k < 3; k++) facing.add(corner.fromBufferAttribute(normal, i + k));
      const [x, y, z] = [Math.abs(facing.x), Math.abs(facing.y), Math.abs(facing.z)];
      for (let k = i; k < i + 3; k++) {
        const [px, py, pz] = [position.getX(k), position.getY(k), position.getZ(k)];
        const [u, v] = y > x && y > z ? [px, pz] : x > z ? [pz, py] : [px, py];
        uv.set([u / tile, v / tile], k * 2);
      }
    }
    flat.setAttribute("uv", new BufferAttribute(uv, 2));
    return flat;
  }
}
