/**
 * 小组件注册表：面板渲染顺序、设置里的名称与说明、默认显隐都从这里读取。
 * 新增组件只需 ① 新建组件文件 ② 在此登记 ③ 在 WidgetBoard 的 NODES 里挂载 ④ 在 widgets.css 加占位样式。
 * 本文件只放纯数据，不引用组件，避免与 defaults.js 形成循环依赖。
 */
export const WIDGETS = [
  { key: 'weather', name: '天气预报', desc: '实时天气、最高最低温与未来六天趋势', className: 'w-weather' },
  { key: 'hot', name: '热搜榜', desc: '微信 / 抖音 / 微博 / 百度 / 知乎 热榜聚合', className: 'w-hot' },
  { key: 'countdown', name: '下班倒计时', desc: '下班倒计时、发薪日、节气与今日收入', className: 'w-countdown' },
  { key: 'almanac', name: '旧历', desc: '公历日期、周次与农历日期', className: 'w-almanac' },
  { key: 'dock', name: '图标 Dock', desc: '书签管理、分类文件夹、云端与固定站点', className: 'w-dock' },
  { key: 'bookmarks', name: '网页收藏', desc: '收藏常用网站，支持自定义图标与分类管理', className: 'w-bookmarks' },
  { key: 'calendar', name: '日历', desc: '月历视图与当日信息', className: 'w-calendar' },
  { key: 'quick', name: '快捷操作', desc: '极简模式、壁纸与配置导入导出', className: 'w-quick' },
  { key: 'world', name: '世界时钟', desc: '四座城市时区实时对照', className: 'w-world' },
]
