import type { PowerUpKind } from "../level/PowerUpField";

const icon = (body: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;

/** What is good or bad about a street. The names are the ids of the traits. */
export const TRAIT_ICONS: Record<string, string> = {
  jump: icon(`<path d="M8 40c4-22 20-30 32-20M40 8v12H28" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
  lift: icon(`<path d="M12 42c-6-7 5-10 0-19M24 42c-6-7 5-10 0-19M36 42c-6-7 5-10 0-19M24 14V4m-6 6 6-6 6 6" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`),
  coins: icon(`<circle cx="24" cy="24" r="13" fill="none" stroke="currentColor" stroke-width="10"/>`),
  tailwind: icon(`<path d="M4 17h24a6 6 0 10-6-6M4 26h34a6 6 0 11-6 6M4 35h16" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/>`),
  soft: icon(`<path d="M24 41C6 28 6 10 17 10c4 0 7 3 7 6 0-3 3-6 7-6 11 0 11 18-7 31z" fill="currentColor"/>`),
  dry: icon(`<path d="M28 4L10 28h12l-3 16 19-25H26z" fill="currentColor"/>`),
  grip: icon(`<path d="M10 14v14a14 14 0 0028 0V14M10 10v5M38 10v5" fill="none" stroke="currentColor" stroke-width="9"/>`),
  far: icon(`<path d="M5 24h34M27 11l14 13-14 13" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`),
  slip: icon(`<path d="M6 36c10 0 8-10 16-10s6 10 20 10M6 24c10 0 8-10 16-10s6 10 20 10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`),
  slow: icon(`<path d="M6 36h36M12 36a13 13 0 0126 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="25" cy="31" r="4" fill="currentColor"/>`),
  lava: icon(`<path d="M25 4c2 10 13 14 13 26a14 14 0 01-28 0c0-7 4-10 6-15 3 2 4 4 4 7 4-4 6-10 5-18z" fill="currentColor"/>`),
  saucer: icon(`<path d="M15 22a9 9 0 0118 0" fill="none" stroke="currentColor" stroke-width="4.500"/><ellipse cx="24" cy="26" rx="20" ry="7" fill="currentColor"/>`),
  swing: icon(`<path d="M10 6h28M24 6l9 22" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/><circle cx="35" cy="34" r="9" fill="currentColor"/>`),
  sight: icon(`<path d="M4 24c10-15 30-15 40 0-10 15-30 15-40 0zM8 42L40 6" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`),
  wind: icon(`<path d="M44 17H20a6 6 0 116-6M44 26H10a6 6 0 106 6M44 35H28" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/>`),
  steep: icon(`<path d="M4 40L20 12l8 13 5-7 11 22z" fill="currentColor"/>`),
  sticky: icon(`<path d="M24 5c8 12 13 17 13 25a13 13 0 01-26 0C11 22 16 17 24 5z" fill="currentColor"/>`),
};

/** Small drawings, one for each mod and button. */
export const ICONS: Record<string, string> = {
  pin: icon(
    `<g transform="rotate(-38 24 24)"><path fill="#8d5a24" d="M1 20.500h9v7H1a3.500 3.500 0 010-7zM38 20.500h9a3.500 3.500 0 010 7h-9z"/><rect x="8" y="14" width="32" height="20" rx="6" fill="#d9a86a"/><path fill="none" stroke="#fff3dc" stroke-width="3" stroke-linecap="round" d="M14 19.500h15"/><path fill="none" stroke="#b27b3f" stroke-width="2.400" stroke-linecap="round" d="M16 29h17"/></g>`,
  ),
  posts: icon(
    `<path fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" d="M11 42V15a6 6 0 0112 0M37 42V15a6 6 0 00-12 0"/><path fill="none" stroke="#d9142f" stroke-width="8" stroke-dasharray="5 6" d="M11 42V15a6 6 0 0112 0M37 42V15a6 6 0 00-12 0"/>`,
  ),
  runway: icon(
    `<path fill="#8a3d0c" d="M15 5h18l9 38H6z"/><path fill="none" stroke="#ffb01f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M13 39l11-9 11 9M16 26l8-7 8 7M19 14l5-4 5 4"/>`,
  ),
  glaze: icon(
    `<path fill="#d9964a" d="M6 32c0 7 8 11 18 11s18-4 18-11v-6H6z"/><path fill="#ffd45a" d="M24 7C13 7 6 14 6 23v5c0 3 4 3 4 0s4-3 4 0v5c0 4 5 4 5 0v-3c0-3 5-3 5 0v7c0 4 6 4 6 0v-8c0-3 4-3 4 0s8 2 8-3v-3C42 14 35 7 24 7z"/><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M14 18c2-4 5-5 8-5"/>`,
  ),
  band: icon(
    `<path fill="none" stroke="#b9854f" stroke-width="6" stroke-linecap="round" d="M9 10v28M39 10v28"/><path fill="none" stroke="#c4183c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M9 15l11 20c2 4 6 4 8 0l11-20"/>`,
  ),
  studs: icon(
    `<path fill="#e14a85" d="M24 5a19 19 0 100 38 19 19 0 000-38zm0 13a6 6 0 110 12 6 6 0 010-12z"/><g stroke-width="4.4" stroke-linecap="round"><path stroke="#fff" d="M13 15l3 4"/><path stroke="#ffd447" d="M26 9.500h5"/><path stroke="#46d3b4" d="M36 18l2 5"/><path stroke="#ffd447" d="M10 28l1 4"/><path stroke="#fff" d="M35 31l-4 3"/><path stroke="#8fc4ff" d="M20 37l5 1"/></g>`,
  ),
  jelly: icon(
    `<path fill="#e9b875" d="M6 31c0 8 8 12 18 12s18-4 18-12S34 18 24 18 6 23 6 31z"/><path fill="#a80f2b" d="M12 24c0-9 5-15 12-15s12 6 12 15c0 3-3 3-4 1-1 6-5 6-6 1-1 8-6 7-6 0-2 4-8 3-8-2z"/><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M18 19c1-3 3-4 5-4.500"/>`,
  ),
  dough: icon(
    `<path fill="#e9b875" d="M24 9c11 0 19 8 19 18S35 42 24 42 5 37 5 27 13 9 24 9z"/><path fill="#c98f48" d="M5 27c0 10 8 15 19 15s19-5 19-15c-3 6-10 9-19 9S8 33 5 27z"/><path fill="none" stroke="#fff3dc" stroke-width="3" stroke-linecap="round" d="M14 20c2-3 5-5 9-5"/><path fill="none" stroke="#a86f30" stroke-width="2.600" stroke-linecap="round" d="M20 26c3 2 7 2 10 0M28 19l4 2"/>`,
  ),
  fizz: icon(
    `<path fill="#1f7a55" d="M19 4h10v9c0 4 7 6 7 13v14c0 2-2 4-4 4H16c-2 0-4-2-4-4V26c0-7 7-9 7-13z"/><path fill="#fff3dc" d="M12 27h24v10H12z"/><path fill="#ffc93c" d="M18 2h12v6H18z"/><path fill="none" stroke="#e14a85" stroke-width="3.500" stroke-linecap="round" d="M17 32h14"/><path fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.600" stroke-linecap="round" d="M22 13c0 4-5 6-6 11"/>`,
  ),
  crust: icon(
    `<path fill="#c98f48" d="M24 6a19 19 0 100 38 19 19 0 000-38z"/><path fill="#8d5a24" d="M24 18a7 7 0 100 14 7 7 0 000-14z"/><path fill="none" stroke="#ffe3b0" stroke-width="4.500" stroke-linecap="round" stroke-dasharray="1 9.500" d="M24 11.500a13.500 13.500 0 100 27 13.500 13.500 0 000-27z"/><path fill="none" stroke="#6b3a1c" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" d="M35 9l-3 5 5 3-3 5"/>`,
  ),
  honey: icon(
    `<path fill="#ffbe2e" d="M10 17h28v20c0 4-3 6-6 6H16c-3 0-6-2-6-6z"/><path fill="#fff3dc" d="M15 24h18v11H15z"/><path fill="#d9964a" d="M8 9h32v8H8z"/><path fill="#e88f00" d="M10 17h28v3c0 3-4 3-4 0 0-2-4-2-4 0v5c0 3-5 3-5 0v-4c0-3-5-3-5 0v2c0 3-5 3-5 0 0-2-5-1-5-3z"/><path fill="none" stroke="#a86400" stroke-width="2.600" stroke-linejoin="round" d="M24 26l4 2v4l-4 2-4-2v-4z"/>`,
  ),
  gold: icon(
    `<circle cx="24" cy="24" r="19" fill="#ffbe2e"/><circle cx="24" cy="24" r="7" fill="#a86400"/><g stroke="#fff3dc" stroke-width="4.200" stroke-linecap="round"><path d="M12 19l3-4M25 9.500h5M36 17l2 4M11 29l2 4M35 32l-4 3M20 38l5 1"/></g>`,
  ),
  swipe: icon(
    `<path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M6 12h36M12 6l-6 6 6 6M36 6l6 6-6 6"/><path fill="currentColor" d="M20 24a4 4 0 018 0v8l7 2c3 1 4 3 3 6l-2 5H20l-7-9c-2-3 1-5 4-3l3 2z"/>`,
  ),
  buttons: icon(
    `<g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="24" r="10.500"/><circle cx="35" cy="24" r="10.500"/><path d="M15 19l-5 5 5 5M33 19l5 5-5 5"/></g>`,
  ),
  left: icon(`<path fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M28 10L14 24l14 14"/>`),
  right: icon(`<path fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M20 10l14 14-14 14"/>`),
  tilt: icon(
    `<rect x="15" y="7" width="18" height="33" rx="4" fill="none" stroke="currentColor" stroke-width="4" transform="rotate(17 24 24)"/><path fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" d="M5 20c-1 6 0 11 4 15m0 0v-7m0 7H2M43 28c1-6 0-11-4-15m0 0v7m0-7h7"/>`,
  ),
  film: icon(
    `<rect x="4" y="9" width="40" height="30" rx="6" fill="currentColor"/><path fill="#fff" d="M19 16.500v15L32 24z"/>`,
  ),
  list: icon(
    `<path fill="currentColor" d="M7 26h10v15H7zM19 13h10v28H19zM31 20h10v21H31z"/>`,
  ),
  share: icon(
    `<path fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round" d="M24 29V7M15 15l9-9 9 9M12 23H9v18h30V23h-3"/>`,
  ),
  hop: icon(
    `<path fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round" d="M12 25L24 12l12 13M24 14v15"/><path fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" d="M11 39h26"/>`,
  ),
  burst: icon(
    `<path fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round" d="M10 26l14-14 14 14M10 39l14-14 14 14"/>`,
  ),
  finger: icon(
    `<path fill="#fff" stroke="#3a1a22" stroke-width="2.400" stroke-linejoin="round" d="M19 26V9a4 4 0 018 0v12l9 2.500c3 .8 4 3 3.500 6L38 38c-.6 4-3 6-7 6h-6c-3 0-5-1-7-4l-7-10c-2-3 2-6 4.500-4z"/>`,
  ),
  soundOn: icon(
    `<path fill="currentColor" d="M6 18h8l11-9v30l-11-9H6z"/><path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" d="M32 17c4 4 4 10 0 14M37 11c8 7 8 19 0 26"/>`,
  ),
  soundOff: icon(
    `<path fill="currentColor" d="M6 18h8l11-9v30l-11-9H6z"/><path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" d="M32 19l10 10M42 19L32 29"/>`,
  ),
};

/** What hangs in the bubbles, for the display. One colour is enough: the chip brings its own. */
export const POWER_ICONS: Readonly<Record<PowerUpKind, string>> = {
  espresso: icon(`<path fill="currentColor" d="M8 17h26v5h3a7 7 0 010 14h-4c-2 4-5 6-10 6h-4C12 42 8 37 8 30zm26 10v4h3a2 2 0 000-4z"/><path fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" d="M15 12c-3-3 3-4 0-7M24 12c-3-3 3-4 0-7"/>`),
  magnet: icon(`<path fill="currentColor" d="M7 17h11v9a6 6 0 0012 0v-9h11v9a17 17 0 01-34 0zM7 6h11v7H7zM30 6h11v7H30z"/>`),
  shield: icon(`<path fill="currentColor" d="M24 4c5 4 10 5 16 5 1 17-4 29-16 35C12 38 7 26 8 9c6 0 11-1 16-5z"/>`),
  giant: icon(`<path fill="currentColor" d="M24 11a13 13 0 100 26 13 13 0 000-26zm0 8.500a4.500 4.500 0 110 9 4.500 4.500 0 010-9z"/><path fill="none" stroke="currentColor" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round" d="M5 13V5h8M43 13V5h-8M5 35v8h8M43 35v8h-8"/>`),
  bounce: icon(`<path fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M13 19L24 7l11 12M13 42h22M15 35l18-5M33 35l-18-5"/>`),
  double: icon(`<path fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round" d="M7 21l12 13M19 21L7 34M27 17c0-9 14-8 14 0 0 6-14 13-14 17h15"/>`),
};
