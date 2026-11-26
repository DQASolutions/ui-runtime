// The DQA house theme — and the whole point is how short it is.
//
// ⭐ THIS REPLACES 160 LINES OF HAND-PICKED HEX.
//
//   Everything the old file stated one colour at a time — three grounds, three
//   ink weights, two lines, five states with their own backgrounds, a primary
//   with a tint and a contrast label — is computed from what is written here.
//   An app that wants to look different copies this shape and changes the hue.
//
// ⚠️ Hues are the ones already shipping, read back out of the palette with
//    `fromHex`. Cobalt #0047AB is 259.7°; Deep Sky and Turquoise are the
//    identity gradient; the five state hues are where the old file already put
//    them. Nothing here is a new colour decision.

import type { ThemeDecl } from './types.js'

export const DQA_THEME: ThemeDecl = {
  scheme: 'light',
  /** Cobalt — trust, technical depth. */
  primary: { hue: 259.7, chroma: 0.172 },
  /** Deep Sky, Turquoise — the identity gradient. Never text, never meaning. */
  flair: [{ hue: 231.6, chroma: 0.1534, l: 0.755 }, { hue: 196.6, chroma: 0.1314, l: 0.772 }],
  tint: 0.003,
  density: 'cosy',
  radius: 'soft',
  /** The admin shell: deep cobalt navy, matching the sign-in panel. Same values as `tokens.css`. */
  shell: {
    bg: '#08213f',
    border: '#143a63',
    'hover-bg': 'rgb(255 255 255 / 6%)',
    accent: '#00bfff',
    'accent-contrast': '#0b1220',
    'active-bg': 'color-mix(in srgb, #00bfff 16%, transparent)', // = accent; written out so a renamed prefix still resolves
    text: '#b7bac2',
    'text-muted': '#82868f',
    'text-strong': '#f5f6f8',
  },
}
