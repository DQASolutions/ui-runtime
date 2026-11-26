import { describe, expect, it } from 'vitest'
import { emitStylesheet, emitBaseCss, emitLayoutCss } from './stylesheet.js'
import { resolveTheme, DQA_THEME, fromHex } from '../tokens/index.js'
import { emitCss } from '../tokens/emit.js'

const { theme } = resolveTheme(DQA_THEME)
const css = emitStylesheet(theme)
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')

describe('⭐ CẮM MÀU VÀO LÀ DÙNG ĐƯỢC — một lời gọi, một tệp', () => {
  it('app chỉ khai màu, và nhận về trọn bộ', () => {
    const flag = fromHex('#da251d')
    const mine = resolveTheme({ primary: { hue: flag.h, chroma: flag.c, l: flag.l }, grey: 262 })
    const sheet = emitStylesheet(mine.theme)
    expect(mine.ok).toBe(true)
    /* năm lớp trong một tệp, đúng thứ tự tầng */
    expect(sheet).toContain(':root {')                 // token
    expect(sheet).toContain(':where(button)')          // nền
    expect(sheet).toContain('.fos-t-body {')           // chữ
    expect(sheet).toContain('.fos-btn {')              // thành phần
    expect(sheet).toContain('.fos-app {')              // khuôn
    expect(sheet).toContain('#da251d')                 // và đúng màu của app
  })

  it('HTML trần đã có hình — không phải nhớ thêm lớp nào', () => {
    for (const el of ['button', 'input, select, textarea', 'table', 'th', 'td', 'h1', 'label', 'a']) {
      expect(css, el).toContain(`:where(${el})`)
    }
  })

  it('⛔ nút TRẦN phải im — đây là chỗ một app đã thành bức tường đỏ', () => {
    const bare = strip(css).split(':where(button) {')[1].split('}')[0]
    expect(bare).toContain('background: var(--fos-surface)')
    expect(bare).not.toContain('primary')
  })
})

describe('⭐ MUỐN SỬA THÌ SỬA — và không phải đánh nhau với gói', () => {
  it('mọi mặc định phần tử đều ZERO specificity', () => {
    const base = strip(emitBaseCss())
    const selectors = base.split('\n').filter((l) => l.trim().endsWith('{')).map((l) => l.trim())
    const notWhere = selectors.filter((s) => !s.startsWith(':where(') && !s.startsWith('@'))
    expect(notWhere, 'một luật không :where() là một luật app phải dùng !important để thắng')
      .toEqual([])
  })

  it('lớp có tên thì GIỮ trọng số — thứ đã chọn không bị ghi đè nhầm', () => {
    expect(emitLayoutCss()).toContain('.fos-app {')
    expect(emitLayoutCss()).not.toContain(':where(.fos-app)')
  })

  it('bỏ được nền hoặc khuôn nếu app đã có của mình', () => {
    expect(emitStylesheet(theme, { base: false })).not.toContain(':where(button)')
    expect(emitStylesheet(theme, { layout: false })).not.toContain('.fos-app {')
  })
})

describe('khuôn — thứ mọi màn lặp lại', () => {
  it.each([
    ['khung trang', '.fos-app {'],
    ['rãnh trái', '.fos-rail {'],
    ['một nhịp giữa các khối', '.fos-section {'],
    ['biểu mẫu một cột', '.fos-form {'],
    ['bảng rộng cuộn TRONG hộp của nó', '.fos-table-wrap {'],
    ['màn hẹp bỏ rãnh thay vì bóp việc', '@media (max-width: 52rem)'],
  ])('%s', (_, needle) => expect(emitLayoutCss()).toContain(needle))

  it('⛔ tôn trọng người tắt chuyển động', () => {
    expect(emitBaseCss()).toContain('prefers-reduced-motion')
  })
})

