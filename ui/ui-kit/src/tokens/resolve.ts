// A theme declaration → every token a renderer needs, with the readability of
// the result MEASURED rather than asserted.
//
// ═══════════════════════════════════════════════════════════════════════════
// ⭐ THE GUARANTEE THIS BUYS
//
//   An app declares a hue and a mood. It cannot declare an unreadable screen,
//   because the ladders are computed here and every piece of text is checked
//   against every ground it can land on — measured on the BYTES that ship, not
//   on the floats that produced them.
//
//   That is the trade: the app gives up pinning individual colours and gets
//   back a promise no review process can make.
//
// ⚠️ FAILING LOUD, NOT FIXING QUIETLY. A theme below threshold comes back
//    `ok: false` with the measured ratio in the message. Nudging the number
//    until it passes would hand the app a palette it never chose and make the
//    guard meaningless — the same reason the view resolver refuses to guess a
//    column it cannot find.
// ═══════════════════════════════════════════════════════════════════════════

import { toHex, contrast as contrastOf, luminance, type Oklch } from './oklch.js'
import {
  SPACE, RADIUS, TEXT, FONT, STATIC, LADDER, GREY_TINT, TONE_HUE, TONE_ALIAS,
  SERIES, SERIES_MAX, SERIES_MIN_LIGHTNESS_GAP, LEVELS, textScale, ROW, TOUCH_TARGET, TARGET_FLOOR, CONTROL,
} from './scales.js'
import type {
  Hue, ColourDecl, ThemeDecl, ThemeColors, ThemeDiagnostic, ThemeResult, ResolvedTheme,
} from './types.js'

/** Grounds a piece of text can land on. Every ink is checked against all of them. */
const GROUNDS = ['bg', 'surface', 'surface-2'] as const

/** Inks that carry meaning on their own, and therefore clear WCAG AA. */
const INKS = ['ink', 'ink-2', 'ink-3'] as const

const AA = 4.5

const KEYS = new Set([
  'scheme', 'primary', 'grey', 'flair', 'tint', 'contrast', 'density', 'radius', 'font', 'tones',
  'chart', 'text', 'shell',
])
const SHELL_KEYS = new Set([
  'bg', 'border', 'hover-bg', 'accent', 'accent-contrast', 'active-bg', 'text', 'text-muted', 'text-strong',
])

const hueOf = (h: Hue | ColourDecl, fallbackChroma: number) =>
  typeof h === 'number'
    ? { hue: h, chroma: fallbackChroma, l: undefined as number | undefined }
    : { hue: h.hue, chroma: h.chroma ?? fallbackChroma, l: 'l' in h ? h.l : undefined }

/** Push a lightness away from the page ground. Used only by `contrast: 'high'`. */
const away = (l: number, bg: number, factor: number) =>
  Math.min(0.99, Math.max(0.02, bg + (l - bg) * factor))

/**
 * How far to push ink away from the page ground.
 *
 * For `{ min }` the search is a plain climb: the ladder is monotone in the
 * factor, so the first factor that satisfies the weakest ink is the smallest
 * one that does — and pushing further than needed would darken text nobody
 * asked to darken.
 */
