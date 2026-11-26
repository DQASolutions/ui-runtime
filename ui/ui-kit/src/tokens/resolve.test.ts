import { describe, expect, it } from 'vitest'
import { resolveTheme, formatThemeDiagnostics } from './resolve.js'
import { emitCss, emitTypeUtilities, tokenNames } from './emit.js'
import { contrast, toHex, fromHex, luminance } from './oklch.js'
import { DQA_THEME } from './theme.dqa.js'

const shout = (d: Parameters<typeof formatThemeDiagnostics>[0]) => formatThemeDiagnostics(d)

describe('a theme is a handful of numbers', () => {
  it('resolves the house theme, and the declaration stays short', () => {
    const { theme, diagnostics, ok } = resolveTheme(DQA_THEME)
    expect(ok, shout(diagnostics)).toBe(true)
    expect(Object.keys(DQA_THEME).length).toBeLessThanOrEqual(7)
    expect(Object.keys(theme.colors).length).toBeGreaterThan(30)
  })

  it('passes its own contrast guard in every combination it ships', () => {
    for (const scheme of ['light', 'dark'] as const) {
      for (const level of ['normal', 'high'] as const) {
        for (const hue of [0, 30, 90, 145, 200, 260, 310]) {
          const r = resolveTheme({ primary: hue, scheme, contrast: level })
          expect(r.ok, `${scheme}/${level}/${hue}\n${shout(r.diagnostics)}`).toBe(true)
        }
      }
    }
  })

  it('gives high-contrast and dark for free, not for a second palette', () => {
    const normal = resolveTheme(DQA_THEME)
    const high = resolveTheme({ ...DQA_THEME, contrast: 'high' })
    const dark = resolveTheme({ ...DQA_THEME, scheme: 'dark' })
    const worst = (t: typeof normal) =>
      Math.min(...['bg', 'surface', 'surface-2'].map((g) => contrast(t.theme.colors['ink-3'], t.theme.colors[g])))
    expect(worst(high)).toBeGreaterThan(worst(normal))
    expect(dark.ok, shout(dark.diagnostics)).toBe(true)
    expect(dark.theme.colors.bg).not.toBe(normal.theme.colors.bg)
  })
})

describe('what an app cannot do', () => {
  it('refuses a key the vocabulary does not have, rather than ignoring it', () => {
    const r = resolveTheme({ primary: 260, ink2: '#565d6b' } as never)
    expect(r.ok).toBe(false)
    expect(r.diagnostics.some((d) => d.code === 'UNKNOWN_KEY')).toBe(true)
  })

  it('refuses to pin a rung — there is no key for one', () => {
    // The type says so; this asserts the runtime agrees, which is what a YAML
    // declaration will hit.
    const r = resolveTheme({ primary: 260, surface: '#fff' } as never)
    expect(r.diagnostics.find((d) => d.code === 'UNKNOWN_KEY')?.where).toBe('surface')
  })

  it('catches two tones a user could not tell apart', () => {
    const r = resolveTheme({ primary: 260, tones: { done: 150, doing: 158 } })
    const hit = r.diagnostics.find((d) => d.code === 'TONE_COLLISION')
    expect(hit?.severity).toBe('warn')
    expect(hit?.message).toContain('8°')
  })

  it('reduces chroma instead of bending the hue, and says so', () => {
    const r = resolveTheme({ primary: { hue: 260, chroma: 0.4 } })
    expect(r.diagnostics.some((d) => d.code === 'CHROMA_CLIPPED')).toBe(true)
  })
})

