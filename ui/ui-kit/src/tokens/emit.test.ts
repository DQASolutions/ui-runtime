import { describe, it, expect } from 'vitest'
import { emitCss, tokenNames } from './emit.js'
import { resolveTheme } from './resolve.js'
import { DQA_THEME } from './theme.dqa.js'


// ═══════════════════════════════════════════════════════════════════════════
// ⛔ ONE AUTHORITY FOR "WHICH TOKENS EXIST" — the second list drifted at once.
// ═══════════════════════════════════════════════════════════════════════════
describe('⛔ `tokenNames` cannot disagree with `emitCss`', () => {
  it('names exactly what the CSS declares, in every scheme and density', () => {
    for (const scheme of ['light', 'dark'] as const) {
      for (const density of ['compact', 'cosy', 'roomy'] as const) {
        const { theme } = resolveTheme({ ...DQA_THEME, scheme, density })
        const declared = new Set(
          [...emitCss(theme).matchAll(/(--fos-[\w-]+)\s*:/g)].map((m) => m[1]))
        expect(new Set(tokenNames(theme)), `${scheme}/${density}`).toEqual(declared)
      }
    }
  })

  it('and the floor a target may shrink to is one of them', () => {
    /* It became a token the day a `24px` literal tripped the grammar's own
       "no raw pixel sizes" check — which was right to trip. */
    const { theme } = resolveTheme(DQA_THEME)
    expect(tokenNames(theme)).toContain('--fos-target')
    expect(emitCss(theme)).toContain(`--fos-target: ${theme.targetFloor}px`)
  })
})
