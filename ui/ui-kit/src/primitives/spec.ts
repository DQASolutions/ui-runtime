// THE GRAMMAR — what an element looks like GIVEN WHERE IT STANDS.
//
// ═══════════════════════════════════════════════════════════════════════════
// ⛔ THE GAP THIS FILLS, AND WHY TOKENS ALONE DID NOT
//
//   A theme answers "what colour is our ink" and "how tall is a row". It does
//   not answer the question every screen actually asks:
//
//       this button is inside a table row — how big is it, and how loud?
//       this text is a form label — which step, which weight, which ink?
//       this tab sits inside a card, not at the top of the page — same or not?
//
//   With no answer in the package, each screen answers for itself. Measured on
//   the first app to adopt the tokens fully: **263 hand-written paddings**, 13
//   button variants, and exactly 2 rules governing `<th>`. Its colours were
//   correct and its contrast measured — and it still read as assembled rather
//   than designed, because the same element in the same place kept getting
//   different answers.
//
// ⭐ THE RULE, STATED AS A FUNCTION
//
//       same element · same surface · same role  →  the same spec, always
//
//   Not a guideline anyone has to remember. A lookup. Two screens cannot drift
//   because neither of them decides.
//
// ═══════════════════════════════════════════════════════════════════════════
// ⚠️ WHAT THIS IS **NOT** ALLOWED TO BE
//
//   This is CRAFT, not BRAND. It says a row-level button is smaller and quieter
//   than a page CTA — true of every serious application ever built. It never
//   says which red, which font, how round, how dense: those are the app's, and
//   they arrive through tokens.
//
//   The line is enforceable and enforced: everything here resolves to a token
//   NAME. `component-css.ts` emits no literal colour and no literal size, and a
//   test fails the build if one appears.
// ═══════════════════════════════════════════════════════════════════════════

import type { ActionTier } from './action.js'

/** Where an element stands. Position, not appearance. */
export type Surface = 'page' | 'dialog' | 'form' | 'table' | 'rail' | 'card'

/** A token reference — never a value. */
export type Token = string

const t = (name: string): Token => `var(--fos-${name})`

// ── Text ──────────────────────────────────────────────────────────────────

/**
 * Every job text does. Naming the JOB, never the size.
 *
 * ⚠️ `label` and `hint` are different roles even though a lazy system would
 *    render both as small grey text. A label names a field and is read before
 *    the answer; a hint qualifies it and is read only when the answer is
 *    unclear. Giving them the same weight makes the form one flat wall.
 */
export type TextRole =
  | 'page-title' | 'section-title' | 'card-title' | 'lead' | 'body'
  | 'label' | 'hint' | 'error'
  | 'table-header' | 'table-cell' | 'table-cell-sub'
  | 'badge' | 'empty-title' | 'empty-body' | 'rail-item' | 'tab'
  | 'note' | 'delta'

export interface TextSpec {
  /** Type step — the class from `emitTypeUtilities`, all four numbers. */
  step: string
  ink: Token
  /** Overrides the step's weight when the ROLE needs more emphasis than the size. */
  weight?: number
  numeric?: boolean
}

const TEXT: Record<TextRole, TextSpec> = {
  'page-title': { step: 'h1', ink: t('ink') },
  'section-title': { step: 'h3', ink: t('ink') },
  'card-title': { step: 'body-lg', ink: t('ink'), weight: 600 },
  lead: { step: 'body-lg', ink: t('ink-2') },
  body: { step: 'body', ink: t('ink') },

  /* ⭐ A label is weight, not size. Making it bigger competes with the value it
     names; making it heavier lets the eye find it and move on. */
  label: { step: 'caption', ink: t('ink-2'), weight: 500 },
  hint: { step: 'caption', ink: t('ink-3') },
  error: { step: 'caption', ink: t('tone-stop'), weight: 500 },

  /* ⚠️ A column head is a LABEL for a column, so it follows `label` — one step
     below the cells it heads. A header at cell size competes with the data. */
  'table-header': { step: 'meta', ink: t('ink-3'), weight: 500 },
  /* ⛔ `body`, and an earlier cut said `body-sm` — a step this package does not
     have. The ladder is micro · meta · caption · body · body-lg · h3 · h2 · h1;
     `body-sm` was borrowed from memory of another system. Table data is the
     thing being read, so it takes the reading size and the header steps DOWN. */
  'table-cell': { step: 'body', ink: t('ink') },
  'table-cell-sub': { step: 'meta', ink: t('ink-3') },

  /**
   * ⭐ WHY this value says what it says — the authority behind it.
   *
   *   A TEXT ROLE, not an element, and the application that needed it argued
   *   that correctly: 69 screens carried one, and every one of them was four
   *   declarations with no states. It sits beside `hint` and `error` because it
   *   is the same kind of thing — a sentence qualifying a value.
   *
   *   Matches `notes` in the view contract, so the words the ontology declares
   *   have a shape waiting for them.
   */
  note: { step: 'caption', ink: t('ink-3') },

  /**
   * A signed difference — and it is text, not a box.
   *
   * ⛔ Shipped as an ELEMENT once and moved here on the application's argument,
   *    which held up better than the case for keeping it: three declarations, no states of
   *    its own. And the rule it carries — THE SIGN CARRIES THE MEANING, the
   *    colour only echoes — is a rule about text. Beside the other text roles it
   *    sits with the roles under the same constraint, instead of alone in a box.
   */
  delta: { step: 'body', ink: t('ink'), weight: 500, numeric: true },

  badge: { step: 'micro', ink: t('ink'), weight: 500 },
  'empty-title': { step: 'body-lg', ink: t('ink'), weight: 600 },
  'empty-body': { step: 'body', ink: t('ink-2') },
  'rail-item': { step: 'body', ink: t('ink-2') },
  tab: { step: 'body', ink: t('ink-2'), weight: 500 },
}

