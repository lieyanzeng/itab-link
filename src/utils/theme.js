import { useEffect, useState } from 'react'
import { DEFAULT_THEME_COLOR } from '../config/defaults'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/** 读取系统深浅色偏好：缺少 matchMedia 的环境回退为浅色 */
function readSystemDark() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia(DARK_QUERY).matches
}

/** 订阅系统深浅色变化，返回系统当前是否处于深色 */
export function useSystemDark() {
  const [systemDark, setSystemDark] = useState(readSystemDark)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined
    const media = window.matchMedia(DARK_QUERY)
    const handleChange = (event) => setSystemDark(event.matches)
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])
  return systemDark
}

/**
 * 解析最终生效的深浅色：
 * 开启「跟随系统」时以系统偏好为准，否则看 config.theme（历史上非 light 即 dark）
 */
export function resolveIsDark(theme, followSystem, systemDark) {
  if (followSystem) return systemDark
  return theme !== 'light'
}

/** 十六进制颜色 → { r, g, b }，支持 #rgb / #rrggbb，非法值返回 null */
function parseHex(value) {
  if (typeof value !== 'string') return null
  const hex = value.trim().replace(/^#/, '')
  const full = hex.length === 3 ? hex.split('').map((char) => char + char).join('') : hex
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  }
}

/** { r, g, b } → #rrggbb（小写） */
function rgbToHex({ r, g, b }) {
  const toHex = (channel) => Math.round(channel).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

/** 把颜色按权重向目标色混合：weight 为 0 返回原色，为 1 返回目标色 */
function mixColor(rgb, target, weight) {
  return rgbToHex({
    r: rgb.r + (target.r - rgb.r) * weight,
    g: rgb.g + (target.g - rgb.g) * weight,
    b: rgb.b + (target.b - rgb.b) * weight,
  })
}

/** 归一化主题色：统一小写 6 位十六进制，非法值回退默认主题色 */
export function normalizeThemeColor(value) {
  const rgb = parseHex(value)
  return rgb ? rgbToHex(rgb) : DEFAULT_THEME_COLOR
}

/**
 * 由主题色推导一组 CSS 变量，供 global.css / widgets.css 的 --accent 系列使用：
 * - 深色：主色向白色提亮作为 --accent / --accent-soft，保证深底上的可读性；
 * - 浅色：主色向黑色压暗作为 --accent-strong，白底上对比更稳。
 * 返回值：{ accent, accentStrong, accentSoft, rgb }
 */
export function buildAccentPalette(themeColor, isDark) {
  const rgb = parseHex(themeColor) || parseHex(DEFAULT_THEME_COLOR)
  const white = { r: 255, g: 255, b: 255 }
  const black = { r: 0, g: 0, b: 0 }
  const base = rgbToHex(rgb)
  const palette = isDark
    ? { accent: mixColor(rgb, white, 0.24), accentStrong: base, accentSoft: mixColor(rgb, white, 0.44) }
    : { accent: base, accentStrong: mixColor(rgb, black, 0.14), accentSoft: mixColor(rgb, white, 0.34) }
  return { ...palette, rgb: `${rgb.r}, ${rgb.g}, ${rgb.b}` }
}

/**
 * 把主题色写入根元素 CSS 变量（内联样式优先级高于 :root / [data-theme] 规则）。
 * 组件只负责在主题色或深浅色变化时调用，不自行拼装色值。
 */
export function applyAccentPalette(themeColor, isDark) {
  const palette = buildAccentPalette(themeColor, isDark)
  const style = document.documentElement.style
  style.setProperty('--accent', palette.accent)
  style.setProperty('--accent-strong', palette.accentStrong)
  style.setProperty('--accent-soft', palette.accentSoft)
  style.setProperty('--accent-rgb', palette.rgb)
}