describe('the label on the primary is measured, not assumed', () => {
  /* ⭐ Asserting the GUARANTEE, not the guard. `PRIMARY_UNREADABLE` exists and
     should stay, but with the lightness computed it never fires — which is the
     result worth locking down. A test that reached for a hue where it DOES fire
     would be testing that the ladder is broken. */
  it('is readable on every hue, in both schemes', () => {
    for (const scheme of ['light', 'dark'] as const) {
      for (let hue = 0; hue < 360; hue += 10) {
        const { theme } = resolveTheme({ primary: hue, scheme })
        const ratio = contrast(theme.colors['primary-contrast'], theme.colors.primary)
        expect(ratio, `${scheme} ${hue}°`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('flips to a dark label rather than assuming white', () => {
    const labels = new Set<string>()
    for (let hue = 0; hue < 360; hue += 10) {
      labels.add(resolveTheme({ primary: hue, scheme: 'dark' }).theme.colors['primary-contrast'])
    }
    expect(labels.size).toBeGreaterThan(1)
  })
})

describe('it lands on the palette it replaces', () => {
  /* ⭐ The guard against a "refactor" that is really a redesign: two live apps
     use these colours today, and the computed theme must arrive at the same
     place, not merely at a defensible place. 2 units per channel is below what
     an eye resolves on a screen. */
  const near = (a: string, b: string, tol = 2) => {
    const [x, y] = [a, b].map((h) => parseInt(h.slice(1), 16))
    for (let s = 0; s <= 16; s += 8) {
      if (Math.abs(((x >> s) & 255) - ((y >> s) & 255)) > tol) return false
    }
    return true
  }
  const { theme } = resolveTheme(DQA_THEME)

  it.each([
    ['bg', '#f5f6f8'],
    ['surface', '#ffffff'],
    ['surface-2', '#fafbfc'],
    ['ink', '#1a1f29'],
    ['ink-2', '#565d6b'],
    ['line', '#e3e6eb'],
    ['line-2', '#eef0f4'],
    ['primary', '#0047ab'],
    ['accent', '#00bfff'],
    ['accent-2', '#00ced1'],
  ])('%s stays where it already was (%s)', (token, shipped) => {
    expect(theme.colors[token], `computed ${theme.colors[token]} vs shipped ${shipped}`)
      .toSatisfy((got: string) => near(got, shipped))
  })
})

describe('emit', () => {
  it('prefixes every name so it cannot collide with an app stylesheet', () => {
    const { theme } = resolveTheme(DQA_THEME)
    const css = emitCss(theme)
    expect(css).toContain('--fos-bg:')
    expect(css).not.toMatch(/^\s*--(?!fos-)/m)
    expect(tokenNames(theme).every((n) => n.startsWith('--fos-'))).toBe(true)
  })

  it('writes the purpose of a step beside it', () => {
    const { theme } = resolveTheme(DQA_THEME)
    expect(emitCss(theme)).toContain('card padding')
  })

  it('still publishes the legacy state names the shipped stylesheets use', () => {
    const css = emitCss(resolveTheme(DQA_THEME).theme)
    for (const legacy of ['--fos-ok:', '--fos-warn:', '--fos-bad:', '--fos-info:', '--fos-muted:']) {
      expect(css).toContain(legacy)
    }
  })
})

describe('the maths', () => {
  it('round-trips', () => {
    expect(toHex({ l: 0, c: 0, h: 0 }).hex).toBe('#000000')
    expect(toHex({ l: 1, c: 0, h: 0 }).hex).toBe('#ffffff')
    const back = fromHex('#0047ab')
    expect(back.h).toBeCloseTo(259.7, 0)
    expect(toHex(back).hex).toBe('#0047ab')
  })

  it('measures WCAG contrast the way the spec does', () => {
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 1)
    expect(contrast('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
  })
})


describe('một màu ĐÃ CỐ ĐỊNH TỪ TRƯỚC PHẦN MỀM', () => {
  /* Đỏ cờ Tổ quốc Việt Nam. Sắc độ có căn cứ trên giấy, không phải lựa chọn. */
  const FLAG = '#da251d'
  const seed = fromHex(FLAG)

  it('⭐ ghim được độ sáng, và trả về ĐÚNG màu đã khai', () => {
    const { theme, ok } = resolveTheme({ primary: { hue: seed.h, chroma: seed.c, l: seed.l } })
    expect(theme.colors.primary).toBe(FLAG)
    expect(ok).toBe(true)
  })

  it('⛔ nhưng KHÔNG mua đứt được bảo đảm đọc được', () => {
    const { theme } = resolveTheme({ primary: { hue: seed.h, chroma: seed.c, l: seed.l } })
    expect(contrast(theme.colors['primary-contrast'], theme.colors.primary)).toBeGreaterThanOrEqual(4.5)
  })

  it('không ghim thì thang kéo nó đi, và đó là lý do lối thoát này tồn tại', () => {
    const pinned = resolveTheme({ primary: { hue: seed.h, chroma: seed.c, l: seed.l } })
    const laddered = resolveTheme({ primary: { hue: seed.h, chroma: seed.c } })
    expect(laddered.theme.colors.primary).not.toBe(FLAG)
    expect(contrast(pinned.theme.colors.primary, laddered.theme.colors.primary))
      .toBeGreaterThan(1.5)
  })

  it('⭐ và bắt được va chạm mà bản 0.3.0 mù hoàn toàn', () => {
    const { diagnostics, ok } = resolveTheme({ primary: { hue: seed.h, chroma: seed.c, l: seed.l } })
    const hit = diagnostics.find((d) => d.code === 'PRIMARY_TONE_COLLISION')
    expect(hit?.where).toBe('primary/stop')
    expect(hit?.severity).toBe('warn')
    expect(ok, 'nhận diện có chủ ý thì báo, không chặn').toBe(true)
  })
})

describe('màu biểu đồ', () => {
  const { theme } = resolveTheme({ ...DQA_THEME, chart: { series: 6, levels: 5 } })

  it('⛔ hai chuỗi cạnh nhau luôn khác ĐỘ SÁNG, không chỉ khác sắc', () => {
    for (let i = 1; i < theme.series.length; i++) {
      const gap = Math.abs(luminance(theme.series[i]) - luminance(theme.series[i - 1]))
      expect(gap, `chuỗi ${i} và ${i + 1}`).toBeGreaterThan(0.035)
    }
  })

  it('thang mức đi một chiều, một sắc — không phải cầu vồng', () => {
    const ls = theme.levels.map(luminance)
    expect(ls).toEqual([...ls].sort((a, b) => b - a))
  })

  it('nói ra khi số chuỗi vượt quá thứ mắt giữ được', () => {
    const r = resolveTheme({ ...DQA_THEME, chart: { series: 12 } })
    expect(r.diagnostics.some((d) => d.code === 'SERIES_TOO_MANY')).toBe(true)
    expect(r.theme.series).toHaveLength(12)
  })

  it('phát ra biến CSS cho cả hai thang', () => {
    const css = emitCss(theme)
    expect(css).toContain('--fos-series-1:')
    expect(css).toContain('--fos-level-5:')
  })
})


describe('xám lạnh với nút bấm ấm — thứ gói từng cấm mà không ai biết', () => {
  const flag = fromHex('#da251d')
  const warmPrimary = { hue: flag.h, chroma: flag.c, l: flag.l }

  it('⛔ mặc định (xám mượn hue của primary) KHÔNG ra nổi xám lạnh', () => {
    for (const tint of [0, 0.003, 0.01, 0.03]) {
      const { theme } = resolveTheme({ primary: warmPrimary, tint })
      const h = fromHex(theme.colors['ink-2']).h
      const cool = Math.abs(h - 264) < 30
      expect(cool, `tint ${tint} cho hue ${h.toFixed(0)}`).toBe(false)
    }
  })

  it('⭐ khai `grey` thì ra đúng thang xám app đang chạy', () => {
    const { theme, ok } = resolveTheme({ primary: warmPrimary, grey: 264, tint: 0.004 })
    expect(ok).toBe(true)
    for (const k of ['bg', 'ink', 'ink-2', 'ink-3', 'line']) {
      expect(Math.abs(fromHex(theme.colors[k]).h - 264), k).toBeLessThan(10)
    }
    expect(theme.colors.primary).toBe('#da251d')
  })

  it('không khai thì KHÔNG đổi một byte nào của bảng nhà', () => {
    const withKey = resolveTheme({ ...DQA_THEME, grey: 259.7 })
    const without = resolveTheme(DQA_THEME)
    expect(withKey.theme.colors).toEqual(without.theme.colors)
  })
})


describe('thang chữ suy ra quanh cỡ thân bài', () => {
  it('⭐ `base: 14` dựng lại ĐÚNG bảng đã phát hành — không app nào phải đổi', () => {
    const { theme } = resolveTheme(DQA_THEME)
    expect(Object.fromEntries(Object.entries(theme.text).map(([k, v]) => [k, v.size])))
      .toMatchObject({ caption: 12, body: 14, 'body-lg': 16, h3: 20, h2: 24, h1: 28 })
  })

  it('giữ được thân bài 15px, và vẫn có BA nấc phân biệt bên dưới', () => {
    const { theme } = resolveTheme({ ...DQA_THEME, text: { base: 15 } })
    const below = ['micro', 'meta', 'caption'].map((k) => theme.text[k].size)
    expect(theme.text.body.size).toBe(15)
    expect(below).toEqual([11, 12, 13])
    expect(new Set(below).size, 'ba nấc, không dồn còn hai').toBe(3)
  })

  it('mỗi nấc vẫn chốt cả bốn con số, không chỉ cỡ', () => {
    const { theme } = resolveTheme({ ...DQA_THEME, text: { base: 15 } })
    expect(Object.keys(theme.text.h1)).toEqual(['size', 'line', 'weight', 'tracking'])
    expect(theme.text.h1.tracking).toBeLessThan(0)
  })
})

describe('contrast: khai điều kiện, gói tìm cách đạt', () => {
  const base = { ...DQA_THEME, grey: 262 }
  const ratio = (t: ReturnType<typeof resolveTheme>['theme'], k: string) =>
    contrast(t.colors[k], t.colors.bg)

  it('⭐ `{ min }` đẩy tới khi ĐẠT, không đẩy quá', () => {
    const { theme } = resolveTheme({ ...base, contrast: { min: 8, on: 'ink-2' } })
    expect(ratio(theme, 'ink-2')).toBeGreaterThanOrEqual(8)
    expect(ratio(theme, 'ink-2')).toBeLessThan(8.6)
  })

  it('⛔ nhắm nấc yếu nhất thì kéo cả nấc trên đi quá — nên khai được nấc', () => {
    const all = resolveTheme({ ...base, contrast: { min: 8 } }).theme
    const one = resolveTheme({ ...base, contrast: { min: 8, on: 'ink-2' } }).theme
    expect(ratio(all, 'ink-3')).toBeGreaterThanOrEqual(8)
    expect(ratio(all, 'ink-2')).toBeGreaterThan(ratio(one, 'ink-2') + 2)
  })

  it('hệ số trần và hai từ cũ vẫn chạy', () => {
    expect(resolveTheme({ ...base, contrast: 'high' }).ok).toBe(true)
    expect(resolveTheme({ ...base, contrast: 1.15 }).ok).toBe(true)
  })

  it('nói ra khi điều kiện vượt tầm của thang', () => {
    const { diagnostics } = resolveTheme({ ...base, contrast: { min: 25 } })
    expect(diagnostics.some((d) => d.code === 'CONTRAST_UNREACHABLE')).toBe(true)
  })
})


describe('mật độ chạm tới bảng, và đích chạm thì không', () => {
  it('phát chiều cao dòng và đệm ô theo mật độ', () => {
    const compact = resolveTheme({ ...DQA_THEME, density: 'compact' }).theme
    const roomy = resolveTheme({ ...DQA_THEME, density: 'roomy' }).theme
    expect(compact.row.h).toBeLessThan(roomy.row.h)
    expect(compact.row.padY).toBeLessThan(roomy.row.padY)
  })

  it('⛔ đích chạm KHÔNG co theo mật độ — ngón tay không nhỏ đi', () => {
    for (const d of ['compact', 'cosy', 'roomy'] as const) {
      expect(resolveTheme({ ...DQA_THEME, density: d }).theme.touchTarget).toBe(44)
    }
  })
})

describe('bậc chữ dạng dùng được ngay', () => {
  it('⭐ một lớp mang đủ BỐN con số — 18/24 token bị bỏ vì phải ghép tay', () => {
    const css = emitTypeUtilities(resolveTheme({ ...DQA_THEME, text: { base: 15 } }).theme)
    expect(css).toContain('.fos-t-body {')
    expect(css).toMatch(/font: 400 15px\/1\.5 var\(--fos-font\);/)
    expect(css).toContain('letter-spacing:')
  })

  it('không phát luật nào ngoài bậc chữ', () => {
    const css = emitTypeUtilities(resolveTheme(DQA_THEME).theme)
    const selectors = [...css.matchAll(/^\.([a-z0-9-]+) \{/gm)].map((m) => m[1])
    expect(selectors.every((x) => x.startsWith('fos-t-'))).toBe(true)
  })
})

describe('chart.avoid — sắc thương hiệu không phải một chuỗi dữ liệu', () => {
  const flag = fromHex('#da251d')
  const base = { primary: { hue: flag.h, chroma: flag.c, l: flag.l }, grey: 262 }

  it('⭐ dải chuỗi đi vòng qua cung đã giữ chỗ', () => {
    const { theme } = resolveTheme({ ...base, chart: { series: 6, avoid: [{ from: 340, to: 50 }] } })
    for (const hex of theme.series) {
      const h = fromHex(hex).h
      expect(h >= 340 || h <= 50, `series ở ${h.toFixed(0)}° rơi vào cung đã giữ`).toBe(false)
    }
  })

  it('không khai thì không đổi gì', () => {
    const a = resolveTheme({ ...base, chart: { series: 6 } }).theme.series
    const b = resolveTheme({ ...base, chart: { series: 6, avoid: [] } }).theme.series
    expect(a).toEqual(b)
  })

  it('giữ chỗ cả vòng thì nói ra chứ không trả về rỗng', () => {
    const r = resolveTheme({ ...base, chart: { series: 4, avoid: [{ from: 0, to: 360 }] } })
    expect(r.theme.series).toHaveLength(4)
    expect(r.diagnostics.some((d) => d.where === 'chart.avoid')).toBe(true)
  })
})


describe('khối mật độ — gói tự biết token nào chịu ảnh hưởng', () => {
  const theme = resolveTheme({ ...DQA_THEME, density: 'cosy' }).theme
  const css = emitCss(theme, { densities: ['compact', 'roomy'] })
  const blocks = css.split(/:root\[data-density="([a-z]+)"\] \{/).slice(1)
  const blockOf = (name: string) => {
    const i = blocks.indexOf(name)
    return i < 0 ? null : blocks[i + 1].split('}')[0]
  }

  it('phát một khối cho mỗi mức được xin', () => {
    expect(blockOf('compact')).toContain('--fos-row-h: 32px;')
    expect(blockOf('roomy')).toContain('--fos-row-h: 48px;')
  })

  it('⭐ tự thêm mức của chính theme — không có thì không có đường quay về', () => {
    expect(blockOf('cosy')).toContain('--fos-row-h: 40px;')
  })

  it('⛔ --fos-touch KHÔNG BAO GIỜ nằm trong khối mật độ', () => {
    for (const d of ['compact', 'cosy', 'roomy']) {
      expect(blockOf(d), d).not.toContain('touch')
    }
    expect(css, 'nhưng vẫn có ở :root').toContain('--fos-touch: 44px;')
  })

  it('chỉ chứa thứ density THẬT SỰ chi phối — không màu, không chữ, không bo góc', () => {
    const names = [...(blockOf('compact') ?? '').matchAll(/--fos-([a-z0-9-]+):/g)].map((m) => m[1])
    expect(names.sort()).toEqual(
      ['cell-x', 'cell-y', 'control-h', 'row-h', 's1', 's2', 's3', 's4', 's5', 's6', 's7'])
  })

  it('không xin thì không phát khối nào — bản cũ không đổi một byte', () => {
    expect(emitCss(theme)).not.toContain('data-density')
  })
})


describe('⛔ những token PHẢI CÓ — không chỉ những token đang có', () => {
  /* Bản trước của bộ phép thử chỉ đối chiếu các token CÓ MẶT. Nên khi
     `accent-hover` và `accent-press` biến mất khỏi bộ phân giải vì một phép thay
     thế im lặng, mọi phép thử vẫn xanh và mọi nút trong mọi app mất trạng thái
     di chuột. Một danh sách BẮT BUỘC là thứ duy nhất bắt được cái vắng mặt. */
  const MUST = [
    'bg', 'surface', 'surface-2', 'ink', 'ink-2', 'ink-3', 'line', 'line-2',
    'primary', 'primary-bg', 'primary-contrast', 'accent-hover', 'accent-press', 'focus',
    'hover', 'press',
    'tone-plain', 'tone-wait', 'tone-doing', 'tone-done', 'tone-warn', 'tone-stop',
    'row-h', 'cell-x', 'cell-y', 'control-h', 'touch', 'font', 'mono',
  ]

  it.each(MUST)('%s luôn được phát ra', (name) => {
    const { theme } = resolveTheme(DQA_THEME)
    expect(tokenNames(theme)).toContain(`--fos-${name}`)
  })

  it('và ở mọi tổ hợp gói tự nhận là hỗ trợ', () => {
    for (const scheme of ['light', 'dark'] as const) {
      for (const density of ['compact', 'cosy', 'roomy'] as const) {
        const names = new Set(tokenNames(resolveTheme({ ...DQA_THEME, scheme, density }).theme))
        for (const m of MUST) expect(names.has(`--fos-${m}`), `${scheme}/${density}/${m}`).toBe(true)
      }
    }
  })
})
