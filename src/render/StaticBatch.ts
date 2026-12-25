import { Group, Mesh, type Material, type Matrix4, type Vector3 } from "three";
import { MeshWriter } from "./MeshWriter";

const BLOCK_LENGTH = 100; // m

interface Batch {
  writer: MeshWriter;
  material: Material;
  castShadow: boolean;
}

/** A part of the big meshes that can still be bent later, such as a car that gets flattened. */
export class Slice {
  constructor(private readonly parts: readonly { writer: MeshWriter; from: number; to: number }[]) {}

  /** Moves all its corners, measured from where they were built. */
  shape(matrix: Matrix4): void {
    for (const { writer, from, to } of this.parts) writer.move(from, to, matrix);
  }
}

/**
 * Sorts everything that never moves by material and by street block.
 * The phone then skips whole blocks that are behind the camera.
 */
export class StaticBatch {
  private readonly batches = new Map<string, Batch>();

  /** Writer for `material` in the block around `s` metres from the start. */
  at(s: number, material: Material, castShadow = true): MeshWriter {
    const key = `${material.uuid}:${Math.floor(s / BLOCK_LENGTH)}:${castShadow}`;
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { writer: new MeshWriter(), material, castShadow };
      this.batches.set(key, batch);
    }
    return batch.writer;
  }

  /** Remembers everything that `draw` puts into the batch as one piece. */
  slice(draw: () => void): Slice {
    const before = new Map([...this.batches.values()].map(({ writer }) => [writer, writer.size]));
    draw();
    const parts = [...this.batches.values()].map(({ writer }) => ({ writer, from: before.get(writer) ?? 0, to: writer.size }));
    return new Slice(parts.filter(({ from, to }) => to > from));
  }

  build(): StaticStreet {
    const group = new Group();
    for (const { writer, material, castShadow } of this.batches.values()) {
      if (writer.isEmpty) continue;
      const mesh = new Mesh(writer.build(), material);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    this.batches.clear();
    return new StaticStreet(group);
  }
}

/** The finished street blocks. */
export class StaticStreet {
  constructor(readonly group: Group) {}

  /** Hides blocks that are lost in the haze anyway. */
  showNear(viewer: Vector3, distance: number): void {
    for (const block of this.group.children as Mesh[]) {
      const sphere = block.geometry.boundingSphere!;
      block.visible = sphere.center.distanceTo(viewer) - sphere.radius < distance;
    }
  }
}
