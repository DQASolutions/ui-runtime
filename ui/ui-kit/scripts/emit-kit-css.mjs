// Sinh `dist/kit.css`: cả bộ kit (tokens, nền, bố cục, mọi class `fos-*`) theo theme mặc định DQA_THEME,
// kèm hai mật độ `compact` và `roomy`. Gói phát hành mang sẵn tệp này, nên app chỉ cài
// @dqa-ai-solutions/ui-runtime là phần tử đã có kiểu — không cần devkit. App muốn theme riêng thì
// tự gọi `resolveTheme` + `emitStylesheet` (cũng ở gói này) và nạp tệp của mình thay cho kit.css.
import { writeFileSync } from 'node:fs'
import { resolveTheme, formatThemeDiagnostics, DQA_THEME } from '../dist/tokens/index.js'
import { emitStylesheet } from '../dist/primitives/index.js'

const { theme, diagnostics, ok } = resolveTheme(DQA_THEME)
if (!ok) { console.error(formatThemeDiagnostics(diagnostics)); console.error('⛔ DQA_THEME không đạt — không sinh kit.css'); process.exit(1) }
writeFileSync(new URL('../dist/kit.css', import.meta.url), emitStylesheet(theme, { densities: ['compact', 'roomy'] }) + '\n')
