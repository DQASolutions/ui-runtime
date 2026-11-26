// ONE FILE, DROP IT IN, IT LOOKS RIGHT.
//
// ═══════════════════════════════════════════════════════════════════════════
// ⭐ WHAT WAS MISSING FROM A "COMPLETE" GRAMMAR
//
//   The grammar answered every element in every state — and an app still could
//   not simply use it. Adopting meant four calls, three files and an assembly
//   order to get wrong; and bare `<table>`, `<button>`, `<input>` still looked
//   like browser defaults until somebody remembered to add a class.
//
//   A kit is not a set of parts. It is the thing you drop in, plug your colour
//   into, and get a coherent product — with room to override anything, and no
//   obligation to override anything.
//
// ⭐ ZERO-SPECIFICITY DEFAULTS — the technique that makes "override if you want"
//    true rather than merely offered.
//
//   Every element default is written `:where(button)`, not `button`. `:where()`
//   contributes NOTHING to specificity, so any rule an application writes —
//   even a bare element selector — wins without `!important` and without
//   counting classes. The kit sets the floor; it never fights the app.
//
//   ⚠️ Class rules (`.fos-btn`) keep their normal weight on purpose: those are
//      opted INTO. Something you asked for should not be overridden by accident.
//
// ⛔ AND THE DEFECT THIS PREVENTS, WHICH IS NOT HYPOTHETICAL
//
//   The application this was built for had `.btn, button { background: red }` in
//   its own stylesheet. A bare `<button>` was therefore the loudest thing on any
//   page, 33 screens became a wall of red nobody chose, and a build check had to
//   be written to count them. A base layer exists so nobody has to invent one,
//   and a quiet default is the whole point of having one.
// ═══════════════════════════════════════════════════════════════════════════

import { emitCss, emitTypeUtilities, type EmitOptions } from '../tokens/emit.js'
import type { ResolvedTheme, Density } from '../tokens/types.js'
import { emitComponentCss } from './component-css.js'

const RULE = (selector: string, body: Record<string, string>) =>
  [`${selector} {`, ...Object.entries(body).map(([k, v]) => `  ${k}: ${v};`), '}'].join('\n')

/**
 * Element defaults, so semantic HTML is already right.
 *
 * ⚠️ Everything here is `:where(...)`. An app overrides any of it with a plain
 *    selector and never has to think about specificity.
 */
