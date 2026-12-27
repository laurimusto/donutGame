import { AdditiveBlending, CircleGeometry, Color, Mesh, MeshPhysicalMaterial, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, type Material } from "three";

const NOISE = /* glsl */ `
  float dice(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float cloud(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(dice(i), dice(i + vec3(1,0,0)), f.x), mix(dice(i + vec3(0,1,0)), dice(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(dice(i + vec3(0,0,1)), dice(i + vec3(1,0,1)), f.x), mix(dice(i + vec3(0,1,1)), dice(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;
const VERTEX = /* glsl */ `
  varying vec3 vAt, vFacing, vEye;
  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    vAt = position; vFacing = normalMatrix * normal; vEye = -seen.xyz;
    gl_Position = projectionMatrix * seen;
  }`;
/** Dough made of night sky: drifting clouds of colour, stars that twinkle, and a rim of light. */
const SKY = /* glsl */ `
  uniform float time; varying vec3 vAt, vFacing, vEye; ${NOISE}
  void main() {
    vec3 p = vAt * 5.0 + vec3(time * 0.12, 0.0, time * 0.07);
    float a = cloud(p) * 0.6 + cloud(p * 2.3) * 0.3 + cloud(p * 5.1) * 0.1;
    float b = cloud(p.zxy * 0.9 + 7.0);
    vec3 colour = mix(vec3(0.02, 0.01, 0.09), vec3(0.42, 0.06, 0.55), smoothstep(0.35, 0.75, a));
    colour = mix(colour, vec3(0.05, 0.55, 0.85), smoothstep(0.55, 0.85, b) * a);
    colour += vec3(1.0, 0.35, 0.6) * pow(a, 6.0) * 2.4;
    vec3 cell = floor(vAt * 46.0);
    float star = step(0.975, dice(cell)) * smoothstep(0.42, 0.0, length(fract(vAt * 46.0) - 0.5));
    colour += star * (0.6 + 0.6 * sin(time * 4.0 + dice(cell + 3.0) * 40.0)) * 1.6;
    float rim = pow(1.0 - abs(dot(normalize(vFacing), normalize(vEye))), 2.4);
    colour += rim * (0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + atan(vAt.y, vAt.z) / 6.28318 * 2.0 + time * 0.15))) * 1.5;
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }`;
/** The hole leads somewhere. */
const HOLE = /* glsl */ `
  uniform float time; varying vec3 vAt, vFacing, vEye; ${NOISE}
  void main() {
    float far = length(vAt.xy) / 0.24;
    float turn = atan(vAt.y, vAt.x) + 5.0 * (1.0 - far) + time * 2.2;
    float arms = 0.5 + 0.5 * sin(turn * 3.0 + cloud(vec3(vAt.xy * 12.0, time * 0.4)) * 3.0);
    vec3 tint = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + far * 0.8 - time * 0.12));
    vec3 colour = tint * arms * smoothstep(1.0, 0.35, far) + vec3(1.0, 0.95, 0.85) * smoothstep(0.32, 0.0, far) * 1.4;
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }`;

/**
 * What waits at the end of the endless run: a ring of night sky with a whirl in its
 * hole, and three small planets that circle it.
 */
export class CosmicRing {
  readonly parts: readonly Mesh[];
  private readonly time = { value: 0 };

  /** @param ring radius of the middle of the dough, m @param tube radius of the dough, m */
  constructor(ring: number, tube: number) {
    const body = new Mesh(new TorusGeometry(ring, tube, 36, 90).rotateY(Math.PI / 2), this.shader(SKY));
    const hole = new Mesh(new CircleGeometry(ring - tube * 0.86, 48), this.shader(HOLE, true));
    hole.rotation.y = Math.PI / 2;
    this.parts = [body, hole, ...this.planets(ring, tube)];
    body.onBeforeRender = () => (this.time.value = performance.now() / 1000);
  }

  private shader(fragmentShader: string, isLight = false): Material {
    return new ShaderMaterial({ uniforms: { time: this.time }, vertexShader: VERTEX, fragmentShader, ...(isLight ? { transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2 } : {}) });
  }

  /** They circle around the dough, not around the hole. */
  private planets(ring: number, tube: number): Mesh[] {
    return (["#ffb347", "#7fe9ff", "#ff7ac8"] as const).map((hex, i) => {
      const colour = new Color(hex);
      const planet = new Mesh(new SphereGeometry(0.045 + i * 0.008, 16, 12), new MeshPhysicalMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.7, clearcoat: 1, roughness: 0.3 }));
      if (i === 0) planet.add(new Mesh(new TorusGeometry(0.075, 0.008, 6, 28).rotateX(1.2), planet.material));
      const middle = new Vector3();
      planet.onBeforeRender = () => {
        const turn = this.time.value * (1.7 + i * 0.4) + i * 2;
        const angle = (i / 3) * Math.PI * 2 + this.time.value * 0.5;
        const far = tube + 0.12;
        middle.set(0, Math.cos(angle), Math.sin(angle));
        planet.position.copy(middle).multiplyScalar(ring + Math.cos(turn) * far).setX(Math.sin(turn) * far);
      };
      return planet;
    });
  }
}
