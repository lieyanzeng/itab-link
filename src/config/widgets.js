/**
 * 小组件注册表：面板渲染顺序、设置里的名称与说明、默认显隐、默认布局都从这里读取。
 * 新增组件只需 ① 新建组件文件 ② 在此登记 ③ 在 WidgetBoard 的 NODES 里挂载组件。
 * 本文件只放纯数据，不引用组件，避免与 defaults.js 形成循环依赖。
 */

/** 行高单位与栅格间距（参考 iTab 卡片网格）：1 行 = 150px，行/列间距统一 30px（下方标题落在行间距内） */
export const ROW_HEIGHT = 150
export const ROW_GAP = 30

/**
 * 卡片尺寸单元（参考布局）：1 格 = 150px × 150px 方卡，每多一格加一个单元和 30px 间距。
 * 1x1 = 150×150 方卡，2x1 = 330×150 宽卡（与参考布局的方卡 / 宽卡尺寸一致），保留原 key 兼容已有配置。
 */
const CELL_WIDTH = 150
const CELL_HEIGHT = 150
const CELL_GAP = 30

const spanSize = (cols, rows) => ({
  cols,
  rows,
  width: cols * CELL_WIDTH + (cols - 1) * CELL_GAP,
  height: rows * CELL_HEIGHT + (rows - 1) * CELL_GAP,
})

/** 右键菜单可选的布局尺寸（仅这 5 种）：1x1 / 2x1 / 1x2 / 2x2 / 4x2 */
export const WIDGET_SIZES = [
  { key: '1x1', label: '1x1', ...spanSize(1, 1) },
  { key: '2x1', label: '2x1', ...spanSize(2, 1) },
  { key: '1x2', label: '1x2', ...spanSize(1, 2) },
  { key: '2x2', label: '2x2', ...spanSize(2, 2) },
  { key: '4x2', label: '4x2', ...spanSize(4, 2) },
]

export const WIDGET_SIZE_KEYS = new Set(WIDGET_SIZES.map((item) => item.key))

/** 已废弃尺寸 key → 最接近的合法尺寸：旧版数字 key、通栏 full 与 2x3/4x3/6x3 统一收敛到上述 5 种 */
const LEGACY_SIZE_ALIASES = {
  2: '2x1',
  4: '2x1',
  full: '2x1',
  '2x3': '2x2',
  '4x3': '4x2',
  '6x3': '4x2',
}

/** 把任意历史尺寸 key 归一化为 5 种合法 key 之一；无法识别时返回 null 交由调用方兜底 */
export function normalizeWidgetSizeKey(key) {
  if (WIDGET_SIZE_KEYS.has(key)) return key
  const alias = LEGACY_SIZE_ALIASES[key]
  return alias && WIDGET_SIZE_KEYS.has(alias) ? alias : null
}

/** 「添加图标 → 小组件」面板的分类标签，顺序即展示顺序 */
export const WIDGET_CATEGORIES = ['全部', '效率', '工具', '生活', '资讯']

/**
 * layout 为初始化时的默认布局（对应 WIDGET_SIZES 的 key）；size 为未匹配到布局预设时的栅格兜底；
 * category / emoji / hue 仅用于「添加图标」弹窗里的小组件卡片展示（分类筛选与预览配色）。
 */
export const WIDGETS = [
  { key: 'weather', name: '天气预报', desc: '实时天气、最高最低温与未来六天趋势', className: 'w-weather', layout: '1x1', size: { cols: 1, height: 150 }, category: '生活', emoji: '🌤️', hue: 205 },
  { key: 'hot', name: '热搜榜', desc: '微信 / 抖音 / 微博 / 百度 / 知乎 热榜聚合', className: 'w-hot', layout: '2x1', size: { cols: 2, height: 150 }, category: '资讯', emoji: '🔥', hue: 14 },
  { key: 'countdown', name: '下班倒计时', desc: '下班倒计时、发薪日、节气与今日收入', className: 'w-countdown', layout: '2x1', size: { cols: 2, height: 150 }, category: '效率', emoji: '⏳', hue: 32 },
  { key: 'almanac', name: '旧历', desc: '公历日期、周次与农历日期', className: 'w-almanac', layout: '1x1', size: { cols: 1, height: 150 }, category: '生活', emoji: '📅', hue: 4 },
  { key: 'dock', name: '图标 Dock', desc: '书签管理、分类文件夹、云端与固定站点', className: 'w-dock', layout: '1x1', size: { cols: 1, height: 150 }, category: '工具', emoji: '🧩', hue: 262 },
  { key: 'bookmarks', name: '网页收藏', desc: '收藏常用网站，支持自定义图标与分类管理', className: 'w-bookmarks', layout: '1x1', size: { cols: 1, height: 150 }, category: '效率', emoji: '📚', hue: 222 },
  { key: 'calendar', name: '日历', desc: '月历视图与当日信息', className: 'w-calendar', layout: '2x2', size: { cols: 2, height: 330 }, category: '效率', emoji: '🗓️', hue: 152 },
  { key: 'memo', name: '备忘录', desc: '随手记录灵感与待办，支持搜索、新建与编辑', className: 'w-memo', layout: '1x1', size: { cols: 1, height: 150 }, category: '效率', emoji: '📝', hue: 38 },
  { key: 'quick', name: '快捷操作', desc: '极简模式、壁纸与配置导入导出', className: 'w-quick', layout: '1x1', size: { cols: 1, height: 150 }, category: '工具', emoji: '⚡', hue: 48 },
  { key: 'world', name: '世界时钟', desc: '四座城市时区实时对照', className: 'w-world', layout: '1x1', size: { cols: 1, height: 150 }, category: '工具', emoji: '🌍', hue: 190 },
]