function resolveFactor(
  contrast: ThemeDecl['contrast'],
  scheme: 'light' | 'dark',
  tint: number,
  /* ⛔ PHẢI LÀ HUE THẬT CỦA THANG XÁM. Bản đầu dò trên hue 0, còn thang dựng
     trên hue của `grey` — độ sáng cảm nhận đổi theo sắc, nên phép dò về đích ở
     một màu khác màu sẽ ra. `{ min: 8 }` trả về 7,89:1: một điều kiện được báo
     là đạt trong khi nó không đạt, tức phép đo tự nói dối theo hướng có lợi. */
  greyHue: number,
  say: (s: ThemeDiagnostic['severity'], c: ThemeDiagnostic['code'], w: string, m: string) => void,
): number {
  if (contrast == null || contrast === 'normal') return 1
  if (contrast === 'high') return 1.25
  if (typeof contrast === 'number') return contrast

  const L = LADDER[scheme]
  const hex = (l: number, mult: number) => toHex({ l, c: tint * mult, h: greyHue }).hex
  const ground = hex(L.bg, GREY_TINT[scheme].bg)
  /* ⚠️ WHICH rung the requirement is about, not which colour it is. Aiming at
     the weakest by default is safe but blunt: an app that needs its SECONDARY
     text at 8:1 gets 11.4:1 there, because the faintest rung had to climb to 8
     first and dragged everything above it along. Naming the rung asks for the
     thing actually wanted. */
  const on = contrast.on ?? 'all'
  const rungs = on === 'all' ? INKS : [on]
  const weakest = (f: number) =>
    Math.min(...rungs.map((k) => contrastOf(
      hex(away(L[k], L.bg, f), GREY_TINT[scheme][k]), ground)))

  const CEILING = 1.6
  for (let f = 1; f <= CEILING; f += 0.01) {
    if (weakest(f) >= contrast.min) return f
  }
  say('warn', 'CONTRAST_UNREACHABLE', 'contrast.min',
    `${contrast.min}:1 on "${on}" is beyond what this ladder reaches — it tops out at `
    + `${weakest(CEILING).toFixed(2)}:1 before the ink runs out of room. Pushed as far as it goes.`)
  return CEILING
}

