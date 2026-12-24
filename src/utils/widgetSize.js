/**
 * 小组件尺寸档位：把右键菜单里的尺寸 key 翻译成「这张卡片有多宽多高」。
 * 各小组件据此决定显示哪些内容（标题、工具按钮、副信息、条目数量……），
 * 规则集中在各组件自己的 plan 函数里，本文件只负责尺寸 → 档位的解析。
 */
import { normalizeWidgetSizeKey, WIDGET_SIZES } from '../config/widgets'

/**
 * 空间档位（对应新卡片单元尺寸）：1x1 / 1x2 窄卡用 sm，2x1 / 2x2 用 md，4x2 宽卡用 lg。
 * 尺寸 key 只会是 WIDGET_SIZES 里的 5 种之一（旧 key 已在 resolveWidgetSize 内归一化）。
 */
export const SIZE_TIERS = {
  '1x1': 'sm',
  '2x1': 'md',
  '1x2': 'sm',
  '2x2': 'md',
  '4x2': 'lg',
}

/**
 * 兜底预设 key：未知尺寸按注册表回退的宽高挑一个最接近的合法预设，保证永不落入非 5 种尺寸形态。
 */
function fallbackPresetKey(fallback = {}) {
  const cols = fallback.cols ?? 1
  const height = fallback.height ?? 150
  if (cols >= 4 || height >= 300) {
    if (height >= 300) return cols >= 4 ? '4x2' : cols <= 1 ? '1x2' : '2x2'
    return '4x2'
  }
  if (cols <= 1) return '1x1'
  return '2x1'
}

/**
 * 解析尺寸 key → { key, cols, rows, tier, width, height }。
 * 兼容旧配置（2/4/full/2x3/4x3/6x3 自动映射），返回值 key 恒为 5 种合法预设之一。
 */
export function resolveWidgetSize(sizeKey, fallback = {}) {
  const normalized = normalizeWidgetSizeKey(sizeKey) || fallbackPresetKey(fallback)
  const preset = WIDGET_SIZES.find((item) => item.key === normalized) || WIDGET_SIZES[0]
  return {
    key: preset.key,
    cols: preset.cols,
    rows: preset.rows,
    tier: SIZE_TIERS[preset.key] || 'lg',
    width: preset.width,
    height: preset.height,
  }
}
