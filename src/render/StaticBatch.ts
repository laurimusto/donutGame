import { Group, Mesh, type Material, type Vector3 } from "three";
import { MeshWriter } from "./MeshWriter";

const BLOCK_LENGTH = 100; // m

interface Batch {
  writer: MeshWriter;
  material: Material;
  castShadow: boolean;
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