export function resolveTheme(decl: ThemeDecl): ThemeResult {
  const diagnostics: ThemeDiagnostic[] = []
  const say = (
    severity: ThemeDiagnostic['severity'],
    code: ThemeDiagnostic['code'],
    where: string,
    message: string,
  ) => diagnostics.push({ severity, code, where, message })

  for (const key of Object.keys(decl)) {
    if (!KEYS.has(key)) {
      say('error', 'UNKNOWN_KEY', key,
        `"${key}" is not in the theme vocabulary. Taking it and ignoring it would leave a `
        + `declaration that looks answered and a screen that is not. `
        + `Known keys: ${[...KEYS].join(', ')}.`)
    }
  }

  for (const key of Object.keys(decl.shell ?? {})) {
    if (!SHELL_KEYS.has(key)) {
      say('error', 'UNKNOWN_KEY', `shell.${key}`,
        `"${key}" is not an admin-shell colour. Known: ${[...SHELL_KEYS].join(', ')}.`)
    }
  }

  const scheme = decl.scheme ?? 'light'
  const L = LADDER[scheme]

  const tintEarly = decl.tint ?? 0.003
  const greyEarly = decl.grey != null
    ? (typeof decl.grey === 'number' ? decl.grey : decl.grey.hue)
    : hueOf(decl.primary, 0.172).hue

  /*
    ⭐ `contrast` NAY NHẬN BỐN DẠNG, VÀ DẠNG THỨ TƯ LÀ DẠNG ĐÚNG NHẤT.

      'normal' · 'high'  — hai nấc, và hai nấc là một thang giả: đo trên một app
                           thật thì `normal` cho ink-2 6,64:1 (dưới AAA) còn
                           `high` đẩy ink lên 20,97:1 — gần đen. Không có gì ở giữa.
      1.15               — hệ số, người dùng tự dò.
      { min: 8 }         — ⭐ APP KHAI ĐIỀU KIỆN, GÓI TÌM CÁCH ĐẠT. Đây là dạng
                           nên dùng: "8:1 vì cán bộ đọc chữ có dấu trên máy yếu,
                           ngoài trời" là một YÊU CẦU, còn hệ số 1,15 chỉ là con
                           số ai đó dò ra. Ghim yêu cầu thì thang vẫn tính ra;
                           ghim mã màu mới là ghim một nấc.
  */
  const factor = resolveFactor(decl.contrast, scheme, tintEarly, greyEarly, say)
  const tint = decl.tint ?? 0.003

  if (tint < 0 || tint > 0.02) {
    say('warn', 'OUT_OF_RANGE', 'tint',
      `tint ${tint} is outside 0–0.02. Past that the greys stop reading as greys — each rung is `
      + `tinted by its own multiple of this number, and ink carries seven times the page ground.`)
  }

  const primary = hueOf(decl.primary, 0.172)
  let saidClipped = false
  /**
   * `quiet` — the caller ASKED for as much colour as the gamut allows here.
   *
   * ⭐ Used only for tone grounds. A chip ground sits near white, and near white
   *    the gamut narrows sharply and unevenly by hue: the formula that is
   *    comfortable for red runs out of room for blue. Reporting that as a defect
   *    on every build teaches people to scroll past the warnings that matter.
   */
  const paint = (colour: Oklch, where: string, quiet = false) => {
    const { hex, clipped } = toHex(colour)
    if (clipped && !quiet && !saidClipped) {
      saidClipped = true
      say('warn', 'CHROMA_CLIPPED', where,
        `chroma ${colour.c} at lightness ${colour.l.toFixed(2)} is outside sRGB and was reduced to `
        + `fit. Hue and lightness are unchanged — the colour is duller than asked, not different.`)
    }
    return hex
  }

  const colors: ThemeColors = {}

  /* ⭐ The neutral ladder runs on its OWN hue — see `ThemeDecl.grey`. Defaulting
     to the action colour is what made cool-grey-with-warm-accent impossible. */
  const grey = decl.grey != null ? hueOf(decl.grey, tint) : { hue: primary.hue, chroma: tint }

  // ── Greys, each rung tinted by its own multiple of `tint` ────────────────
  for (const [name, mult] of Object.entries(GREY_TINT[scheme])) {
    const base = L[name as keyof typeof L] as number
    const l = (INKS as readonly string[]).includes(name) || name.startsWith('line')
      ? away(base, L.bg, factor)
      : base
    colors[name] = paint({ l, c: tint * mult, h: grey.hue }, name)
  }

  // ── The action colour, and the label that has to be read on it ───────────
  /* ⭐ Ghim được độ sáng — xem `ColourDecl`. Bảo đảm về đọc được KHÔNG đổi. */
  const primaryL = primary.l ?? L.accent
  colors.primary = paint({ l: primaryL, c: primary.chroma, h: primary.hue }, 'primary')
  colors['primary-bg'] = paint({ l: L.accentBg, c: primary.chroma * 0.093, h: primary.hue }, 'primary-bg')
  colors.steel = paint({ l: primaryL + 0.013, c: primary.chroma * 0.69, h: primary.hue }, 'steel')
  /*
    ⛔ HAI TOKEN NÀY TỪNG BIẾN MẤT, VÀ KHÔNG GÌ BÁO — thêm lại 29/8/2026.

      Một lượt sửa trước đó đổi tên biến `accent` thành `primary`; phép thay thế
      cho hai dòng `accent-hover` / `accent-press` KHÔNG KHỚP và im lặng bỏ qua,
      còn hai dòng gốc thì bị một phép thay thế khác cuốn đi. Kết quả: mọi theme
      phát ra KHÔNG có màu di chuột và không có màu đang nhấn, suốt nhiều bản.

      Không phép thử nào thấy, vì phép thử đối chiếu những token CÓ mặt chứ chưa
      bao giờ hỏi những token PHẢI có. Nó chỉ lộ ra khi ngữ pháp thành phần bắt
      đầu dùng tới chúng và chốt "mọi var phải là token thật" kêu lên.

    ⚠️ Một nút không có trạng thái di chuột không phải chuyện thẩm mỹ: người dùng
       chuột mất tín hiệu duy nhất cho biết thứ dưới con trỏ là bấm được.
  */
  colors['accent-hover'] = paint({ l: primaryL + 0.07, c: primary.chroma, h: primary.hue }, 'accent-hover')
  colors['accent-press'] = paint({ l: primaryL - 0.05, c: primary.chroma, h: primary.hue }, 'accent-press')
  colors.focus = colors.primary

  /*
   * ⛔ THE HOVER WASH — AND THE DEFECT IT REPLACES, REPORTED BY A PERSON LOOKING
   *    AT A SCREEN.
   *
   *    Six rules in the component grammar painted hover with `--surface-2`,
   *    which is a LADDER RUNG — an absolute lightness. A state wash is
   *    RELATIVE: it has to move away from whatever sits underneath it, and
   *    `surface-2` cannot, because it does not know what is underneath.
   *
   *    Measured on the house theme, and it was wrong three different ways at
   *    once:
   *
   *      light, on a card  #ffffff → #fafbfc   ΔL 1.4% — INVISIBLE
   *      light, on the page #f5f6f8 → #fafbfc   LIGHTER than the ground, so
   *                                             hovering flashed the row WHITE
   *      dark,  on a card  #202122 → #1b1c1d   DARKER
   *
   *    So the direction was not even consistent between the two schemes, and on
   *    the page ground it went the wrong way in the scheme most people use. The
   *    report was "hovering a button or a table turns everything white", and
   *    that is exactly what the second line says.
   *
   * ⭐ THE FIX IS THE SAME FORMULA IN BOTH SCHEMES: wash toward the INK.
   *    In light the ink is dark, so hover darkens. In dark the ink is near
   *    white, so hover lightens. One rule, no scheme branch, and the direction
   *    is right by construction rather than by two tables that can drift apart.
   *
   * ⚠️ Translucent ON PURPOSE. An opaque hover REPLACES the ground, so hovering
   *    a selected row erases the selection colour. A wash composites over
   *    whatever is beneath — selected, striped, tinted — and stays visible on
   *    all of them without a rule per combination.
   */
  const wash = (alpha: number, name: string) => {
    const n = parseInt(colors.ink.replace('#', ''), 16)
    return `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${alpha})`
  }
  /* Dark grounds need more alpha for the same apparent step: the ladder leaves
     less room above a dark surface than below a light one. */
  const HOVER_A = scheme === 'dark' ? 0.09 : 0.05
  const PRESS_A = scheme === 'dark' ? 0.16 : 0.10
  colors.hover = wash(HOVER_A, 'hover')
  colors.press = wash(PRESS_A, 'press')

  /* ⭐ Chosen by measurement, not by scheme. "Dark theme → white label" is the
     assumption that puts white text on a yellow primary button. */
  const pale = paint({ l: 0.99, c: 0.004, h: primary.hue }, 'primary-contrast')
  const deep = paint({ l: 0.2, c: 0.02, h: primary.hue }, 'primary-contrast')
  const onPrimary = contrastOf(pale, colors.primary) >= contrastOf(deep, colors.primary) ? pale : deep
  colors['primary-contrast'] = onPrimary
  const primaryRatio = contrastOf(onPrimary, colors.primary)
  if (primaryRatio < AA) {
    say('error', 'PRIMARY_UNREADABLE', 'primary',
      `no label reaches WCAG AA on this primary — the best available is ${primaryRatio.toFixed(2)}:1 `
      + `and it needs ${AA}:1. Lower the chroma, or move the hue out of yellow-green where sRGB `
      + `runs out of dark room.`)
  }

  // ── Flair: identity only. Never carries meaning, never carries text ──────
  const flair = (decl.flair ?? []).map((h, i) => {
    const f = hueOf(h, 0.15)
    const l = typeof h === 'object' && h.l != null ? h.l : scheme === 'light' ? 0.755 : 0.7
    const hex = paint({ l, c: f.chroma, h: f.hue }, `flair[${i}]`)
    colors[i === 0 ? 'accent' : `accent-${i + 1}`] = hex
    return hex
  })
  if (flair.length >= 2) {
    colors['gradient-brand'] = `linear-gradient(135deg, ${colors.primary} 0%, ${flair[0]} 55%, ${flair[1]} 100%)`
  }

  // ── Tones: the app picks the hue, the engine keeps the ladder ────────────
  const tones: Record<string, { hue: number; chroma: number }> = {}
  for (const [name, base] of Object.entries(TONE_HUE)) {
    const override = decl.tones?.[name as keyof NonNullable<ThemeDecl['tones']>]
    tones[name] = override ? hueOf(override, base.chroma) : base
  }

  for (const [name, t] of Object.entries(tones)) {
    const ground = paint({ l: L.toneGround, c: t.chroma * 0.16, h: t.hue }, `tones.${name}`, true)
    const ink = paint({ l: away(L.toneInk, L.bg, factor), c: t.chroma, h: t.hue }, `tones.${name}`)
    colors[`tone-${name}`] = ink
    colors[`tone-${name}-bg`] = ground
    // The names the shipped stylesheets already use. Alias, one direction.
    const alias = TONE_ALIAS[name]
    if (alias) {
      colors[alias] = ink
      colors[`${alias}-bg`] = ground
    }
    const ratio = contrastOf(ink, ground)
    if (ratio < AA) {
      say('error', 'CONTRAST_FAIL', `tones.${name}`,
        `the "${name}" badge is ${ratio.toFixed(2)}:1 on its own ground, needs ${AA}:1. A state `
        + `badge is the one place a user reads a single word and acts on it.`)
    }
  }

  /* ⛔ Two tones a user cannot tell apart is a defect of MEANING, not of taste.
     `done` and `doing` in the same green makes a work queue unreadable, and no
     contrast ratio fixes it — hue distance is the only thing that does. */
  const named = Object.entries(tones).filter(([n]) => n !== 'plain')
  for (let i = 0; i < named.length; i++) {
    for (let j = i + 1; j < named.length; j++) {
      const [a, ta] = named[i]
      const [b, tb] = named[j]
      const raw = Math.abs(ta.hue - tb.hue) % 360
      const gap = Math.min(raw, 360 - raw)
      if (gap < 20) {
        say('warn', 'TONE_COLLISION', `tones.${a}/${b}`,
          `"${a}" and "${b}" are ${gap.toFixed(0)}° apart — close enough that the two badges read as `
          + `the same state. Tones carry meaning; keep them at least 20° apart.`)
      }
    }
  }

  /* ⛔ THE ACTION COLOUR AGAINST THE STATES — a check that did not exist, and
     the case that found it. An app declared its identity red as `primary`; the
     default `stop` tone is hue 28.8°, and the flag red measured hue 28.8° too.
     Zero degrees apart: the button you press and the badge that says something
     went wrong, the same red, and `resolveTheme` returned `ok: true` with
     nothing to say — because the collision loop above only ever compared tones
     to each other. */
  for (const [name, t] of named) {
    const raw = Math.abs(primary.hue - t.hue) % 360
    const gap = Math.min(raw, 360 - raw)
    if (gap < 20) {
      say('warn', 'PRIMARY_TONE_COLLISION', `primary/${name}`,
        `the action colour and the "${name}" state are ${gap.toFixed(0)}° apart. A button and a `
        + `badge differ in shape and place, so this is reportable rather than wrong — but if the `
        + `identity colour is not deliberate here, one of the two is saying the wrong thing.`)
    }
  }

  // ── Chart colour ─────────────────────────────────────────────────────────
  const wantSeries = decl.chart?.series ?? 6
  if (wantSeries > SERIES_MAX) {
    say('warn', 'SERIES_TOO_MANY', 'chart.series',
      `${wantSeries} categories asked for; past ${SERIES_MAX} the reader is matching swatches to a `
      + `legend rather than reading a chart. No palette fixes that — group the tail into "other".`)
  }
  const S = SERIES[scheme]

  /*
    ⭐ ARCS THE LADDER MUST WALK AROUND — `chart.avoid`.

      A brand colour is not a data series. The first app to use the palette had
      its identity red land on `series-1`, so it kept its own chart colours —
      the exact thing this package exists to delete.

    ⚠️ The hues are distributed across what REMAINS after the reserved arcs are
       taken out, not simply nudged past them. Nudging moves a collision; with
       six series the wheel gets walked anyway and the reserved hue returns at
       position four.
  */
  const avoid = (decl.chart?.avoid ?? []).map((a) => ({
    from: ((a.from % 360) + 360) % 360,
    to: ((a.to % 360) + 360) % 360,
    /* ⚠️ Width measured BEFORE normalising, so `{from: 0, to: 360}` stays a full
       circle instead of collapsing to a single degree. Without this the
       whole-wheel case slips through and the caller gets a palette back with no
       warning that their reservation was impossible. */
    full: Math.abs(a.to - a.from) >= 360,
  }))
  const blocked = (h: number) =>
    avoid.some((a) => a.full
      || (a.from <= a.to ? h >= a.from && h <= a.to : h >= a.from || h <= a.to))

  /* Walk the wheel in fine steps and keep only what is allowed; then pick
     `wantSeries` evenly spaced positions out of that. */
  const allowed: number[] = []
  for (let h = 0; h < 360; h += 0.5) if (!blocked((primary.hue + h) % 360)) allowed.push((primary.hue + h) % 360)
  if (allowed.length === 0) {
    say('warn', 'SERIES_INDISTINCT', 'chart.avoid',
      'the reserved arcs cover the whole wheel, so no series hue is left. Ignoring them.')
  }
  const wheel = allowed.length ? allowed : Array.from({ length: 720 }, (_, i) => (primary.hue + i * 0.5) % 360)

  const series: string[] = []
  for (let i = 0; i < wantSeries; i++) {
    /* Rotate hue, and ALTERNATE lightness. Adjacent series then differ twice
       over, and the second difference is the one that survives colour blindness. */
    const hue = wheel[Math.round((i * wheel.length) / Math.max(wantSeries, 3)) % wheel.length]
    series.push(paint({ l: i % 2 ? S.hi : S.lo, c: S.chroma, h: hue }, `series[${i}]`, true))
  }
  for (let i = 1; i < series.length; i++) {
    const gap = Math.abs(luminance(series[i]) - luminance(series[i - 1]))
    if (gap < SERIES_MIN_LIGHTNESS_GAP * 0.35) {
      say('warn', 'SERIES_INDISTINCT', `series[${i - 1}/${i}]`,
        `series ${i} and ${i + 1} are separable by hue alone. Roughly one man in twelve cannot use `
        + `that difference, and nothing on the chart says so.`)
    }
  }

  const wantLevels = decl.chart?.levels ?? 5
  const V = LEVELS[scheme]
  const levelHue = decl.chart?.levelHue ?? primary.hue
  const levels = Array.from({ length: wantLevels }, (_, i) => {
    const t = wantLevels === 1 ? 0 : i / (wantLevels - 1)
    return paint({ l: V.from + (V.to - V.from) * t, c: V.chroma, h: levelHue }, `levels[${i}]`, true)
  })

  // ── Every ink against every ground it can land on ────────────────────────
  for (const ink of INKS) {
    for (const ground of GROUNDS) {
      const ratio = contrastOf(colors[ink], colors[ground])
      if (ratio < AA) {
        say('error', 'CONTRAST_FAIL', ink,
          `${ink} on ${ground} is ${ratio.toFixed(2)}:1, needs ${AA}:1.`)
      }
    }
  }

  const theme: ResolvedTheme = {
    scheme,
    colors,
    density: decl.density ?? 'cosy',
    space: SPACE[decl.density ?? 'cosy'],
    row: { ...ROW[decl.density ?? 'cosy'] },
    controlHeight: CONTROL[decl.density ?? 'cosy'],
    targetFloor: TARGET_FLOOR,
    touchTarget: TOUCH_TARGET,
    radius: RADIUS[decl.radius ?? 'soft'],
    text: textScale(decl.text?.base),
    series,
    levels,
    font: { sans: decl.font?.sans ?? FONT.sans, mono: decl.font?.mono ?? FONT.mono },
    static: { ...STATIC },
    shell: Object.fromEntries(Object.entries(decl.shell ?? {}).filter(([, v]) => v != null)) as Record<string, string>,
  }

  return { theme, diagnostics, ok: !diagnostics.some((d) => d.severity === 'error') }
}

/** One block a build step or a start-up can print. */
export function formatThemeDiagnostics(list: ThemeDiagnostic[]): string {
  if (!list.length) return ''
  return list
    .map((d) => `${d.severity === 'error' ? '⛔' : '⚠️ '} [${d.code}] ${d.where}\n   ${d.message}`)
    .join('\n')
}
