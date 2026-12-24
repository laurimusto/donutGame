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
  PointLight,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { AdaptiveResolution } from "./AdaptiveResolution";
import { SkyDome } from "./SkyDome";
import type { TextureLibrary } from "./TextureLibrary";
import type { LightMood } from "./themes/Theme";

export const VIEW_DISTANCE = 470; // m
const SHADOW_RANGE = 17; // m around the donut

/** Renderer, sun, sky and air. Everything else is placed on this stage. */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(60, 1, 0.1, 1400);
  readonly renderer: WebGLRenderer;
  /** False: time goes on, but nothing is drawn. For films and tests. */
  isDrawing = true;

  private readonly sun = new DirectionalLight();
  private readonly fill = new HemisphereLight();
  /** Travels with the donut at night. */
  private readonly lamp = new PointLight("#ffe2b8", 0, 15, 1.5);
  private readonly fog = new Fog(0xffffff, 60, VIEW_DISTANCE);
  private readonly sunDirection = new Vector3(0, 1, 0);
  private sky: SkyDome | null = null;
  private reflections: WebGLRenderTarget | null = null;
  private readonly resolution = new AdaptiveResolution(Math.min(window.devicePixelRatio || 1, 2));

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    this.scene.fog = this.fog;
    this.scene.add(this.fill, this.lamp);
    this.setUpSun();
    this.resize();
  }

  /**
   * Changes sun, sky and air to the mood of a street.
   * @param sight how far you can see in the fog, m. Leave it out for a clear day
   */
  light(mood: LightMood, textures: TextureLibrary, sight?: number): void {
    const picture = textures.picture(mood.sky);
    if (this.sky) this.sky.picture = picture;
    else this.scene.add((this.sky = new SkyDome(picture)).mesh);

    this.sunDirection.set(...mood.sun).normalize();
    this.sun.color.set(mood.sunColour);
    this.sun.intensity = mood.sunPower;
    this.fill.color.set(mood.above);
    this.fill.groundColor.set(mood.below);
    this.fill.intensity = mood.fill;
    this.lamp.intensity = mood.donutLamp;
    this.lamp.visible = mood.donutLamp > 0;
    this.fog.color.set(mood.haze);
    this.fog.near = sight ? sight * 0.12 : mood.hazeFrom;
    this.fog.far = sight ?? VIEW_DISTANCE;
    this.sky!.mesh.visible = !sight;
    this.scene.background = sight ? this.fog.color : null;
    this.renderer.toneMappingExposure = mood.exposure;

    this.reflections?.dispose();
    this.reflections = this.captureLight(mood, textures);
    this.scene.environment = this.reflections.texture;
    this.scene.environmentIntensity = mood.reflections;
  }

  /** Height of the picture in real pixels. */
  get pixels(): number {
    return this.renderer.domElement.height;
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
    this.sun.position.copy(focus).addScaledVector(this.sunDirection, 60);
    this.sun.target.updateMatrixWorld();
    this.lamp.position.set(focus.x * 0.8 + 0.5, focus.y + 2.9, focus.z + 1.7);
  }

  render(dt: number): void {
    if (!this.isDrawing) return;
    this.sky?.centreOn(this.camera.position);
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
  private captureLight({ sky: name, skyGlow, sunColour, sunPower, mirror }: LightMood, textures: TextureLibrary): WebGLRenderTarget {
    const model = new Scene();
    const sky = new SkyDome(textures.picture(name), 40, new Color(...skyGlow));
    const glare = (size: number, power: number) => {
      const ball = new Mesh(new SphereGeometry(size, 24, 16), new MeshBasicMaterial({ color: new Color(sunColour).multiplyScalar((power * sunPower) / 3.4) }));
      ball.position.copy(this.sunDirection).multiplyScalar(34);
      return ball;
    };
    const slab = (colour: string, size: [number, number, number], at: [number, number, number]) => {
      const mesh = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(colour), side: DoubleSide }));
      mesh.position.set(...at);
      return mesh;
    };
    model.add(sky.mesh, glare(1.3, 42), glare(4, 2.2));
    model.add(slab(mirror[0], [80, 0.2, 80], [0, -1.6, 0]));
    model.add(slab(mirror[1], [1, 6, 60], [9, 1.2, 0]), slab(mirror[2], [1, 6, 60], [-9, 1.2, 0]));

    const generator = new PMREMGenerator(this.renderer);
    const light = generator.fromScene(model, 0.015, 0.1, 100);
    generator.dispose();
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      (object.material as MeshBasicMaterial).dispose();
    });
    return light;
  }
}
