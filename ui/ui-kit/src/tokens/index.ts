// Token TYPES only. A theme ships as generated CSS (`tokens*.css`).
export * from './types.js'

// Đường từ theme tới CSS — như ở kernel, nằm trong gói runtime: app không cần devkit mới có kiểu.
export { resolveTheme, formatThemeDiagnostics } from './resolve.js'
export { emitCss, emitTypeUtilities, tokenNames, type EmitOptions } from './emit.js'
export { DQA_THEME } from './theme.dqa.js'
export {
  SPACE, SPACE_PURPOSE, RADIUS, RADIUS_PURPOSE, TEXT, FONT, STATIC,
  LADDER, GREY_TINT, TONE_HUE, TONE_ALIAS, CONTROL, TARGET_FLOOR,
} from './scales.js'
export { toHex, fromHex, contrast, luminance, type Oklch } from './oklch.js'
