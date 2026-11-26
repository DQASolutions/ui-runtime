// Colour maths. No dependency, and deliberately so.
//
// ═══════════════════════════════════════════════════════════════════════════
// WHY OKLCH AND NOT A PALETTE
//
//   An app declares a hue. Everything else on screen — four surfaces, four ink
//   weights, two lines, six tones — is COMPUTED from it. That only works if the
//   space is perceptually uniform: two colours with the same lightness must look
//   equally light, or a ladder built by stepping lightness comes out uneven and
//   every app has to hand-correct it, which is the same as not having a system.
//
//   sRGB and HSL are not uniform. OKLab is, and it is the current best answer —
//   Linear moved their product onto this idea and collapsed 98 hand-kept theme
//   variables per theme down to three seeds.
//
// ⚠️ WHY THE MATHS IS HERE AND NOT IN `oklch()` IN CSS
//
//   The CSS function exists and would be less code. Two reasons not to use it:
//
//     ① Reach. `oklch()` lands in browsers from 2023. This runs on machines in
//        communes, and a colour that silently does not parse is an invisible
//        failure — the exact class this package exists to remove.
//     ② The guard. Resolving to concrete sRGB is what lets the resolver MEASURE
//        contrast and refuse a theme that fails it. Handing the maths to the
//        browser means nobody can check the answer before a user sees it.
// ═══════════════════════════════════════════════════════════════════════════

/** Lightness 0–1, chroma 0–~0.4, hue in degrees. */
export interface Oklch {
  l: number
  c: number
  h: number
}

export interface Rgb {
  r: number
  g: number
  b: number
}

const cube = (x: number) => x * x * x

/** OKLCH → linear sRGB. Björn Ottosson's matrices, unmodified. */
function toLinearSrgb({ l, c, h }: Oklch): Rgb {
  const rad = (h * Math.PI) / 180
  const a = c * Math.cos(rad)
  const b = c * Math.sin(rad)

  const l_ = cube(l + 0.3963377774 * a + 0.2158037573 * b)
  const m_ = cube(l - 0.1055613458 * a - 0.0638541728 * b)
  const s_ = cube(l - 0.0894841775 * a - 1.291485548 * b)

  return {
    r: 4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    g: -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    b: -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  }
}

/**
 * Encode one channel, sign-preserving so an out-of-gamut value stays measurable.
 *
 * ⚠️ The plain transfer function clamps, which destroys the very information the
 *    gamut test needs. Judging gamut on clamped output says every colour fits.
 */
const encode = (x: number) => {
  const sign = x < 0 ? -1 : 1
  const v = Math.abs(x)
  return sign * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)
}

/**
 * Half a byte of slack, measured AFTER encoding.
 *
 * ⛔ Judged in LINEAR light this was wrong in a way that mattered. Near black the
 *    transfer curve is 12.92x, so a tolerance that looks tiny in linear space is
 *    several whole bytes on screen — and the reverse near white, where a colour
 *    sitting exactly on the boundary (`#00bfff`, whose red channel is 0) reads as
 *    outside it on floating-point noise alone. The house identity colour then
 *    came back desaturated with a warning attached, which is the generator
 *    reporting a defect it had just introduced.
 *
 *    The question is only ever "does this round to a colour sRGB can name", and
 *    that question lives in encoded space.
 */
const TOLERANCE = 0.5 / 255

const inGamut = ({ r, g, b }: Rgb) =>
  [r, g, b].every((x) => {
    const e = encode(x)
    return e >= -TOLERANCE && e <= 1 + TOLERANCE
  })

/**
 * Pull chroma down until the colour fits in sRGB, keeping lightness and hue.
 *
 * ⚠️ NOT a per-channel clamp. Clamping moves the hue — ask for a saturated blue
 *    at high lightness and a clamp hands back something visibly purple: the
 *    app's brand colour rendered wrong, with no complaint. Reducing chroma keeps
 *    the colour recognisably itself and merely duller, and `clipped` says so out
 *    loud so the resolver can report it.
 */
export function fit(colour: Oklch): { rgb: Rgb; clipped: boolean } {
  const direct = toLinearSrgb(colour)
  if (inGamut(direct)) return { rgb: direct, clipped: false }
  let lo = 0
  let hi = colour.c
  // 20 halvings resolves chroma far finer than 8-bit output can show.
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2
    if (inGamut(toLinearSrgb({ ...colour, c: mid }))) lo = mid
    else hi = mid
  }
  /* ⚠️ Only call it clipped when the loss is VISIBLE. Params that came back out
     of `fromHex` are rounded, so a colour sitting on the gamut boundary — the
     house identity blue among them — trips the search and gives back the same
     bytes it started with. Warning about that is the generator reporting a
     defect it did not commit, and a warning nobody can act on is one people
     learn to scroll past. */
  return { rgb: toLinearSrgb({ ...colour, c: lo }), clipped: lo < colour.c * 0.995 }
}

const hex2 = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')

/** OKLCH → `#rrggbb`, chroma-fitted. */
export function toHex(colour: Oklch): { hex: string; clipped: boolean } {
  const { rgb, clipped } = fit(colour)
  return {
    hex: `#${hex2(encode(rgb.r))}${hex2(encode(rgb.g))}${hex2(encode(rgb.b))}`,
    clipped,
  }
}

const decode = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))

/**
 * WCAG relative luminance, measured on the BYTES that ship.
 *
 * ⭐ Deliberately re-read from the hex rather than kept from the float pipeline.
 *    The browser paints the rounded 8-bit value, so that is the value whose
 *    contrast has to pass. A theme that passes at full precision and fails after
 *    rounding would be a check that lies in the app's favour.
 */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const r = decode(((n >> 16) & 255) / 255)
  const g = decode(((n >> 8) & 255) / 255)
  const b = decode((n & 255) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2.x contrast ratio, 1–21. */
export function contrast(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * `#rrggbb` → OKLCH. The inverse, and it earns its place twice.
 *
 * ⭐ It is how the ladders in `scales.ts` were DERIVED rather than invented: the
 *    hand-written palette that shipped before this package was read back into
 *    OKLCH, and the rungs are where its own colours already sat. A computed
 *    system that lands somewhere else than the brand it replaces is a redesign
 *    wearing the costume of a refactor.
 *
 * ⚠️ Also the migration tool. An app holding a legacy hex can ask what hue it
 *    actually is, instead of guessing a declaration and comparing screenshots.
 */
export function fromHex(hex: string): Oklch {
  const n = parseInt(hex.replace('#', ''), 16)
  const dec = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
  const r = dec(((n >> 16) & 255) / 255)
  const g = dec(((n >> 8) & 255) / 255)
  const b = dec((n & 255) / 255)

  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_

  const h = (Math.atan2(B, A) * 180) / Math.PI
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h }
}
