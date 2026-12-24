import { POWER_UP_TINTS } from "../looks/powerUpTints";
import type { PowerUpKind } from "../level/PowerUpField";
import { ICONS, POWER_ICONS } from "./icons";

const icon = (body: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
/** A power-up on a round plate of its own colour. */
const plate = (kind: PowerUpKind) => `<span class="plate" style="--tint:${POWER_UP_TINTS[kind]}">${POWER_ICONS[kind]}</span>`;
const COIN = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffbe2e"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#a86400"/><circle cx="${x}" cy="${y}" r="${r * 0.24}" fill="#fff8fa"/>`;

/** One picture for each recipe of the road trip. */
export const RECIPE_ICONS: Readonly<Record<string, string>> = {
  candy: icon(
    `<path fill="#46a6ee" d="M12 24l-9-8 2 9-2 8zM36 24l9-8-2 9 2 8z"/><circle cx="24" cy="24" r="12.500" fill="#e14a85"/><path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" d="M17 18c5 1 9 5 12 13M25 13c4 2 8 6 10 10"/><path fill="none" stroke="#ffbe2e" stroke-width="3.400" stroke-linecap="round" d="M9 8l3 4M24 3v5M39 8l-3 4"/>`,
  ),
  chilli: icon(
    `<path fill="#d9142f" d="M14 15c8-4 15 0 17 7 2 8-6 17-20 19 6-6 5-10 2-15-2-4-3-9 1-11z"/><path fill="none" stroke="#2f8a4b" stroke-width="5" stroke-linecap="round" d="M17 14c0-4 3-7 7-7"/><path fill="none" stroke="#ff9aa8" stroke-width="3" stroke-linecap="round" d="M20 19c4 0 6 2 6 6"/><path fill="none" stroke="#ff9736" stroke-width="3.600" stroke-linecap="round" d="M36 12h8M38 20h7M36 28h8"/>`,
  ),
  goldrush: icon(
    `<path fill="none" stroke="#e14a85" stroke-width="4" stroke-linecap="round" d="M3 15h9M2 24h8M3 33h9"/>${COIN(29, 24, 16)}`,
  ),
  coins: icon(`${COIN(15, 32, 11)}${COIN(33, 32, 11)}${COIN(24, 16, 12)}`),
  clock: icon(
    `<path fill="#7a4a22" d="M10 17h23v9h2a6 6 0 010 12h-4c-2 3-5 5-9 5s-12-4-12-12z"/><path fill="#fff" d="M33 30v4h2a2 2 0 000-4z"/><circle cx="35" cy="13" r="10" fill="#fff"/><circle cx="35" cy="13" r="10" fill="none" stroke="#e14a85" stroke-width="3.400"/><path fill="none" stroke="#3a1a22" stroke-width="3" stroke-linecap="round" d="M35 7.500V13l4 3"/>`,
  ),
  icing: icon(
    `<path fill="#f27db0" d="M13 45L19 3h10l6 42z"/><path fill="none" stroke="#fff" stroke-width="4.400" stroke-linecap="round" stroke-linejoin="round" d="M18 39l6-6 6 6M19 27l5-5 5 5M20.500 15l3.500-4 3.500 4"/>`,
  ),
  combo: icon(
    `<path fill="#ffe1ec" d="M9 25c-3-5 1-10 6-9 1-7 15-8 18-1 7-1 10 7 6 11z"/><path fill="#d9964a" d="M10 27h28l-4 14c-.6 2-2 3-4 3H18c-2 0-3-1-4-3z"/><path fill="none" stroke="#a86c2c" stroke-width="2.600" d="M19 28l2 15M29 28l-2 15"/><path fill="none" stroke="#e14a85" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M29 9l4-4 4 4M33 5v9"/>`,
  ),
  wind: icon(
    `<path fill="none" stroke="#6db3e0" stroke-width="4.600" stroke-linecap="round" d="M4 16h22c7 0 7-9 1-9-3 0-4 2-4 4M4 24h33c8 0 8 11 0 11-4 0-5-2-5-4M4 32h16c6 0 6 9 0 9-3 0-4-2-4-3"/>`,
  ),
  box: icon(
    `<path fill="#fff" d="M5 18h38v23H5z"/><path fill="#e14a85" d="M3 11h42v9H3z"/><path fill="none" stroke="#f4dbe4" stroke-width="2.400" d="M5 41h38V20H5z"/><circle cx="16" cy="30" r="7" fill="#d9964a"/><circle cx="16" cy="30" r="5.600" fill="#e14a85"/><circle cx="16" cy="30" r="2" fill="#fff"/><path fill="none" stroke="#2f9e5f" stroke-width="5" stroke-linecap="round" d="M33 25v11M27.500 30.500h11"/>`,
  ),
  espresso: plate("espresso"),
  shield: plate("shield"),
  magnet: plate("magnet"),
  giant: plate("giant"),
  bounce: plate("bounce"),
  glaze: ICONS.glaze!,
  runway: ICONS.runway!,
  jelly: ICONS.jelly!,
  crust: ICONS.crust!,
  fizz: ICONS.fizz!,
  studs: ICONS.studs!,
  band: ICONS.band!,
};