// ═══════════════════════════════════════════════════════════════════════════
// ⛔ A STATE WASH IS RELATIVE. A LADDER RUNG IS ABSOLUTE. THEY ARE NOT
//    INTERCHANGEABLE, AND SIX RULES TREATED THEM AS IF THEY WERE.
//
//   Reported by a person looking at a screen: "hovering a button or a table
//   turns everything white." It did. `--surface-2` is a fixed lightness, so on
//   the page ground it was LIGHTER than the thing it covered, on a white card
//   it was invisible, and in dark mode it went the other way — three different
//   wrong answers from one substitution.
//
//   No test saw it. Every token was declared, every rule was well-formed, the
//   grammar had no duplicate selectors and no undefined variable. It was
//   correct CSS that painted the wrong thing.
// ═══════════════════════════════════════════════════════════════════════════
describe('⛔ hover and press must move AWAY from whatever is underneath', () => {
  const RUNGS = ['bg', 'surface', 'surface-2']

  it('no `:hover` or `:active` rule paints with a ladder rung', () => {
    const { theme } = resolveTheme(DQA_THEME)
    const css = emitStylesheet(theme).replace(/\/\*[\s\S]*?\*\//g, '')
    const offenders: string[] = []
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/:hover|:active/.test(m[1])) continue
      for (const rung of RUNGS) {
        if (new RegExp(`var\\(--fos-${rung}\\)`).test(m[2])) {
          offenders.push(`${m[1].trim().replace(/\s+/g, ' ')} → --fos-${rung}`)
        }
      }
    }
    expect(offenders).toEqual([])
  })

  it('the wash darkens in light and lightens in dark, on EVERY ground', () => {
    /* One formula, no scheme branch: wash toward the ink. The direction is then
       right by construction rather than by two tables that can drift apart. */
    for (const scheme of ['light', 'dark'] as const) {
      const { theme } = resolveTheme({ ...DQA_THEME, scheme })
      const css = emitCss(theme)
      const get = (n: string) => css.match(new RegExp(`--fos-${n}: ([^;]+);`))![1]
      const [r, g, b, a] = get('hover')
        .match(/rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/)!.slice(1).map(Number)

      for (const ground of [...RUNGS, 'primary-bg']) {
        const hex = get(ground)
        const n = parseInt(hex.slice(1), 16)
        const mix = (w: number, s: number) => Math.round(w * a + s * (1 - a))
        const after = '#' + [mix(r, (n >> 16) & 255), mix(g, (n >> 8) & 255), mix(b, n & 255)]
          .map((v) => v.toString(16).padStart(2, '0')).join('')
        const delta = fromHex(after).l - fromHex(hex).l

        /* Visible: below ~2% nobody sees a hover state at all. */
        expect(Math.abs(delta), `${scheme}/${ground} is invisible`).toBeGreaterThan(0.02)
        if (scheme === 'light') {
          expect(delta, `${scheme}/${ground} got LIGHTER — the reported bug`).toBeLessThan(0)
        } else {
          expect(delta, `${scheme}/${ground} got DARKER`).toBeGreaterThan(0)
        }
      }
    }
  })

  it('⛔ BẢN CŨ — một bậc thang làm nền TRANG SÁNG LÊN, đúng câu người dùng báo', () => {
    /*
     * ⭐ Vế này do phiên app nghĩ ra: GIỮ LẠI bản cũ và khẳng định nó SAI. Phép
     *    phá bằng tay không để lại gì trong kho; câu dưới đây thì có.
     *
     *    Người dùng báo: "di chuột trên button/table, toàn bộ chuyển sang màu
     *    trắng". Đây là câu ấy, thành một con số.
     */
    const { theme } = resolveTheme(DQA_THEME)
    const css = emitCss(theme)
    const get = (n: string) => css.match(new RegExp(`--fos-${n}: ([^;]+);`))![1]
    const L = (hex: string) => fromHex(hex).l

    /* Bản cũ: nền của trạng thái LÀ một bậc thang, bất kể dưới nó là gì. */
    const oldLightness = L(get('surface-2'))

    expect(oldLightness - L(get('bg')), 'trên nền trang: SÁNG LÊN — chính là vệt trắng')
      .toBeGreaterThan(0)
    expect(Math.abs(oldLightness - L(get('surface'))), 'trên thẻ trắng: gần như KHÔNG ĐỔI')
      .toBeLessThan(0.02)

    /* ⛔ Và hai dòng trên còn nói một điều nữa: hướng dịch KHÔNG NHẤT QUÁN. Một
       bậc thang không thể vừa tối đi trên nền này vừa sáng lên trên nền kia,
       vì nó không biết dưới nó là gì. Chỉ một lớp rửa trong suốt biết. */
  })

  it('hover composes with selection instead of replacing it', () => {
    /* An opaque hover erases the selected tint; a layer sits on top of it. */
    const { theme } = resolveTheme(DQA_THEME)
    const css = emitStylesheet(theme).replace(/\/\*[\s\S]*?\*\//g, '')
    const rule = css.match(/\.fos-table tbody tr:hover td[^{]*\{([^}]*)\}/)![1]
    expect(rule).toContain('background-image')
    expect(rule).not.toMatch(/background\s*:/)
  })
})

