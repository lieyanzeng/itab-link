/**
 * 小组件注册表：面板渲染顺序、设置里的名称与说明、默认显隐、默认布局都从这里读取。
 * 新增组件只需 ① 新建组件文件 ② 在此登记 ③ 在 WidgetBoard 的 NODES 里挂载组件。
 * 本文件只放纯数据，不引用组件，避免与 defaults.js 形成循环依赖。
 */

/** 基础单元 = 图标大小（56px）：1x1 组件与图标同尺寸，行/列间距统一 30px（下方标题落在行间距内） */
export const CELL_SIZE = 56
export const ROW_HEIGHT = CELL_SIZE
export const ROW_GAP = 30

/**
 * 卡片尺寸单元：1 格 = 56px × 56px（与图标等大），每多一格加一个单元和 30px 间距。
 * 1x1 = 56×56 迷你卡（图标大小），2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，2x2 = 142×142 方卡，4x2 = 314×142 宽卡。
 * visual 为旧版视觉档位 key：用于复用各组件既有的内容计划与样式（如 2x2 卡片沿用旧 1x1 方卡内容）。
 */
const CELL_WIDTH = CELL_SIZE
const CELL_HEIGHT = CELL_SIZE
const CELL_GAP = 30

const spanSize = (cols, rows) => ({
  cols,
  rows,
  width: cols * CELL_WIDTH + (cols - 1) * CELL_GAP,
  height: rows * CELL_HEIGHT + (rows - 1) * CELL_GAP,
})

/** 右键菜单可选的布局尺寸（仅这 5 种）：1x1 / 2x1 / 1x2 / 2x2 / 4x2，1x1 与图标等大 */
export const WIDGET_SIZES = [
  { key: '1x1', label: '1x1', visual: 'mini', ...spanSize(1, 1) },
  { key: '2x1', label: '2x1', visual: 'bar', ...spanSize(2, 1) },
  { key: '1x2', label: '1x2', visual: 'column', ...spanSize(1, 2) },
  { key: '2x2', label: '2x2', visual: '1x1', ...spanSize(2, 2) },
  { key: '4x2', label: '4x2', visual: '2x1', ...spanSize(4, 2) },
]

export const WIDGET_SIZE_KEYS = new Set(WIDGET_SIZES.map((item) => item.key))

/** 已废弃尺寸 key → 最接近的合法尺寸（与新 key 同名的旧语义 key 由配置一次性迁移处理） */
const LEGACY_SIZE_ALIASES = {
  2: '4x2',
  4: '4x2',
  full: '4x2',
  '2x3': '4x2',
  '4x3': '4x2',
  '6x3': '4x2',
  /** 上一版 6 档尺寸（2x4 / 4x4 / 8x2）收敛到 5 种合法尺寸 */
  '2x4': '1x2',
  '4x4': '4x2',
  '8x2': '4x2',
}

/**
 * 旧版尺寸（1 格 = 150px）→ 图标单元尺寸（1 格 = 56px）：
 * 旧 1x1 方卡（150×150）= 新 2x2，旧 2x1 宽卡（330×150）= 新 4x2，旧 2x2 大方卡（330×330）收敛为新 4x2。
 * 仅用于旧配置一次性迁移，避免把新格式的 1x1（56×56）误映射成 2x2。
 */
export const LEGACY_TO_ICON_SIZE = {
  '1x1': '2x2',
  '2x1': '4x2',
  '1x2': '1x2',
  '2x2': '4x2',
  '4x2': '4x2',
  2: '4x2',
  4: '4x2',
  full: '4x2',
  '2x3': '4x2',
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
 * category / hue 仅用于「添加图标」弹窗里的小组件卡片展示（分类筛选与预览配色）。
 */
export const WIDGETS = [
  { key: 'weather', name: '天气预报', desc: '实时天气、最高最低温与未来六天趋势', className: 'w-weather', layout: '4x2', size: { cols: 4, height: 142 }, category: '生活', hue: 205 },
  { key: 'hot', name: '热搜榜', desc: '微信 / 抖音 / 微博 / 百度 / 知乎 热榜聚合', className: 'w-hot', layout: '4x2', size: { cols: 4, height: 142 }, category: '资讯', hue: 14 },
  { key: 'countdown', name: '下班倒计时', desc: '下班倒计时、发薪日、节气与今日收入', className: 'w-countdown', layout: '4x2', size: { cols: 4, height: 142 }, category: '效率', hue: 32 },
  { key: 'days', name: '倒数日', desc: '纪念日、节日与目标倒计时，支持分类管理', className: 'w-days', layout: '4x2', size: { cols: 4, height: 142 }, category: '生活', hue: 336 },
  { key: 'almanac', name: '旧历', desc: '公历日期、周次与农历日期', className: 'w-almanac', layout: '2x2', size: { cols: 2, height: 142 }, category: '生活', hue: 4 },
  { key: 'dock', name: '图标 Dock', desc: '书签管理、分类文件夹、云端与固定站点', className: 'w-dock', layout: '2x2', size: { cols: 2, height: 142 }, category: '工具', hue: 262 },
  { key: 'bookmarks', name: '网页收藏', desc: '收藏常用网站，支持自定义图标与分类管理', className: 'w-bookmarks', layout: '2x2', size: { cols: 2, height: 142 }, category: '效率', hue: 222 },
  { key: 'calendar', name: '日历', desc: '月历视图与当日信息', className: 'w-calendar', layout: '4x2', size: { cols: 4, height: 142 }, category: '效率', hue: 152 },
  { key: 'memo', name: '备忘录', desc: '随手记录灵感与待办，支持搜索、新建与编辑', className: 'w-memo', layout: '2x2', size: { cols: 2, height: 142 }, category: '效率', hue: 38 },
  { key: 'todo', name: '待办事项', desc: '待办清单、到期提醒、重要标记与回收站', className: 'w-todo', layout: '4x2', size: { cols: 4, height: 142 }, category: '效率', hue: 214 },
  { key: 'quick', name: '快捷操作', desc: '极简模式、壁纸与配置导入导出', className: 'w-quick', layout: '2x2', size: { cols: 2, height: 142 }, category: '工具', hue: 48 },
  { key: 'world', name: '世界时钟', desc: '四座城市时区实时对照', className: 'w-world', layout: '2x2', size: { cols: 2, height: 142 }, category: '工具', hue: 190 },
  { key: 'crypto', name: '加密工具', desc: 'Base64 / URL 编解码与 MD2 / MD4 / MD5 摘要', className: 'w-crypto', layout: '2x2', size: { cols: 2, height: 142 }, category: '工具', hue: 252 },
]
