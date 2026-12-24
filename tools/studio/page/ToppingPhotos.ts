import { ACESFilmicToneMapping, Box3, DirectionalLight, Group, HemisphereLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import type { ToppingShape } from "../../../src/looks/Cosmetic";
import { ToppingView } from "../../../src/render/ToppingView";

const SIZE = 160; // px

/** Small pictures of the toppings, with nothing behind them. */
export class ToppingPhotos {
  private readonly renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(24, 1, 0.01, 10);
  private readonly toppings = new ToppingView();

  constructor() {
    this.renderer.setSize(SIZE, SIZE);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    const sun = new DirectionalLight("#fff3e0", 4.2);
    sun.position.set(-2, 3, 2.5);
    this.scene.add(sun, new HemisphereLight("#ffffff", "#e9b7a0", 2.6));
  }

  /** @returns a PNG as a data address */
  take(shape: Exclude<ToppingShape, "none">): string {
    const model = shape === "crown" ? this.crown() : this.toppings.piece(shape, shape === "marshmallow" ? 1 : 0);
    model.rotation.y = 0.5;
    this.scene.add(model);
    const box = new Box3().setFromObject(model);
    const middle = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3()).length();
    this.camera.position.copy(middle).add(new Vector3(0, 0.62, 1).normalize().multiplyScalar((size / 2 / Math.sin((12 * Math.PI) / 180)) * 0.98));
    this.camera.lookAt(middle);
    this.renderer.render(this.scene, this.camera);
    this.scene.remove(model);
    return this.renderer.domElement.toDataURL("image/png");
  }

  /** One piece of a crown is only a spike, so this puts a whole one together. */
  private crown(): Group {
    const crown = new Group();
    for (let i = 0; i < 8; i++) {
      const spike = this.toppings.piece("crown", i);
      const angle = (i / 8) * Math.PI * 2;
      spike.position.set(Math.sin(angle) * 0.125, 0, Math.cos(angle) * 0.125);
      spike.rotation.y = angle;
      crown.add(spike);
    }
    return crown;
  }
}
