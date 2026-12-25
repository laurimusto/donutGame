import { BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial, Vector3 } from "three";
import { MeshWriter } from "../MeshWriter";
import { VIEW_DISTANCE } from "../Stage";
import { RockBuilder } from "./RockBuilder";
import { FRONT, SceneryPart, type Site } from "./SceneryPart";

const [NEAR, FAR] = [FRONT + 1.65, 120]; // m from the middle of the road
const BELOW = 0.8; // m under the road
const STEP = 5; // m

const VERTEX = `
  varying vec2 spot;
  varying float away;
  void main() {
    spot = position.xz;
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    away = -seen.z;
    gl_Position = projectionMatrix * seen;
  }`;

/** Dark crusts that drift on glowing chocolate. */
const FRAGMENT = `
  uniform float time, hazeFrom, hazeTo;
  uniform vec3 haze;
  varying vec2 spot;
  varying float away;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float layers(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }
  void main() {
    vec2 p = spot * 0.24 + vec2(0.0, time * 0.05);
    float bend = layers(p * 0.7 + time * 0.015);
    float crust = layers(p + bend * 1.6);
    float glow = smoothstep(0.56, 0.34, crust);
    vec3 hot = mix(vec3(0.62, 0.035, 0.0), vec3(1.0, 0.36, 0.03), smoothstep(0.35, 1.0, glow));
    vec3 light = mix(vec3(0.035, 0.018, 0.018), hot, glow);
    light = mix(light, haze, smoothstep(hazeFrom, hazeTo, away) * 0.85);
    gl_FragColor = vec4(light, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Lava on both sides, along the whole street. */
export class LavaRivers extends SceneryPart {
  build(site: Site): void {
    const { level, theme } = site;
    const position: number[] = [];
    const index: number[] = [];
    for (const side of [-1, 1]) {
      const first = position.length / 3;
      const rows = Math.ceil((level.plan.length + 130) / STEP);
      for (let r = 0; r <= rows; r++) {
        const s = -60 + r * STEP;
        const y = this.height(site, Math.min(s, level.plan.length + 25)) - BELOW;
        for (const x of [NEAR, 30, FAR]) position.push(side * x, y, -s);
        if (r === rows) continue;
        for (let c = 0; c < 2; c++) {
          const a = first + r * 3 + c;
          index.push(...(side > 0 ? [a, a + 1, a + 4, a, a + 4, a + 3] : [a, a + 4, a + 1, a, a + 3, a + 4]));
        }
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geometry.setIndex(index);
    const uniforms = {
      time: { value: 0 },
      haze: { value: new Color(theme.light.haze) },
      hazeFrom: { value: theme.light.hazeFrom },
      hazeTo: { value: VIEW_DISTANCE },
    };
    const lava = new Mesh(geometry, new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
    lava.frustumCulled = false;
    site.add(lava, (dt) => {
      uniforms.time.value += dt;
    });
  }
}

/** Broken rock on the banks and in the lava. */
export class LavaRocks extends SceneryPart {
  build(site: Site): void {
    const { level, batch, materials, random } = site;
    const stone = materials.surface("basalt");
    for (const side of [-1, 1]) {
      for (let s = -28; s < level.plan.length + 20; s += 2.6 + random() * 4.6) {
        const isIsland = random() > 0.7;
        const far = isIsland ? 5 + random() * 30 : random() * 1.2;
        const size = isIsland ? 1.8 + random() * 4.4 : 0.6 + random() * 1.1;
        const y = this.height(site, s) + (isIsland ? -BELOW - size * 0.25 : -0.05);
        const place = new Matrix4()
          .makeRotationY(random() * 6)
          .scale(new Vector3(size, size * (0.8 + random() * 1.1), size))
          .setPosition(side * (FRONT + 0.6 + far), y, -s);
        batch.at(s, stone).add(RockBuilder.rock(Math.floor(random() * 9), 1.1, false), place, new Color(1, 1, 1).multiplyScalar(0.75 + random() * 0.5));
      }
    }
  }
}

/** A lava cake as big as a mountain, with a glowing top. */
export class Volcano extends SceneryPart {
  /** @param at share of the street, 0..1 */
  constructor(
    private readonly at: number,
    private readonly x: number,
  ) {
    super();
  }

  build(site: Site): void {
    const s = site.level.plan.length * this.at;
    const foot = new Vector3(this.x, this.height(site, s) - 16, -s);
    const cake = new MeshWriter();
    const [brown, dark] = [new Color("#4a2a22"), new Color("#33201d")];
    const put = (geometry: BufferGeometry, y: number, colour: Color) => cake.add(geometry, new Matrix4().setPosition(foot.x, foot.y + y, foot.z), colour);
    put(new CylinderGeometry(15, 58, 64, 40, 6), 32, dark);
    put(new CylinderGeometry(17.5, 15, 5, 40), 66, brown);
    const glow = new MeshWriter();
    const hot = new Color(3.4, 1.05, 0.14);
    const flow = (geometry: BufferGeometry, y: number, x: number, z: number, lean: number) =>
      glow.add(geometry, new Matrix4().makeRotationZ(lean).setPosition(foot.x + x, foot.y + y, foot.z + z), hot);
    flow(new CylinderGeometry(14, 14, 1.4, 40), 68.4, 0, 0, 0);
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2 + 0.3;
      const long = 14 + ((i * 7) % 5) * 8;
      const stream = new ConeGeometry(2.2, long, 8).rotateX(Math.PI).scale(1, 1, 0.5);
      // Lies on the side of the mountain, which leans 34 degrees.
      const down = new Matrix4().makeTranslation(0, -long / 2, 0);
      const lean = new Matrix4().makeRotationX(-0.6);
      const turn = new Matrix4().makeRotationY(angle).setPosition(foot.x + Math.sin(angle) * 17.2, foot.y + 66, foot.z + Math.cos(angle) * 17.2);
      glow.add(stream, turn.multiply(lean).multiply(down), hot);
    }
    const mountain = new Mesh(cake.build(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    site.add(mountain);
    site.add(new Mesh(glow.build(), new MeshBasicMaterial({ vertexColors: true })));
  }
}
