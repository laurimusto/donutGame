import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import type { Level } from "../level/Level";

const ROW = 0.8; // m
const ARROW_LENGTH = 1.7; // m
const ARROW_WIDTH = 2.1; // m

export interface CaramelStrip {
  from: number;
  length: number;
  x: number;
  halfWidth: number;
}

/** Glowing caramel arrows that run down the street. All strips are one draw call. */
export class CaramelView {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly picture = CaramelView.paint();
  private rush = 0;

  constructor(level: Level, strips: readonly CaramelStrip[]) {
    const material = new MeshBasicMaterial({
      map: this.picture,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.mesh = new Mesh(CaramelView.pour(level, strips), material);
    this.mesh.renderOrder = 1;
  }

  /** Other strips, for example a longer runway. */
  repour(level: Level, strips: readonly CaramelStrip[]): void {
    this.mesh.geometry.dispose();
    this.mesh.geometry = CaramelView.pour(level, strips);
  }

  /** @param isTouched the donut is on it right now: it flashes */
  update(dt: number, isTouched = false): void {
    this.rush = isTouched ? 1 : Math.max(0, this.rush - dt * 3);
    this.picture.offset.y = (this.picture.offset.y - dt * (1.6 + this.rush * 4)) % 1;
    this.mesh.material.color.setScalar(1 + this.rush * 0.9);
  }

  private static pour(level: Level, strips: readonly CaramelStrip[]): BufferGeometry {
    const position: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (const { from, length, x, halfWidth } of strips) {
      const first = position.length / 3;
      const rows = Math.max(1, Math.ceil(length / ROW));
      const across = Math.max(1, Math.round((halfWidth * 2) / ARROW_WIDTH));
      for (let r = 0; r <= rows; r++) {
        const s = from + (length * r) / rows;
        for (const side of [-1, 1]) {
          position.push(x + side * halfWidth, level.placeAt(x, s).y + 0.02, -s);
          uv.push(((side + 1) / 2) * across, (s - from) / ARROW_LENGTH);
        }
        if (r === rows) continue;
        const a = first + r * 2;
        index.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    geometry.setIndex(index);
    return geometry;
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
    // One arrow that points down the street. The picture repeats.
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
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  }
}