export function emitBaseCss(prefix = 'fos'): string {
  const p = prefix
  const v = (n: string) => `var(--${p}-${n})`
  const out = ['/* base — element defaults at ZERO specificity: override freely. */']
  const w = (sel: string, body: Record<string, string>) => out.push(RULE(`:where(${sel})`, body))

  w('*, *::before, *::after', { 'box-sizing': 'border-box' })
  w('html', { '-webkit-text-size-adjust': '100%' })
  w('body', {
    margin: '0',
    background: v('bg'),
    color: v('ink'),
    font: `var(--${p}-t-body-weight) var(--${p}-t-body)/var(--${p}-t-body-line) var(--${p}-font)`,
    'letter-spacing': v('t-body-tracking'),
    '-webkit-font-smoothing': 'antialiased',
  })
  out.push('', '/* headings take the ladder; nothing is left at a browser default */')
  for (const [tag, step] of [['h1', 'h1'], ['h2', 'h2'], ['h3', 'h3'], ['h4', 'body-lg']] as const) {
    w(tag, {
      margin: '0',
      font: `var(--${p}-t-${step}-weight) var(--${p}-t-${step})/var(--${p}-t-${step}-line) var(--${p}-font)`,
      'letter-spacing': v(`t-${step}-tracking`),
      color: v('ink'),
    })
  }
  w('p, ul, ol, dl', { margin: '0' })
  w('ul, ol', { 'padding-left': v('s5') })
  w('a', { color: v('primary'), 'text-underline-offset': '2px' })
  w('code, kbd, samp, pre', { 'font-family': v('mono'), 'font-size': '0.92em' })
  w('hr', { border: '0', 'border-top': `1px solid ${v('line')}`, margin: '0' })
  w('img, svg, video', { 'max-width': '100%' })

  out.push('', '/* ⛔ a bare control must be QUIET. See the header for what happens otherwise. */')
  w('button', {
    font: 'inherit',
    color: v('ink'),
    background: v('surface'),
    border: `1px solid ${v('line')}`,
    'border-radius': v('r'),
    'min-height': v('control-h'),
    padding: `0 ${v('s4')}`,
    cursor: 'pointer',
  })
  w('input, select, textarea', {
    font: 'inherit',
    color: v('ink'),
    background: v('surface'),
    border: `1px solid ${v('line')}`,
    'border-radius': v('r'),
    'min-height': v('control-h'),
    padding: `0 ${v('s3')}`,
  })
  w('textarea', { padding: v('s3'), 'min-height': v('s7') })
  w('label', {
    font: `500 var(--${p}-t-caption)/var(--${p}-t-caption-line) var(--${p}-font)`,
    color: v('ink-2'),
  })
  w(':focus-visible', { outline: `2px solid ${v('focus')}`, 'outline-offset': '2px' })

  out.push('', '/* ⭐ tables read right with no class at all — the commonest surface in an')
  out.push(' * operational product should not be the one that needs remembering. */')
  w('table', { width: '100%', 'border-collapse': 'collapse' })
  w('th', {
    'text-align': 'left',
    padding: `${v('cell-y')} ${v('cell-x')}`,
    height: v('row-h'),
    'border-bottom': `1px solid ${v('line')}`,
    font: `500 var(--${p}-t-meta)/var(--${p}-t-meta-line) var(--${p}-font)`,
    color: v('ink-3'),
    'white-space': 'nowrap',
  })
  w('td', {
    padding: `${v('cell-y')} ${v('cell-x')}`,
    height: v('row-h'),
    'border-bottom': `1px solid ${v('line-2')}`,
    /* ⚠️ `middle`, for the reason spelled out in the component layer: a cell
       that declares a row height and then top-aligns inside it leaves slack
       under every line. The base layer had it too. */
    'vertical-align': 'middle',
    /* ⚠️ Stated, not inherited. A `th[scope="row"]` beside it has to UNDO the
       column header's font, so the only way the pair provably agrees is for
       both to say it. Inheriting also drifts the moment a table sits inside
       something that sets its own type. */
    font: `var(--${p}-t-body-weight) var(--${p}-t-body)/var(--${p}-t-body-line) var(--${p}-font)`,
  })
  out.push(' /* ⛔ FIXED IN 0.16.0 — PAST, NOT PRESENT. The rule below is the fix.')
  out.push('  * The base layer had the same `th`/`td` swap the component layer had:')
  out.push('  * `rowHeaderKey` makes one cell of every row a `th`, and a bare table')
  out.push('  * gave that cell the COLUMN HEADER\'s size, colour and rule.')
  out.push('  * Weight is the one thing it keeps — it names the record. */')
  w('th[scope="row"]', {
    'white-space': 'normal',
    'vertical-align': 'middle',
    'border-bottom': `1px solid ${v('line-2')}`,
    /* ⛔ The SHORTHAND, then the weight — not `font: 500 ...`. The one
       difference a row header is allowed is its weight, and baking it into the
       shorthand buries it among four properties that must agree, where no
       check can tell the intended difference from the three accidents. */
    font: `var(--${p}-t-body-weight) var(--${p}-t-body)/var(--${p}-t-body-line) var(--${p}-font)`,
    'font-weight': '500',
    color: v('ink'),
  })
  w('tbody tr:hover td, tbody tr:hover th', {
    'background-image': `linear-gradient(var(--${p}-hover), var(--${p}-hover))`,
  })

  out.push('', '/* someone who turned motion off meant it */')
  out.push('@media (prefers-reduced-motion: reduce) {')
  out.push('  :where(*) { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }')
  out.push('}')
  return out.join('\n') + '\n'
}