describe('⛔ kit.css là TRỌN BỘ — app không phải nạp thêm tokens.css', () => {
  it('mọi biến --fos-* mà tokens.css khai, stylesheet của DQA_THEME cũng khai', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')
    const names = [...new Set([...src.matchAll(/(--fos-[\w-]+)\s*:/g)].map((m) => m[1]))]
    expect(names.length).toBeGreaterThan(50)
    expect(names.filter((n) => !css.includes(`${n}:`))).toEqual([])
  })

  it('nhóm thanh bên đi theo chủ đề: DQA_THEME có, chủ đề không khai thì không có', () => {
    expect(css).toContain('--fos-sidebar-bg: #08213f;')
    expect(css).toContain('--fos-sidebar-text-strong: #f5f6f8;')
    const bare = resolveTheme({ primary: { hue: 30, chroma: 0.15 } }).theme
    expect(emitStylesheet(bare)).not.toMatch(/--fos-sidebar-[\w-]+:/) // read by .fos-rail--shell, never defined
    const own = resolveTheme({ ...DQA_THEME, shell: { ...DQA_THEME.shell, bg: '#101010' } }).theme
    expect(emitStylesheet(own)).toContain('--fos-sidebar-bg: #101010;')
  })

  it('đổi tiền tố thì nhóm thanh bên đổi theo', () => {
    expect(emitStylesheet(theme, { prefix: 'x' })).toContain('--x-sidebar-active-bg:')
  })

  it('thẻ có khoảng giữa hình và chữ', () => {
    const rule = strip(css).match(/\.fos-tab \{[^}]*\}/)?.[0] ?? ''
    expect(rule).toMatch(/gap: var\(--fos-s2\)/)
  })
})

describe('shell: tên lạ thì báo, không nuốt', () => {
  it('shell.sidebar-bg là lỗi', () => {
    const r = resolveTheme({ ...DQA_THEME, shell: { 'sidebar-bg': '#000' } as never })
    expect(r.ok).toBe(false)
    expect(r.diagnostics.map((d) => d.where)).toContain('shell.sidebar-bg')
  })
})

describe('0.2.3 — hàng thẻ không làm tràn trang; thanh bên tối', () => {
  const flat = strip(css)
  const rule = (sel: string) => flat.match(new RegExp(`(^|\\n)${sel.replace(/[.[\]"=]/g, '\\$&')} \\{[^}]*\\}`))?.[0] ?? ''
  it('.fos-tabs tự cuộn, .fos-tab không gãy dòng, vòng focus vẽ vào trong', () => {
    expect(rule('.fos-tabs')).toMatch(/overflow-x: auto/)
    expect(rule('.fos-tab')).toMatch(/white-space: nowrap/)
    expect(rule('.fos-tab')).toMatch(/flex-shrink: 0/)
    expect(rule('.fos-tab:focus-visible')).toMatch(/outline-offset: -2px/)
  })
  it('.fos-rail--shell đọc biến thanh bên, có đường lui khi chủ đề không khai', () => {
    const r = rule('.fos-rail.fos-rail--shell')
    expect(r).toMatch(/background: var\(--fos-sidebar-bg, var\(--fos-ink\)\)/)
    expect(rule('.fos-rail--shell .fos-rail-item[aria-current="page"]')).toMatch(/--fos-sidebar-accent/)
  })
  it('lớp thanh bên tối đứng SAU khuôn bố cục không quan trọng — hai lớp thắng một', () => {
    expect(css.indexOf('.fos-rail.fos-rail--shell {')).toBeGreaterThan(-1)
  })
})
