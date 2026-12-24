import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import type { Level } from "../level/Level";
import { SugarPad } from "../level/SugarPad";

const ROWS = 6;
const ARROWS = 3; // on each pad

/** Glowing caramel arrows that run down the street. All pads are one draw call. */
export class PadView {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly picture = PadView.paint();

  constructor(level: Level) {
    const position: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (const { plan } of level.pads) {
      const first = position.length / 3;
      for (let r = 0; r <= ROWS; r++) {
        const s = plan.at + (SugarPad.LENGTH * r) / ROWS;
        for (const side of [-1, 1]) {
          position.push(plan.x + side * SugarPad.HALF_WIDTH, level.placeAt(plan.x, s).y + 0.02, -s);
          uv.push((side + 1) / 2, (r / ROWS) * ARROWS);
        }
        if (r < ROWS) {
          const a = first + r * 2;
          index.push(a, a + 1, a + 3, a, a + 3, a + 2);
        }
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    geometry.setIndex(index);
    const material = new MeshBasicMaterial({
      map: this.picture,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.renderOrder = 1;
  }

  update(dt: number): void {
    this.picture.offset.y = (this.picture.offset.y - dt * 1.6) % 1;
  }

  private static paint(): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const pen = canvas.getContext("2d")!;
    pen.fillStyle = "rgba(122, 52, 8, 0.86)";
    pen.fillRect(3, 0, 122, 128);
    pen.fillStyle = "#ffcf3f";
    pen.fillRect(3, 0, 6, 128);
    pen.fillRect(119, 0, 6, 128);
    // One arrow that points down the street. The picture repeats three times.
    const arrow = (width: number, colour: string) => {
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      pen.lineCap = "round";
      pen.lineJoin = "round";
      pen.beginPath();
      pen.moveTo(28, 92);
      pen.lineTo(64, 44);
      pen.lineTo(100, 92);
      pen.stroke();
    };
    arrow(32, "#ff8a00");
    arrow(18, "#ffe27a");
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.wrapT = RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  }
}
