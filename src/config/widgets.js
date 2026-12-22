/**
 * 小组件注册表：面板渲染顺序、设置里的名称与说明、默认显隐、默认尺寸都从这里读取。
 * 新增组件只需 ① 新建组件文件 ② 在此登记 ③ 在 WidgetBoard 的 NODES 里挂载组件。
 * 本文件只放纯数据，不引用组件，避免与 defaults.js 形成循环依赖。
 */

/** 行高单位与栅格间距：1 行 = 242px，2 行 = 242 × 2 + 16 */
export const ROW_HEIGHT = 242
export const ROW_GAP = 16

/** 右键菜单可选的布局尺寸：1x1 = 70px × 80px，其余按单元倍数计算 */
export const WIDGET_SIZES = [
  { key: '1x1', label: '1x1', width: 70, height: 80 },
  { key: '2x1', label: '2x1', width: 140, height: 80 },
  { key: '1x2', label: '1x2', width: 70, height: 160 },
  { key: '2x2', label: '2x2', width: 140, height: 160 },
  { key: '4x2', label: '4x2', width: 280, height: 160 },
  { key: '4x3', label: '4x3', width: 280, height: 240 },
  { key: '6x3', label: '6x3', width: 420, height: 240 },
]

/** 兼容旧配置里保存的尺寸 key：2 等价于 4x2，4 为通栏 1 行 */
export const LEGACY_WIDGET_SIZES = {
  '2': { key: '4x2', width: 280, height: 160 },
  '4': { key: '', cols: 12, height: ROW_HEIGHT },
}

/** size.cols 为 12 列栅格跨度，size.height 为默认高度（数字像素或 'auto'） */
export const WIDGETS = [
  { key: 'weather', name: '天气预报', desc: '实时天气、最高最低温与未来六天趋势', className: 'w-weather', size: { cols: 3, height: 242 } },
  { key: 'hot', name: '热搜榜', desc: '微信 / 抖音 / 微博 / 百度 / 知乎 热榜聚合', className: 'w-hot', size: { cols: 4, height: 242 } },
  { key: 'countdown', name: '下班倒计时', desc: '下班倒计时、发薪日、节气与今日收入', className: 'w-countdown', size: { cols: 3, height: 242 } },
  { key: 'almanac', name: '旧历', desc: '公历日期、周次与农历日期', className: 'w-almanac', size: { cols: 2, height: 242 } },
  { key: 'dock', name: '图标 Dock', desc: '书签管理、分类文件夹、云端与固定站点', className: 'w-dock', size: { cols: 12, height: 'auto' } },
  { key: 'bookmarks', name: '网页收藏', desc: '收藏常用网站，支持自定义图标与分类管理', className: 'w-bookmarks', size: { cols: 4, height: 412 } },
  { key: 'calendar', name: '日历', desc: '月历视图与当日信息', className: 'w-calendar', size: { cols: 4, height: 412 } },
  { key: 'quick', name: '快捷操作', desc: '极简模式、壁纸与配置导入导出', className: 'w-quick', size: { cols: 4, height: 412 } },
  { key: 'world', name: '世界时钟', desc: '四座城市时区实时对照', className: 'w-world', size: { cols: 12, height: 'auto' } },
]
