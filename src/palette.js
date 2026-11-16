/*
 * The page palette as plain 0-1 RGB triples, so the PlayCanvas scene needs no Three.js.
 * Keep in step with theme.js (which is the same palette as THREE.Color for the lab page).
 */
const rgb = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

export const BG = rgb(0x050716); // night indigo
export const GOLD = rgb(0xffc933); // Malaysia
export const CYAN = rgb(0x59f0ff); // the network
export const ICE = rgb(0xcfe0ff);
export const CRIMSON = rgb(0x8a1fb4); // nebula magenta
export const COBALT = rgb(0x1a3ab8); // nebula blue
