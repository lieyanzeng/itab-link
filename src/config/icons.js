/**
 * 图标编辑器共享常量：「网页收藏」与面板上的单个图标共用同一套模式、Emoji 与配色。
 * 本文件只放纯数据，不引用组件。
 */

/** 图标模式：auto 自动抓取站点图标 / image 自定义图片 / emoji 表情 / letter 文字 */
export const ICON_MODES = [
  { value: 'auto', label: '站点图标' },
  { value: 'image', label: '图片' },
  { value: 'emoji', label: 'Emoji' },
  { value: 'letter', label: '文字' },
]

export const EMOJI_PRESETS = ['🚀', '📚', '💼', '🎨', '🎵', '🛒', '📮', '🧠', '⚡', '🌙', '🍀', '🔥']

export const ICON_COLORS = ['#5b8cff', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#f472b6', '#64748b']