/**
 * The mould — page frame, rhythm, and the few layouts every screen repeats.
 *
 * ⚠️ Deliberately small. A kit that also owns page composition stops being a kit
 *    and becomes a framework nobody can build an unusual screen in. What is here
 *    is the shape an operational product repeats on every screen: a page with a
 *    header, sections at one rhythm, a form that does not step, a table that
 *    scrolls sideways instead of breaking the page.
 */
export function emitLayoutCss(prefix = 'fos'): string {
  const p = prefix
  const v = (n: string) => `var(--${p}-${n})`
  const out = ['/* layout — the mould a screen is poured into */']
  const r = (sel: string, body: Record<string, string>) => out.push(RULE(sel, body))

  r(`.${p}-app`, { display: 'grid', 'grid-template-columns': 'auto 1fr', 'min-height': '100vh' })
  /* ⛔ THE RAIL STAYS ON SCREEN. Stretched to the page's height (the grid's
     default) it scrolled away with a long page: the brand and every link went
     off the top, and what was left in view was an empty strip with the
     account at its foot — seen in a reference app 27/9/2026, "menu trái bị kéo
     giãn, nhiều khi bị trống". Pinned to the viewport's height instead, it
     scrolls on its own when its links outgrow the screen. */
  r(`.${p}-rail`, {
    display: 'flex', 'flex-direction': 'column', gap: v('s1'),
    padding: v('s3'), 'border-right': `1px solid ${v('line')}`,
    background: v('surface'), 'min-width': v('s7'),
    position: 'sticky', top: '0', height: '100vh', 'overflow-y': 'auto', 'box-sizing': 'border-box',
  })
  r(`.${p}-main`, { 'min-width': '0', padding: v('s6'), display: 'grid', gap: v('s6'), 'align-content': 'start' })
  out.push('', '/* one rhythm between sections, so no screen invents its own */')
  r(`.${p}-page-head`, { display: 'grid', gap: v('s2') })
  r(`.${p}-page-head .${p}-actions`, { display: 'flex', gap: v('s3'), 'flex-wrap': 'wrap' })
  r(`.${p}-section`, { display: 'grid', gap: v('s4'), 'align-content': 'start' })
  out.push('', '/* ⭐ a form is one column of equal rows — a grid of mixed widths is how a')
  out.push(' * form starts looking like a spreadsheet nobody can scan. */')
  r(`.${p}-form`, { display: 'grid', gap: v('s5'), 'max-width': '42rem' })
  r(`.${p}-form-actions`, {
    display: 'flex', 'flex-wrap': 'wrap', gap: v('s3'), 'justify-content': 'flex-end',
    'padding-top': v('s4'), 'border-top': `1px solid ${v('line-2')}`,
  })
  out.push('', '/* ⭐ A NOTE THAT BELONGS TO THE ACTION ROW, AND RE-ALIGNS WHEN THE ROW')
  out.push(' * IS EMPTY. Proposed as `handoff` — "the process has not stopped, here is')
  out.push(' * who is next" — which is a WORKFLOW word, not a shape. The shape is')
  out.push(' * general and the shape is what a kernel may carry: a note sits beside the')
  out.push(' * buttons and is a caption FOR them, so it goes right; with no buttons it')
  out.push(' * is a sentence of its own, so it goes left.')
  out.push(' * ⭐ Worth taking for the sibling rule alone: its alignment depends on what')
  out.push(' * is NEXT TO IT, which no single screen can state and only a grammar can.')
  out.push(' * ⚠️ Layout, not an element — the type comes from `.fos-note`, the position')
  out.push(' * from here, and what is left is arrangement. Same ruling as `badge-group`. */')
  r(`.${p}-actions-note`, { 'text-align': 'right', 'margin-left': 'auto' })
  r(`.${p}-form-actions:empty ~ .${p}-actions-note, .${p}-actions:empty ~ .${p}-actions-note`, {
    'text-align': 'left', 'margin-left': '0',
  })
  out.push('', '/* ⭐ WHY A BUTTON IS LOCKED — UNDER THE ROW, ONE LINE PER BUTTON. Added 27/9/2026.')
  out.push(' * Each reason standing beside its own button squeezed words BETWEEN the')
  out.push(' * buttons ("[Lưu] Chưa có thay đổi… [Submit] Còn thiếu…"); one run-on caption')
  out.push(' * after the row was not better. The user: "các text báo trạng thái cho các')
  out.push(' * button nên hiển thị phía dưới, nhiều text thì show lần lượt theo cột".')
  out.push(' * ⚠️ Layout only — each line is a `.fos-hint`; what is added is where it goes:')
  out.push(' * the row wraps only when it carries reasons, and the list takes a line of its')
  out.push(' * own; in a bar whose buttons sit right (a dialog or form foot, a page head)')
  out.push(' * the lines sit right under them. */')
  r(`.${p}-actions--noted`, { 'flex-wrap': 'wrap' })
  r(`.${p}-actions-why`, {
    'flex-basis': '100%', margin: '0', padding: '0', 'list-style': 'none',
    display: 'grid', gap: v('s1'),
  })
  r(`.${p}-form-actions .${p}-actions, .${p}-page-head .${p}-actions--noted`, { 'justify-content': 'flex-end' })
  r(`.${p}-form-actions .${p}-actions-why, .${p}-page-head .${p}-actions-why`, { 'text-align': 'right' })
  out.push('', '/* ⛔ a wide table scrolls INSIDE its own box. A page that scrolls sideways')
  out.push(' * takes the navigation off screen with it. */')
  r(`.${p}-table-wrap`, {
    'overflow-x': 'auto', border: `1px solid ${v('line')}`,
    'border-radius': v('r-lg'), background: v('surface'),
  })
  /* ⚠️ Was an ELEMENT until the generality gate looked at it: three flexbox
     declarations and no states of its own. The need is real — a record does
     sometimes carry two states — but the answer is a row, and a row is layout. */
  r(`.${p}-badge-group`, { display: 'inline-flex', 'align-items': 'center', gap: v('s3') })
  r(`.${p}-grid`, {
    display: 'grid', gap: v('s4'),
    'grid-template-columns': 'repeat(auto-fill, minmax(16rem, 1fr))',
  })
  r(`.${p}-backdrop`, {
    position: 'fixed', inset: '0', display: 'grid', 'place-items': 'center',
    padding: v('s5'), background: 'rgb(0 0 0 / 45%)',
  })
  out.push('', '/* a narrow screen drops the rail rather than squeezing the work */')
  out.push('@media (max-width: 52rem) {')
  out.push(`  .${p}-app { grid-template-columns: 1fr; }`)
  out.push(`  .${p}-rail { border-right: 0; border-bottom: 1px solid ${v('line')}; position: static; height: auto; overflow-y: visible; }`)
  out.push(`  .${p}-main { padding: ${v('s4')}; }`)
  out.push('}')
  return out.join('\n') + '\n'
}