export const textSpec = (role: TextRole): TextSpec => TEXT[role]

// ── Button ────────────────────────────────────────────────────────────────

export interface ButtonSpec {
  tier: ActionTier
  /** Token for the control's height. */
  height: Token
  padX: Token
  gap: Token
  text: TextRole
  background: Token
  ink: Token
  border: Token | null
}

/**
 * ⛔ THE ONLY PLACE A CONTROL MAY BE SMALLER THAN THE TOUCH TARGET.
 *
 *   A button inside a table row cannot be 44px tall — the row is not that tall,
 *   and stretching the row to fit turns a dense grid into a list. WCAG 2.2's
 *   2.5.8 sets the floor at 24px for exactly this case, and that floor is
 *   honoured here rather than quietly ignored.
 *
 *   Everywhere else, the full target applies. This is one exception with one
 *   reason, not a licence.
 */
const HEIGHT: Record<Surface, Token> = {
  page: t('touch'),
  dialog: t('touch'),
  form: t('touch'),
  card: t('touch'),
  rail: t('touch'),
  table: t('row-h'),
}

const PAINT: Record<ActionTier, { background: Token; ink: Token; border: Token | null }> = {
  key: { background: t('primary'), ink: t('primary-contrast'), border: null },
  normal: { background: t('surface'), ink: t('ink'), border: t('line') },
  quiet: { background: 'transparent', ink: t('ink-2'), border: null },
  /* Outlined, never filled — see the note beside the CSS rule. */
  danger: { background: 'transparent', ink: t('tone-stop'), border: t('tone-stop') },
}

export function buttonSpec(where: { surface: Surface; tier: ActionTier }): ButtonSpec {
  const inTable = where.surface === 'table'
  return {
    tier: where.tier,
    height: HEIGHT[where.surface],
    /* ⚠️ Padding follows the surface, not the tier. A quiet button and a key
       button side by side must have the same box, or the row of actions steps. */
    padX: inTable ? t('s3') : t('s5'),
    gap: t('s2'),
    text: inTable ? 'table-cell' : 'body',
    ...PAINT[where.tier],
  }
}

// ── Field ─────────────────────────────────────────────────────────────────

export interface FieldSpec {
  height: Token
  padX: Token
  radius: Token
  background: Token
  ink: Token
  border: Token
  label: TextRole
  hint: TextRole
  error: TextRole
}

/**
 * ⚠️ An input inside a TABLE (inline editing) keeps the row's height; anywhere
 *    else it takes the full target. Same rule as a button, same one reason.
 */
export const fieldSpec = (surface: Surface): FieldSpec => ({
  height: HEIGHT[surface],
  padX: surface === 'table' ? t('s2') : t('s3'),
  radius: t('r'),
  background: t('surface'),
  ink: t('ink'),
  border: t('line'),
  label: 'label',
  hint: 'hint',
  error: 'error',
})

// ── Tab ───────────────────────────────────────────────────────────────────

export interface TabSpec {
  height: Token
  padX: Token
  text: TextRole
  ink: Token
  activeInk: Token
  /** How the current tab is marked. */
  marker: 'underline' | 'filled'
}

/**
 * Two levels, and they must not look alike.
 *
 * ⚠️ Page tabs switch what the screen IS; tabs inside a card switch a slice of
 *    one thing. Drawn the same, a reader cannot tell how far a click will take
 *    them — so the page level underlines and the nested level fills.
 */
export const tabSpec = (surface: Surface): TabSpec =>
  surface === 'card' || surface === 'dialog'
    ? {
      height: t('s6'), padX: t('s4'), text: 'tab',
      ink: t('ink-2'), activeInk: t('ink'), marker: 'filled',
    }
    : {
      height: t('touch'), padX: t('s4'), text: 'tab',
      ink: t('ink-2'), activeInk: t('primary'), marker: 'underline',
    }

// ── Table ─────────────────────────────────────────────────────────────────

export interface TableSpec {
  headerHeight: Token
  rowHeight: Token
  padX: Token
  padY: Token
  header: TextRole
  cell: TextRole
  cellSub: TextRole
  /** Between rows. A long table without one lets the eye slip a line. */
  rule: Token
  /** Under the header — heavier, so the head reads as a head. */
  headerRule: Token
  hover: Token
  selected: Token
}

export const tableSpec = (): TableSpec => ({
  headerHeight: t('row-h'),
  rowHeight: t('row-h'),
  padX: t('cell-x'),
  padY: t('cell-y'),
  header: 'table-header',
  cell: 'table-cell',
  cellSub: 'table-cell-sub',
  rule: t('line-2'),
  headerRule: t('line'),
  hover: t('surface-2'),
  selected: t('primary-bg'),
})

// ── Menu ──────────────────────────────────────────────────────────────────

export interface MenuItemSpec {
  height: Token
  padX: Token
  text: TextRole
  ink: Token
  activeInk: Token
  activeBackground: Token
  hover: Token
  /** Declared scope with no screen behind it yet — see `NavItem.path`. */
  unbuiltInk: Token
}

export const menuItemSpec = (): MenuItemSpec => ({
  height: t('touch'),
  padX: t('s4'),
  text: 'rail-item',
  ink: t('ink-2'),
  activeInk: t('primary'),
  activeBackground: t('primary-bg'),
  hover: t('surface-2'),
  unbuiltInk: t('ink-3'),
})

/** Every surface, so a caller can prove it covered them all. */
export const SURFACES: readonly Surface[] = ['page', 'dialog', 'form', 'table', 'rail', 'card']
export const TEXT_ROLES = Object.keys(TEXT) as TextRole[]
