// The scales, and the ladders the colour is computed on.
//
// ═══════════════════════════════════════════════════════════════════════════
// ⭐ THESE NUMBERS WERE DERIVED, NOT DESIGNED
//
//   `src/tokens.css` shipped before this package: 160 lines of hand-picked hex
//   serving the first two apps built on it. Every rung below is where THAT palette
//   already sat, read back through `fromHex`. The greys sit on one hue (264°,
//   blue) with chroma rising as they darken; the state inks all land within
//   L 0.51–0.57 and their grounds within L 0.946–0.958.
//
//   ⛔ That consistency is why this works at all. Had the shipped palette been
//      arbitrary, a computed system would have been a REDESIGN dressed up as a
//      refactor — new colours for two live apps that nobody asked for.
//
// ⚠️ NOT DECLARABLE, and this is the load-bearing restriction of the package.
//    The moment an app can pin one rung, the ladder stops being computed, the
//    contrast guard stops being a guarantee, and a high-contrast or dark theme
//    has to be drawn by hand again — once per app, forever.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Chroma of each grey rung, as a multiple of `tint`.
 *
 * ⭐ One number would have been tidier and wrong. The shipped palette tints its
 *    ink seven times harder than its page ground (0.021 vs 0.003), and it is
 *    right to: a near-black at zero chroma reads as a different material from
 *    the surface it sits on, while the same tint on a near-white is invisible.
 */
export const GREY_TINT = {
  light: {
    bg: 1,
    /** White, by definition. Tinting it makes it a colour, not a ground. */
    surface: 0,
    'surface-2': 0.6,
    ink: 7,
    'ink-2': 8,
    'ink-3': 10,
    line: 2.5,
    'line-2': 2,
  },
  /**
   * ⛔ NOT the light table, and getting this wrong shipped twice in one session.
   *
   *   ① `surface: 0` is a statement about WHITE. In dark the card ground is a
   *      grey, so zero tint left it flatly neutral while the page around it went
   *      navy — one panel visibly not belonging to the app.
   *   ② The ink multipliers invert. Near black there is room for chroma; near
   *      white there is almost none, so carrying 7× tint onto a near-white ink
   *      ran out of sRGB and came back clipped on every build.
   *
   *   A single table read as one decision. It is two.
   */
  dark: {
    bg: 1,
    surface: 1.1,
    'surface-2': 1.05,
    ink: 1.2,
    'ink-2': 2,
    'ink-3': 2.6,
    line: 1.8,
    'line-2': 1.6,
  },
} as const

export const LADDER = {
  light: {
    bg: 0.973,
    surface: 1,
    'surface-2': 0.988,
    ink: 0.239,
    'ink-2': 0.477,
    /**
     * ⛔ 0.545, NOT the shipped 0.555 — and this one is the whole argument for
     *    checking by machine.
     *
     *   `tokens.css` says of its own `--fos-ink-3`: *"≥4.5:1 trên nền trắng"*.
     *   True, and beside the point: the page ground is `--fos-bg`, not white, and
     *   against that the shipped value is 4.40:1. A careful human checked the
     *   wrong pair once and it has shipped ever since.
     */
    'ink-3': 0.545,
    line: 0.924,
    'line-2': 0.955,
    /** Where the app's own colour sits so a white label clears AA on it. */
    accent: 0.428,
    accentBg: 0.946,
    /**
     * ⛔ 0.515, NOT the 0.545 the shipped inks average to — and the guard is why.
     *
     *   Measured on the palette this replaces: the `warn` chip is 4.10:1 and the
     *   `muted` chip 2.84:1 against their own grounds. Both ship today. A badge
     *   is the one place a user reads a single word and acts on it, so the rung
     *   sits where the worst tone (`done`, at this ground) still clears 4.5:1.
     */
    toneInk: 0.515,
    toneGround: 0.952,
  },
  /**
   * ⭐ Dark is a DECLARATION here, not a second palette.
   *
   *   `tokens.css` records the debt honestly: *"CHƯA đưa dark-mode vào đây…
   *   Nhập chung ngay bây giờ là bật dark-mode cho một app chưa từng thiết kế
   *   cho nó."* That reasoning was right about the risk and is now cheap to
   *   satisfy — the rungs exist, nothing switches until an app asks.
   *
   *   LIGHTNESS is anchored on the admin shell ground that already ships
   *   (`#08213f`, L 0.247, H 255) so a dark theme reads as the same product.
   *
   *   ⚠️ Its CHROMA is not, and cannot be: colourfulness comes from `tint`, and
   *      at the default 0.003 the dark grounds land near-neutral rather than the
   *      cobalt navy of that shell. An app wanting the navy declares
   *      `tint: 0.02`. Baking it in here would make every dark theme on the
   *      kernel navy, which is the app's taste smuggled into the engine.
   */
  dark: {
    bg: 0.2,
    surface: 0.247,
    'surface-2': 0.224,
    ink: 0.96,
    'ink-2': 0.8,
    'ink-3': 0.7,
    line: 0.33,
    'line-2': 0.285,
    accent: 0.68,
    accentBg: 0.3,
    toneInk: 0.82,
    toneGround: 0.31,
  },
} as const

