import type { AnyCosmetic, Body, BodyShape, Icing, Topping, Trail, TrailShape } from "../looks/Cosmetic";
import { seededRandom } from "../seededRandom";

/** Drawn around 0,0 and about 14 wide. */
const SHAPES: Record<Exclude<TrailShape, "none">, string> = {
  lump: `<path d="M-6 1l3-6 7 1 3 5-4 5-7-1z"/>`,
  heart: `<path d="M0 6C-9 0-7-7-3-6.500-1-6.300 0-4 0-4s1-2.300 3-2.500C7-7 9 0 0 6z"/>`,
  star: `<path d="M0-7.500l2.200 4.900 5.300.6-3.900 3.600 1 5.200L0 4.200l-4.600 2.600 1-5.200L-7.500-2l5.300-.6z"/>`,
  bubble: `<circle r="5.500" stroke="#8fd3ec" stroke-width="1.600"/>`,
  paper: `<rect x="-5" y="-3" width="10" height="6"/>`,
  flake: `<path fill="none" stroke-width="2.200" stroke-linecap="round" d="M0-6v12M-5.200-3L5.200 3M-5.200 3L5.200-3"/>`,
};

const dots = (colour: string, spots: readonly (readonly [number, number])[], size = 2.2) => spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${size}" fill="${colour}"/>`).join("");

const BODY_PICTURES: Record<BodyShape, string> = {
  donut: `<circle r="17" stroke="#d9964a" stroke-width="20"/><circle r="17" stroke="#f58db4" stroke-width="13"/>`,
  bagel: `<circle r="16" stroke="#b8702f" stroke-width="22"/><circle r="16" stroke="#e3a55c" stroke-width="17"/>${dots("#fff3d2", [[-16, -6], [-9, -15], [4, -18], [15, -9], [18, 5], [8, 16], [-7, 17], [-17, 7]], 1.7)}`,
  cookie: `<circle r="26" fill="#b8702f"/><circle r="23" fill="#e0a55c"/>${dots("#4a2413", [[-10, -10], [6, -14], [14, 0], [2, 3], [-13, 6], [5, 15], [-3, -3]], 3.4)}`,
  cinnamon: `<circle r="26" fill="#d9964a"/><path d="M0 0c4-5 10-1 8 5-2 8-14 9-18 0C-15-7-5-17 5-15c13 2 18 15 12 26-7 12-24 13-33 2" stroke="#7a3a12" stroke-width="5" stroke-linecap="round"/>`,
  bun: `<path d="M-24 6h48c0 14-10 18-24 18S-24 20-24 6z" fill="#c98540"/><path d="M-25 5c4-7 12-3 14-7 5 5 17 5 22 0 2 4 10 0 14 7z" fill="#fffaf0"/><path d="M-19-4C-17-20-7-25 0-25s17 5 19 21z" fill="#d9964a"/>${dots("#fff", [[-6, -16], [3, -20], [9, -12], [-1, -10]], 1.6)}`,
  cheese: `<circle r="26" fill="#d99a1c"/><circle r="22" fill="#ffd257"/>${dots("#d99a1c", [[-9, -8], [8, -11], [11, 7], [-5, 11]], 4)}`,
  cosmic: `<circle r="17" stroke="#7fe9ff" stroke-width="22"/><circle r="17" stroke="#2b1c5e" stroke-width="18"/><circle r="6" fill="#ff7ac8"/><circle r="3" fill="#fff"/>${dots("#fff", [[-15, -9], [2, -18], [16, -4], [9, 14], [-12, 13], [-19, 3]], 1.4)}`,
  tyre: `<circle r="19" stroke="#23222a" stroke-width="16"/><circle r="27" stroke="#3a3944" stroke-width="3" stroke-dasharray="4 3"/><circle r="11" stroke="#b9c4cf" stroke-width="3"/>`,
};

/** The small picture of a look. */
export class Swatch {
  static of(item: AnyCosmetic): string {
    if (item.slot === "body") return Swatch.body(item);
    if (item.slot === "icing") return Swatch.icing(item);
    return item.slot === "topping" ? Swatch.topping(item) : Swatch.trail(item);
  }

  private static body({ shape }: Body): string {
    return Swatch.svg(BODY_PICTURES[shape]);
  }

  private static icing({ id, colour, sprinkles, rainbow }: Icing): string {
    const random = seededRandom(id.length * 7 + id.charCodeAt(0));
    const ring = rainbow
      ? [0, 1, 2, 3, 4, 5].map((i) => `<circle r="17" stroke="hsl(${i * 60 * rainbow.bands} ${rainbow.saturation * 100}% ${rainbow.light * 100}%)" stroke-width="13" stroke-dasharray="18 90" stroke-dashoffset="${(-i * 17.8).toFixed(1)}"/>`).join("")
      : `<circle r="17" stroke="${colour}" stroke-width="13"/>`;
    const dots = Array.from({ length: sprinkles.length ? 11 : 0 }, (_, i) => {
      const angle = (i / 11) * 360 + random() * 14;
      return `<rect x="-3" y="-1.300" width="6" height="2.600" rx="1.300" fill="${sprinkles[i % sprinkles.length]}" transform="rotate(${angle.toFixed(0)}) translate(${(13.5 + random() * 7).toFixed(1)} 0) rotate(${(random() * 180).toFixed(0)})"/>`;
    });
    return Swatch.svg(`<circle r="17" stroke="#c98540" stroke-width="20"/><circle r="17" stroke="#e2a258" stroke-width="17"/>${ring}${dots.join("")}`);
  }

  private static topping({ shape }: Topping): string {
    return shape === "none" ? Swatch.nothing() : `<i class="swatch" style="background-image:url(toppings/${shape}.webp)"></i>`;
  }

  private static trail({ shape, colours }: Trail): string {
    if (shape === "none") return Swatch.nothing();
    const spots = [[-15, 12, 0.75], [-5, -1, 1], [9, 8, 0.8], [13, -11, 1.45], [-11, -15, 0.65]] as const;
    return Swatch.svg(
      spots
        .map(([x, y, size], i) => {
          const colour = colours[i % colours.length]!;
          return `<g fill="${colour}" stroke="${shape === "flake" ? "#9cc8e8" : "none"}" transform="translate(${x} ${y}) scale(${size}) rotate(${i * 37})">${SHAPES[shape]}</g>`;
        })
        .join(""),
    );
  }

  private static nothing(): string {
    return Swatch.svg(`<circle r="20" stroke="#e6cdd6" stroke-width="3" stroke-dasharray="6 5"/>`);
  }

  private static svg(body: string): string {
    return `<svg class="swatch" viewBox="-28 -28 56 56" fill="none" aria-hidden="true">${body}</svg>`;
  }
}
