import { clamp01, mix, smooth, Texel, Texture } from "./Texture";
import { TileNoise } from "./TileNoise";

/**
 * Fried dough, wrapped around the whole donut.
 * u runs around the ring, v around the tube: v = 0 is the outer edge,
 * v = 0.25 the iced side, v = 0.5 the hole, v = 0.75 the plain side.
 */
export class Dough extends Texture {
  override readonly width = 2048;
  override readonly height = 768;
  override readonly cavity = 0.3;
  private readonly noise = new TileNoise(131);
  private readonly blister = { near: 0, second: 0, id: 0 };
  private readonly pore = { near: 0, second: 0, id: 0 };

  constructor() {
    super("dough", 2.7, 1.19);
  }

  shade(u: number, v: number, out: Texel): void {
    const { noise, blister, pore } = this;
    const wide = noise.fbm(u, v, 7, 4, 0.5, 3);
    const cloud = noise.fbm(u, v, 23, 5, 0.5, 10);
    const mottle = noise.fbm(u, v, 92, 4, 0.6, 40);
    const wrinkle = 1 - Math.abs(noise.perlin(u * 184 + mottle * 0.9, v * 80 + mottle * 0.9, 184, 80));

    // Two sides lay in the hot oil. The outer edge stayed pale.
    const around = Math.cos((v - 0.25) * Math.PI * 4) * 0.5 + 0.5;
    const outside = Math.cos(v * Math.PI * 2);
    const fried = clamp01(0.12 + around * 0.86 + cloud * 0.34 + wide * 0.3);
    out.colour(mix(229, 186, fried), mix(172, 112, fried), mix(98, 48, fried));
    out.blend(142, 78, 33, smooth(0.6, 1.05, fried + mottle * 0.16) * 0.62);

    const line = Math.abs(v < 0.5 ? v : v - 1) + noise.fbm(u, 0.2, 16, 4, 0.5, 4) * 0.026 + cloud * 0.03;
    const pale = (1 - smooth(0.022, 0.088, line)) * smooth(0, 0.6, outside);
    out.blend(248, 223, 172, pale * 0.9);
    out.scale(1 + mottle * 0.13 + cloud * 0.05 + (wrinkle - 0.7) * 0.05);

    // A few soft oil blisters of different sizes.
    noise.worley(u, v, 61, 27, blister);
    const size = 0.16 + (blister.id - 0.8) * 1.6;
    const raised = blister.id > 0.8 ? 1 - smooth(0, size, blister.near + mottle * 0.06) : 0;
    out.blend(196, 128, 62, raised * 0.35 * (1 - pale));

    // The pale line is open crumb, like torn bread.
    noise.worley(u, v, 235, 104, pore);
    const hole = pale * (1 - smooth(0.05, 0.6, pore.near)) * smooth(0.3, 1, pore.id);
    out.blend(214, 172, 112, hole * 0.45);

    out.height =
      wide * 0.006 + cloud * 0.0042 + mottle * 0.0011 + wrinkle * 0.0007 * (1 - pale) + raised * 0.0026 - hole * 0.0016;
    out.roughness = clamp01(0.56 + cloud * 0.16 + mottle * 0.16 + pale * 0.24 - raised * 0.1);
  }
}