/**
 * The six weights a state can carry, and the DQA default hue for each.
 *
 * ⚠️ `wait` has no colour in the shipped palette — there are five states there
 *    and the ontology vocabulary has six. A tone with nowhere to go is a badge
 *    that silently renders as `plain`, which is the failure this package exists
 *    to remove, so it gets a hue here.
 */
export const TONE_HUE: Record<string, { hue: number; chroma: number }> = {
  plain: { hue: 264, chroma: 0.019 },
  /* ⚠️ 0.095, not 0.11: yellow-green runs out of sRGB room at the tone-ink rung,
     and asking for chroma the gamut cannot hold warns on every single build. */
  wait: { hue: 96, chroma: 0.095 },
  doing: { hue: 259.7, chroma: 0.172 },
  done: { hue: 158.2, chroma: 0.115 },
  warn: { hue: 64.4, chroma: 0.123 },
  stop: { hue: 28.8, chroma: 0.181 },
}

/** Legacy name each tone also publishes, so the shipped stylesheets keep working. */
export const TONE_ALIAS: Record<string, string> = {
  plain: 'muted',
  doing: 'info',
  done: 'ok',
  warn: 'warn',
  stop: 'bad',
}

/**
 * Spacing, 4px base. Density scales SPACING ONLY.
 *
 * ⚠️ Never type size, never hit targets. A compact theme is a tighter layout,
 *    not a smaller word or a harder button to hit — shrinking those is how
 *    "dense" becomes "unusable", and it is the failure mode of every tool that
 *    ships a density switch.
 */
export const SPACE: Record<'compact' | 'cosy' | 'roomy', Record<string, number>> = {
  compact: { s1: 2, s2: 6, s3: 8, s4: 12, s5: 18, s6: 24, s7: 36 },
  cosy: { s1: 4, s2: 8, s3: 12, s4: 16, s5: 24, s6: 32, s7: 48 },
  roomy: { s1: 4, s2: 10, s3: 16, s4: 24, s5: 32, s6: 48, s7: 72 },
}

/**
 * A table row, per density — height and cell padding.
 *
 * ⛔ ADDED AFTER `density` WAS FOUND TOO NARROW TO DO ITS JOB.
 *
 *   The comment above says density scales spacing and nothing else. That was
 *   right about type size and hit targets, and WRONG about a table row: a row's
 *   height and its cell padding ARE spacing, and leaving them out meant the one
 *   surface where density matters most had no density.
 *
 *   Measured on the first app to adopt: cell padding was 8px, 9px and 10px
 *   depending on which table you were looking at — three answers to a question
 *   the theme was supposed to have settled.
 *
 * ⭐ This is what makes a "comfortable / compact" switch a package feature
 *    instead of something each app invents. An officer working a grid all day
 *    needs compact; someone opening it weekly needs comfortable.
 */
export const ROW: Record<'compact' | 'cosy' | 'roomy', { h: number; padX: number; padY: number }> = {
  compact: { h: 32, padX: 8, padY: 4 },
  cosy: { h: 40, padX: 12, padY: 8 },
  roomy: { h: 48, padX: 16, padY: 12 },
}

