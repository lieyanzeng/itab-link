/**
 * 小组件尺寸档位：把右键菜单里的尺寸 key 翻译成「这张卡片有多宽多高」。
 * 各小组件据此决定显示哪些内容（标题、工具按钮、副信息、条目数量……），
 * 规则集中在各组件自己的 plan 函数里，本文件只负责尺寸 → 档位的解析。
 */
import { LEGACY_WIDGET_SIZES, WIDGET_SIZES } from '../config/widgets'

/**
 * 空间档位（对应新卡片单元尺寸）：1x1 = 150×150 方卡不再走 xs 极简档，
 * 避免套用旧 70px 小卡的压缩样式；xs 仅保留给未知尺寸的小兜底。
 */
export const SIZE_TIERS = {
  '1x1': 'sm',
  '2x1': 'md',
  '1x2': 'sm',
  '2x2': 'md',
  '2x3': 'lg',
  '4x2': 'lg',
  '4x3': 'xl',
  '6x3': 'xl',
}

/** 未知尺寸的兜底档位：按大号处理，保证内容不缩水 */
export const DEFAULT_TIER = 'lg'

/**
 * 解析尺寸 key → { key, cols, rows, tier, width, height }
 * 兼容旧配置里的数字尺寸（2 → 4x2，4 → 通栏一行）。
 */
export function resolveWidgetSize(sizeKey, fallback = {}) {
  const preset = WIDGET_SIZES.find((item) => item.key === sizeKey)
  if (preset) {
    return {
      key: preset.key,
      cols: preset.cols,
      rows: preset.rows,
      tier: SIZE_TIERS[preset.key] || DEFAULT_TIER,
      width: preset.width,
      height: preset.height,
    }
  }

  const legacy = LEGACY_WIDGET_SIZES[sizeKey]
  if (legacy) {
    return {
      key: legacy.key,
      cols: legacy.cols ?? null,
      rows: legacy.rows ?? null,
      tier: legacy.tier || DEFAULT_TIER,
      width: legacy.width ?? null,
      height: legacy.height ?? null,
    }
  }

  /** 注册表兜底（按 12 列栅格换算）：列数决定档位，高度不参与判断 */
  const cols = fallback.cols ?? null
  return {
    key: '',
    cols,
    rows: null,
    tier: cols && cols <= 2 ? 'md' : DEFAULT_TIER,
    width: null,
    height: fallback.height ?? null,
  }
}
