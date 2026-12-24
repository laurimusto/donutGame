const icon = (body: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;

/** Small drawings, one for each mod and button. */
export const ICONS: Record<string, string> = {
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