/**
 * How TALL a control is drawn — separate from how big its TARGET is.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * ⭐ TWO NUMBERS, BECAUSE THEY ANSWER TWO QUESTIONS
 *
 *   The first cut drew every control at the full 44px target, and it read as
 *   heavy — correct by the letter of the guideline and wrong for a keyboard-led
 *   admin product, where a row of 44px buttons pushes the work down the page.
 *
 *   The fix is NOT to shrink the target. It is to notice that "how tall does
 *   this look" and "how big an area must a finger hit" were never the same
 *   question, and the earlier version answered both with one number.
 *
 *   So a control is drawn at `CONTROL[density]`, and on a coarse pointer its
 *   hit area is expanded back out to `TOUCH_TARGET` with a transparent
 *   ::after — the finger keeps its 44px, the eye gets a 36px button, and
 *   nothing was traded away.
 *
 * ⛔ 24px IS THE FLOOR AND IS NOT A STYLE CHOICE. WCAG 2.2 §2.5.8 sets it at
 *    AA; `compact` sits at 30 and there is deliberately no density below it.
 * ═══════════════════════════════════════════════════════════════════════════
 */
export const CONTROL: Record<'compact' | 'cosy' | 'roomy', number> = {
  compact: 30,
  cosy: 36,
  roomy: 42,
}

/** WCAG 2.2 §2.5.8 (AA). Nothing drawn may go under it. */
export const TARGET_FLOOR = 24

/**
 * Minimum interactive target, and it does NOT follow density.
 *
 * ⚠️ WCAG 2.2 sets a floor because a finger does not get smaller when a layout
 *    gets tighter. An app that runs on tablets in the field — the case that
 *    prompted this — cannot trade hit area for rows on screen. `compact` moves
 *    the rows closer together; it never shrinks the thing being pressed.
 */
export const TOUCH_TARGET = 44

/** What each step is for. Read this before reaching for a number in between. */
export const SPACE_PURPOSE: Record<string, string> = {
  s1: 'icon to its label; inside a badge',
  s2: 'control to its hint; between list rows',
  s3: 'inside a chip; tight stack',
  s4: 'between fields; dense card padding',
  s5: 'card padding; heading to its body',
  s6: 'between blocks in one section',
  s7: 'between top-level sections',
}

/**
 * Type. Sizes are the ones already shipping; the other three numbers are new.
 *
 * ⛔ Size alone is not a typographic decision, and shipping it alone is why a
 *    "type scale" still needs a designer at every use. A 28px heading tracked
 *    like body text reads loose; tracking has to tighten as size grows.
 */
/**
 * Type — a LADDER around the body size, not a table of pixels.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * ⛔ WHY IT STOPPED BEING A TABLE
 *
 *   The fixed table had ONE step below 14px. An application built for dense
 *   data grids had three, and they were carrying three different jobs: the
 *   smallest label, secondary text and column heads, and dense table body.
 *   Joining that table would have collapsed two of the three.
 *
 *   And it could not simply raise everything, because that application had
 *   ruled — on paper, with a reason — that its body text stays at 15px: field
 *   officers read accented Vietnamese on low-end machines in poor light. The
 *   nearest step above 14 was 20. Joining meant body text growing 15 → 20 on
 *   126 screens.
 *
 * ⭐ So the app declares the ONE number it actually has a reason for — the body
 *    size — and the ladder is computed around it. `base: 14` reproduces the old
 *    table exactly, so nothing already shipping moves.
 *
 * ⚠️ THIS IS THE UI LADDER AND NOTHING ELSE. Print sheets are laid out in `pt`
 *    against a paper standard; a screen's body size has no business reaching
 *    them. Same restraint as `density`, which scales spacing and never touches
 *    hit targets.
 * ═══════════════════════════════════════════════════════════════════════════
 */
export const TEXT_RATIO: Record<string, { r: number; line: number; weight: number; tracking: number }> = {
  /* Three rungs below body, because a dense grid genuinely has three jobs. */
  micro: { r: 0.72, line: 1.35, weight: 400, tracking: 0.1 },
  meta: { r: 0.8, line: 1.4, weight: 400, tracking: 0.05 },
  caption: { r: 0.857, line: 1.4, weight: 400, tracking: 0 },
  body: { r: 1, line: 1.5, weight: 400, tracking: 0 },
  'body-lg': { r: 1.143, line: 1.5, weight: 400, tracking: -0.05 },
  h3: { r: 1.429, line: 1.3, weight: 600, tracking: -0.2 },
  h2: { r: 1.714, line: 1.25, weight: 600, tracking: -0.4 },
  h1: { r: 2, line: 1.2, weight: 600, tracking: -0.6 },
}

