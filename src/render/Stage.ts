import {
  BoxGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Fog,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { AdaptiveResolution } from "./AdaptiveResolution";
import { SkyDome } from "./SkyDome";
import type { TextureLibrary } from "./TextureLibrary";

const SUN_DIRECTION = new Vector3(0.34, 0.76, 0.55).normalize();
const HAZE = new Color("#c9e0ee");
export const VIEW_DISTANCE = 470; // m
const SHADOW_RANGE = 17; // m around the donut

/** Renderer, sun, sky and air. Everything else is placed on this stage. */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(60, 1, 0.1, 1400);
  readonly renderer: WebGLRenderer;

  private readonly sun = new DirectionalLight("#fff0d6", 3.4);
  private readonly sky: SkyDome;
  private readonly resolution = new AdaptiveResolution(Math.min(window.devicePixelRatio || 1, 2));

  constructor(canvas: HTMLCanvasElement, textures: TextureLibrary) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    this.sky = new SkyDome(textures.picture("sky"));
    this.scene.add(this.sky.mesh);
    this.scene.fog = new Fog(HAZE, 60, VIEW_DISTANCE);
    this.scene.environment = this.captureLight(textures);
    this.scene.environmentIntensity = 0.95;
    this.scene.add(new HemisphereLight("#e6eeff", "#bfa98e", 0.95));
    this.setUpSun();
    this.resize();
  }

  /** Prepares all shaders and pictures now, so the first launch does not stutter. */
  async warmUp(textures: TextureLibrary): Promise<void> {
    for (const texture of textures.all) this.renderer.initTexture(texture);
    await this.renderer.compileAsync(this.scene, this.camera);
  }

  /** Call when the window changes size. */
  resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setPixelRatio(this.resolution.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** The shadow only covers a small area, so it travels with the donut. */
  followWithSun(focus: Vector3): void {
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(SUN_DIRECTION, 60);
    this.sun.target.updateMatrixWorld();
  }

  render(dt: number): void {
    this.sky.centreOn(this.camera.position);
    this.renderer.render(this.scene, this.camera);
    if (this.resolution.measure(dt)) this.resize();
  }

  private setUpSun(): void {
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 2.2;
    const { camera } = sun.shadow;
    camera.left = camera.bottom = -SHADOW_RANGE;
    camera.right = camera.top = SHADOW_RANGE;
    camera.near = 10;
    camera.far = 110;
    this.scene.add(sun, sun.target);
  }

  /** Bakes a small street model into the light that glossy things reflect. */
  private captureLight(textures: TextureLibrary) {
    const model = new Scene();
    const sky = new SkyDome(textures.picture("sky"), 40, new Color(1.5, 1.28, 1.08));
    const glare = (size: number, power: number) => {
      const ball = new Mesh(new SphereGeometry(size, 24, 16), new MeshBasicMaterial({ color: new Color("#fff2dd").multiplyScalar(power) }));
      ball.position.copy(SUN_DIRECTION).multiplyScalar(34);
      return ball;
    };
    const slab = (colour: string, size: [number, number, number], at: [number, number, number]) => {
      const mesh = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(colour), side: DoubleSide }));
      mesh.position.set(...at);
      return mesh;
    };
    model.add(sky.mesh, glare(1.3, 42), glare(4, 2.2));
    model.add(slab("#5f5c59", [80, 0.2, 80], [0, -1.6, 0]));
    model.add(slab("#a08a72", [1, 6, 60], [9, 1.2, 0]), slab("#8d9488", [1, 6, 60], [-9, 1.2, 0]));

    const generator = new PMREMGenerator(this.renderer);
    const light = generator.fromScene(model, 0.015, 0.1, 100).texture;
    generator.dispose();
    return light;
  }
}
