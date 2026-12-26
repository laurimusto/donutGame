import { Color, MeshStandardMaterial, type Texture, Vector2 } from "three";

const NOISE = /* glsl */ `
  uniform float moltenTime;
  varying vec2 vMolten;
  float moltenDice(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9358.5); }
  float moltenNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(moltenDice(i), moltenDice(i + vec2(1, 0)), f.x), mix(moltenDice(i + vec2(0, 1)), moltenDice(i + vec2(1, 1)), f.x), f.y);
  }`;

/** Molten rock: bright streams that crawl between dark plates of crust. */
export class LavaMaterial extends MeshStandardMaterial {
  private readonly clock = { value: 0 };

  constructor(bumps: Texture) {
    super({ color: new Color("#1c0703"), normalMap: bumps, normalScale: new Vector2(0.8, 0.8), roughness: 0.55 });
  }

  pass(seconds: number): void {
    this.clock.value += seconds;
  }

  override onBeforeCompile(shader: { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string }): void {
    shader.uniforms.moltenTime = this.clock;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vMolten;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMolten = (modelMatrix * vec4(transformed, 1.0)).xz;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${NOISE}`).replace(
      "#include <emissivemap_fragment>",
      /* glsl */ `
      vec2 pull = vec2(moltenNoise(vMolten * 0.7 + moltenTime * 0.21), moltenNoise(vMolten * 0.7 - moltenTime * 0.17 + 7.0));
      float ridge = 1.0 - abs(2.0 * moltenNoise(vMolten * 1.5 + pull * 1.8) - 1.0);
      float heat = smoothstep(0.5, 1.0, ridge + 0.22 * (moltenNoise(vMolten * 5.0) - 0.5));
      vec3 molten = mix(vec3(0.16, 0.012, 0.0), vec3(0.95, 0.1, 0.004), heat);
      totalEmissiveRadiance = mix(molten, vec3(1.5, 0.55, 0.03), smoothstep(0.8, 1.0, heat));`,
    );
  }

  override customProgramCacheKey(): string {
    return "lava";
  }
}