/** Body size when the app does not say. Reproduces the table that shipped. */
export const TEXT_BASE = 14

/** Half a pixel. Finer than that is a number no screen can honour. */
const halfPx = (n: number) => Math.round(n * 2) / 2

export const textScale = (base = TEXT_BASE) =>
  Object.fromEntries(Object.entries(TEXT_RATIO).map(([name, t]) => [
    name,
    { size: halfPx(base * t.r), line: t.line, weight: t.weight, tracking: t.tracking },
  ])) as Record<string, { size: number; line: number; weight: number; tracking: number }>

/** @deprecated The fixed table. `textScale()` replaces it; kept for 0.4.x callers. */
export const TEXT = textScale()

export const RADIUS: Record<'sharp' | 'soft' | 'round', Record<string, number>> = {
  sharp: { sm: 3, r: 4, lg: 8, pill: 9999 },
  soft: { sm: 6, r: 8, lg: 12, pill: 9999 },
  round: { sm: 8, r: 12, lg: 20, pill: 9999 },
}

export const RADIUS_PURPOSE: Record<string, string> = {
  sm: 'badge, inline tag',
  r: 'button, input, card',
  lg: 'dialog, sheet, panel',
  pill: 'chip, avatar, segmented control',
}

/**
 * Shadow, motion and fonts pass through unchanged.
 *
 * ⚠️ Not computed, and deliberately not: a shadow is a statement about a light
 *    source, and there is no ladder to derive it from. They stay as the shipped
 *    values so nothing moves under the two apps already using them.
 */
export const STATIC = {
  'sh-1': '0 1px 2px rgba(19, 23, 34, .04)',
  'sh-2': '0 1px 3px rgba(19, 23, 34, .07), 0 1px 2px rgba(19, 23, 34, .04)',
  'sh-3': '0 12px 28px -10px rgba(19, 23, 34, .16)',
  'dur-fast': '120ms',
  'dur-base': '180ms',
  'ease-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
  'ease-standard': 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const

export const FONT = {
  sans: "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', sans-serif",
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
}

/**
 * Chart colour — and the one rule that matters more than the palette.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * ⛔ NEVER SEPARATE TWO SERIES BY HUE ALONE.
 *
 *   Roughly one man in twelve cannot reliably tell red from green. A palette
 *   that walks the hue wheel at constant lightness looks varied to the person
 *   who picked it and collapses into one grey band for that reader — and the
 *   chart is not merely uglier, it is unreadable, with nothing on screen saying
 *   so.
 *
 *   So the series ladder ALTERNATES LIGHTNESS as it rotates hue. Adjacent
 *   series then differ twice over, and the second difference survives when the
 *   first one does not. `SERIES_INDISTINCT` measures it rather than trusting it.
 *
 * ⚠️ And the honest limit: past eight categories no palette helps, because the
 *    reader is matching swatches to a legend rather than reading a chart. Nine
 *    is a `SERIES_TOO_MANY` — a chart problem wearing a colour problem's clothes.
 * ═══════════════════════════════════════════════════════════════════════════
 */
export const SERIES = {
  light: { lo: 0.52, hi: 0.68, chroma: 0.15 },
  dark: { lo: 0.62, hi: 0.78, chroma: 0.13 },
} as const

/** Beyond this a legend is doing the work, not the colour. */
export const SERIES_MAX = 8

/** Adjacent series must differ in lightness by at least this, hue aside. */
export const SERIES_MIN_LIGHTNESS_GAP = 0.1

/**
 * An ordered scale — low to high — for a measure, not for categories.
 *
 * ⚠️ ONE HUE, stepped lightness. A rainbow scale reorders itself in the reader's
 *    head (is yellow more than blue?) and is the single most common way a
 *    quantity chart lies. Lightness has an obvious direction and keeps it in
 *    greyscale, in a photocopy, and for every kind of colour vision.
 */
export const LEVELS = {
  light: { from: 0.93, to: 0.45, chroma: 0.11 },
  dark: { from: 0.3, to: 0.85, chroma: 0.1 },
} as const