export interface StylesheetOptions extends EmitOptions {
  /** Density blocks to emit alongside the default — see `emitCss`. */
  densities?: Density[]
  /** Leave out the element defaults if the app already has its own reset. */
  base?: boolean
  /** Leave out the page frame if the app composes its own layout. */
  layout?: boolean
}

/**
 * The whole kit, in cascade order, from one call.
 *
 *     writeFileSync('ui-kit.css', emitStylesheet(theme))
 *
 * Order matters and is not the caller's problem: base (zero specificity) →
 * tokens → type → components → layout. An application's own stylesheet loads
 * after this one and wins wherever it says anything.
 */
export function emitStylesheet(theme: ResolvedTheme, options: StylesheetOptions = {}): string {
  const p = options.prefix ?? 'fos'
  const { base = true, layout = true, ...emit } = options
  return [
    '/* @dqa-ai-solutions/ui-runtime — the whole kit. Generated; edit the theme, not this file.',
    ' * Load BEFORE your own stylesheet. Element defaults are zero-specificity,',
    ' * so anything you write wins without !important. */',
    '',
    emitCss(theme, { ...emit, prefix: p }),
    base ? emitBaseCss(p) : '',
    emitTypeUtilities(theme, p),
    emitComponentCss({ prefix: p }),
    layout ? emitLayoutCss(p) : '',
  ].filter(Boolean).join('\n')
}
