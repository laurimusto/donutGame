import type { AnyCosmetic, Icing, Topping, Trail, TrailShape } from "../looks/Cosmetic";
import { seededRandom } from "../seededRandom";

const RAINBOW = ["#ff5d5d", "#ffb13d", "#ffe94d", "#5fe07a", "#4db8ff", "#a678ff"];

/** Drawn around 0,0 and about 14 wide. */
const SHAPES: Record<Exclude<TrailShape, "none">, string> = {
  lump: `<path d="M-6 1l3-6 7 1 3 5-4 5-7-1z"/>`,
  heart: `<path d="M0 6C-9 0-7-7-3-6.500-1-6.300 0-4 0-4s1-2.300 3-2.500C7-7 9 0 0 6z"/>`,
  star: `<path d="M0-7.500l2.200 4.900 5.300.6-3.900 3.600 1 5.200L0 4.200l-4.600 2.600 1-5.200L-7.500-2l5.300-.6z"/>`,
  bubble: `<circle r="5.500" stroke="#8fd3ec" stroke-width="1.600"/>`,
  paper: `<rect x="-5" y="-3" width="10" height="6"/>`,
  flake: `<path fill="none" stroke-width="2.200" stroke-linecap="round" d="M0-6v12M-5.200-3L5.200 3M-5.200 3L5.200-3"/>`,
};

/** The small picture of a look. */
export class Swatch {
  static of(item: AnyCosmetic): string {
    if (item.slot === "icing") return Swatch.icing(item);
    return item.slot === "topping" ? Swatch.topping(item) : Swatch.trail(item);
  }

  private static icing({ id, colour, sprinkles, isRainbow }: Icing): string {
    const random = seededRandom(id.length * 7 + id.charCodeAt(0));
    const ring = isRainbow
      ? RAINBOW.map((part, i) => `<circle r="17" stroke="${part}" stroke-width="13" stroke-dasharray="18 90" stroke-dashoffset="${(-i * 17.8).toFixed(1)}"/>`).join("")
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
