import {
  BackSide,
  BufferAttribute,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  type ColorRepresentation,
  type Texture,
  type Vector3,
} from "three";

/** Must match tools/textures/Sky.ts: the picture shows this part of the sky. */
const LOWEST = -3;
const HIGHEST = 62;
const SECTOR = 90;

/** A big ball around the camera with the cloud picture on the inside. */
export class SkyDome {
  readonly mesh: Mesh;

  constructor(picture: Texture, radius = 1200, tint: ColorRepresentation = "#ffffff") {
    const geometry = new SphereGeometry(radius, 64, 40);
    const position = geometry.getAttribute("position");
    const uv = new Float32Array(position.count * 2);
    const columns = 65;
    for (let i = 0; i < position.count; i++) {
      const elevation = MathUtils.radToDeg(Math.asin(position.getY(i) / radius));
      const azimuth = ((i % columns) / 64) * 360 - 180;
      uv[i * 2] = azimuth / SECTOR + 0.5;
      uv[i * 2 + 1] = MathUtils.clamp((elevation - LOWEST) / (HIGHEST - LOWEST), 0.004, 0.996);
    }
    geometry.setAttribute("uv", new BufferAttribute(uv, 2));

    const material = new MeshBasicMaterial({ map: picture, side: BackSide, fog: false, depthWrite: false });
    material.color.set(tint);
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
  }

  set picture(picture: Texture) {
    (this.mesh.material as MeshBasicMaterial).map = picture;
  }

  centreOn(point: Vector3): void {
    this.mesh.position.copy(point);
  }
}
