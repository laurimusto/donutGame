import { AdditiveBlending, Color, IcosahedronGeometry, Mesh, ShaderMaterial, type ColorRepresentation } from "three";

const VERTEX = `
  varying vec3 facing;
  varying vec3 toEye;
  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    facing = normalize(normalMatrix * normal);
    toEye = normalize(-seen.xyz);
    gl_Position = projectionMatrix * seen;
  }`;

/** Clear in the middle, bright at the rim, with one spot where the sun shines. */
const FRAGMENT = `
  uniform vec3 tint;
  uniform float strength, body;
  varying vec3 facing;
  varying vec3 toEye;
  void main() {
    float rim = pow(1.0 - abs(dot(normalize(facing), normalize(toEye))), 2.2);
    float shine = pow(max(0.0, dot(normalize(facing), normalize(vec3(-0.45, 0.75, 0.5)))), 42.0);
    vec3 light = tint * (body + rim * 1.25) + vec3(shine * 0.9);
    gl_FragColor = vec4(light * strength, 1.0);
    #include <colorspace_fragment>
  }`;

/** A glowing bubble. Power-ups hang in one, and so does a donut with a shield. */
export class Aura extends Mesh<IcosahedronGeometry, ShaderMaterial> {
  /** @param body how much you see of the middle, 0..1 */
  constructor(radius: number, tint: ColorRepresentation = "#ffffff", body = 0.1) {
    const uniforms = { tint: { value: new Color(tint) }, strength: { value: 1 }, body: { value: body } };
    super(
      new IcosahedronGeometry(radius, 5),
      new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: AdditiveBlending }),
    );
    this.renderOrder = 3;
  }

  set tint(tint: ColorRepresentation) {
    (this.material.uniforms.tint!.value as Color).set(tint);
  }

  /** 0 = invisible. */
  set strength(strength: number) {
    this.material.uniforms.strength!.value = strength;
    this.visible = strength > 0.01;
  }
}
