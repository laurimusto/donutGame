import { Color, Group, Mesh, Vector3, type MeshStandardMaterial } from "three";
import { NameTag } from "./NameTag";
import type { Pastry } from "./Pastry";

/** Rolls slower than it moves. At full speed you would not see what it is. */
const LAZY = 0.42;

/** One racer that you can look through. */
export class GhostView {
  readonly group = new Group();
  private readonly body: Mesh;
  private readonly tag = new NameTag();
  private readonly top = new Vector3();

  /** @param glow colour of its edge, and of the ring in front of its name */
  constructor(
    private readonly pastry: Pastry,
    private readonly material: MeshStandardMaterial,
    private readonly glow: string,
  ) {
    material.emissive = new Color(glow);
    this.body = new Mesh(pastry.geometry, material);
    this.body.rotation.order = "YXZ";
    this.body.castShadow = true;
    this.group.add(this.body, this.tag.sprite);
    this.hide();
  }

  set name(name: string) {
    this.tag.write(name, this.glow);
  }

  /**
   * @param floor the point of the street under it
   * @param rolled metres since the start
   * @param side on which side of the player it is, -1..1, so that it shows its face
   * @param named how clearly you can read its name, 0..1
   */
  show(floor: Vector3, rolled: number, side: number, opacity: number, named: number, viewer: Vector3): void {
    this.group.visible = opacity > 0.02;
    if (!this.group.visible) return;
    const { pastry, body } = this;
    const angle = (-rolled / pastry.radius) * LAZY;
    const height = pastry.heightAt(angle);
    body.position.copy(floor).y += height;
    body.rotation.set(angle, side * pastry.yaw, 0);
    this.material.opacity = opacity;
    this.top.copy(floor).y += pastry.radius * 2 + 0.16;
    this.tag.hang(this.top, viewer, named * Math.min(1, opacity * 1.3));
  }

  hide(): void {
    this.group.visible = false;
  }
}
