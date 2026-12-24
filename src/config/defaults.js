import { createGroup } from '../utils/groups'
import { HOT_DEFAULT_SUBSCRIPTIONS } from './hotCatalog'

export const STORAGE_KEY = 'itab.newtab.config.v1'
export const CONFIG_VERSION = 3

/** 聚合搜索引擎：url 中的 %s 会被替换为关键词 */
export const SEARCH_ENGINES = [
  { key: 'baidu', name: '百度', short: '百', color: '#2932e1', url: 'https://www.baidu.com/s?wd=%s' },
  { key: 'bing', name: 'Bing', short: 'B', color: '#0f8fd6', url: 'https://www.bing.com/search?q=%s' },
  { key: 'google', name: 'Google', short: 'G', color: '#ea4335', url: 'https://www.google.com/search?q=%s' },
  { key: 'zhihu', name: '知乎', short: '知', color: '#1c6fe8', url: 'https://www.zhihu.com/search?type=content&q=%s' },
  { key: 'bilibili', name: 'B 站', short: 'B', color: '#fb7299', url: 'https://search.bilibili.com/all?keyword=%s' },
  { key: 'github', name: 'GitHub', short: 'GH', color: '#6e7681', url: 'https://github.com/search?q=%s' },
  { key: 'taobao', name: '淘宝', short: '淘', color: '#ff5000', url: 'https://s.taobao.com/search?q=%s' },
]

/** 搜索引擎联想 / 热搜词（离线兜底） */
export const HOT_WORDS = [
  '全国多地迎来降雪',
  '打工人年度总结',
  'React 19 新特性',
  '国产动画电影票房',
  '冬季穿搭指南',
  '新能源汽车销量',
  '演唱会门票开售',
  'AI 编程助手对比',
  '杭州周末去哪儿',
  '年终奖个税计算',
  '世界杯预选赛赛程',
  '居家健身计划',
]

/** 内置壁纸：渐变 / 纯色 */
export const WALLPAPERS = [
  {
    key: 'aurora',
    name: '极光夜',
    preview: 'linear-gradient(135deg,#0f1b3d 0%,#243b6b 38%,#5f6f9c 68%,#c9a7b6 100%)',
    css: 'linear-gradient(135deg,#0f1b3d 0%,#243b6b 38%,#5f6f9c 68%,#c9a7b6 100%)',
  },
  {
    key: 'dusk',
    name: '暮色山海',
    preview: 'linear-gradient(160deg,#0a1220 0%,#1d2a44 35%,#3d4a63 60%,#b98b72 100%)',
    css: 'linear-gradient(160deg,#0a1220 0%,#1d2a44 35%,#3d4a63 60%,#b98b72 100%)',
  },
  {
    key: 'forest',
    name: '雾林',
    preview: 'linear-gradient(150deg,#071b17 0%,#123a30 42%,#2f6b52 74%,#a8c6a0 100%)',
    css: 'linear-gradient(150deg,#071b17 0%,#123a30 42%,#2f6b52 74%,#a8c6a0 100%)',
  },
  {
    key: 'sakura',
    name: '樱粉',
    preview: 'linear-gradient(140deg,#2a1622 0%,#6b3a52 45%,#c98a9c 80%,#f3d6d0 100%)',
    css: 'linear-gradient(140deg,#2a1622 0%,#6b3a52 45%,#c98a9c 80%,#f3d6d0 100%)',
  },
  {
    key: 'ocean',
    name: '深海',
    preview: 'linear-gradient(160deg,#04121f 0%,#0b3550 45%,#1f7a9c 76%,#8fd3e0 100%)',
    css: 'linear-gradient(160deg,#04121f 0%,#0b3550 45%,#1f7a9c 76%,#8fd3e0 100%)',
  },
  {
    key: 'sand',
    name: '暖沙',
    preview: 'linear-gradient(150deg,#2b2118 0%,#6b5540 42%,#c9a882 78%,#f2e2c9 100%)',
    css: 'linear-gradient(150deg,#2b2118 0%,#6b5540 42%,#c9a882 78%,#f2e2c9 100%)',
  },
  {
    key: 'midnight',
    name: '深空',
    preview: 'radial-gradient(120% 120% at 20% 10%,#1b2b4d 0%,#0a0f1a 55%,#05070c 100%)',
    css: 'radial-gradient(120% 120% at 20% 10%,#1b2b4d 0%,#0a0f1a 55%,#05070c 100%)',
  },
  {
    key: 'porcelain',
    name: '瓷白',
    preview: 'linear-gradient(150deg,#e8eef7 0%,#f6f8fc 55%,#dfe7f2 100%)',
    css: 'linear-gradient(150deg,#e8eef7 0%,#f6f8fc 55%,#dfe7f2 100%)',
  },
]

export const SOLID_COLORS = ['#0b0d12', '#171a21', '#232830', '#2c3e50', '#eef1f6', '#f3ece2']

/** 收藏图标形状 / 尺寸（作用于网页收藏小组件） */
export const BOOKMARK_SHAPES = [
  { value: 'soft', label: '圆角' },
  { value: 'circle', label: '圆形' },
  { value: 'square', label: '方形' },
]

/** 收藏 / 面板图标默认尺寸（px）：固定 56，不再提供设置项 */
export const BOOKMARK_ICON_SIZE = 56

/** 收藏图标形状 → 圆角值：网页收藏与面板图标共用 */
export const BOOKMARK_SHAPE_RADIUS = { soft: '10px', circle: '50%', square: '6px' }

/** 读取收藏图标圆角：未知形状回退圆角（soft） */
export function resolveBookmarkRadius(style) {
  return BOOKMARK_SHAPE_RADIUS[style?.shape] || BOOKMARK_SHAPE_RADIUS.soft
}

/** 分组侧边栏配置：位置 / 自动隐藏 / 记住上次分组 / 滚轮切组 / 透明度 / 宽度 */
export const GROUP_SIDEBAR_DEFAULTS = {
  position: 'right',
  autoHide: true,
  rememberGroup: true,
  wheelSwitch: true,
  opacity: 1,
  width: 76,
}

/** 分组侧边栏宽度可调范围（px） */
export const GROUP_SIDEBAR_WIDTH = { min: 50, max: 110, step: 1 }

/** 分组侧边栏透明度可调范围（1 为完全不透明） */
export const GROUP_SIDEBAR_OPACITY = { min: 0.2, max: 1, step: 0.01 }

/** 读取分组侧边栏配置：补默认值、钳制非法值，返回完整可用配置 */
export function resolveGroupSidebar(sidebar) {
  const source = sidebar && typeof sidebar === 'object' ? sidebar : {}
  const width = Number(source.width)
  const opacity = Number(source.opacity)
  return {
    position: source.position === 'left' ? 'left' : 'right',
    autoHide: source.autoHide !== false,
    rememberGroup: source.rememberGroup !== false,
    wheelSwitch: source.wheelSwitch !== false,
    opacity: Number.isFinite(opacity)
      ? Math.min(GROUP_SIDEBAR_OPACITY.max, Math.max(GROUP_SIDEBAR_OPACITY.min, Math.round(opacity * 100) / 100))
      : GROUP_SIDEBAR_DEFAULTS.opacity,
    width: Number.isFinite(width)
      ? Math.min(GROUP_SIDEBAR_WIDTH.max, Math.max(GROUP_SIDEBAR_WIDTH.min, Math.round(width)))
      : GROUP_SIDEBAR_DEFAULTS.width,
  }
}

/** 时钟字体选项 */
export const CLOCK_FONTS = [
  {
    value: 'system',
    label: '系统默认',
    stack:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  },
  { value: 'sans', label: '无衬线', stack: 'Helvetica, Arial, "PingFang SC", "Microsoft YaHei", sans-serif' },
  { value: 'serif', label: '衬线', stack: 'Georgia, "Songti SC", SimSun, serif' },
  { value: 'mono', label: '等宽', stack: '"DIN Alternate", "SFMono-Regular", Consolas, "Courier New", monospace' },
  { value: 'kai', label: '楷体', stack: '"Kaiti SC", KaiTi, STKaiti, serif' },
]

/** 时钟预设颜色 */
export const CLOCK_COLORS = ['#f7f9fc', '#111827', '#7aa2ff', '#ffd166', '#ff8fab', '#7ee0c0']

/** 主题色预设（与设置面板主题色圆点一一对应，首个为默认值） */
export const THEME_COLORS = ['#1681ff', '#fbbe23', '#fc4548', '#2ecc71', '#33c5c5', '#9b59b6', '#f1c40f', '#e67e22', '#e74c3c']
export const DEFAULT_THEME_COLOR = THEME_COLORS[0]

/** 默认书签 */
const BOOKMARKS = [
  { id: 'b1', name: '百度', url: 'https://www.baidu.com', category: '常用' },
  { id: 'b2', name: '知乎', url: 'https://www.zhihu.com', category: '常用' },
  { id: 'b3', name: '哔哩哔哩', url: 'https://www.bilibili.com', category: '常用' },
  { id: 'b4', name: '微博', url: 'https://weibo.com', category: '常用' },
  { id: 'b5', name: '飞书', url: 'https://www.feishu.cn', category: '工作' },
  { id: 'b6', name: 'GitHub', url: 'https://github.com', category: '工作' },
  { id: 'b7', name: '语雀', url: 'https://www.yuque.com', category: '工作' },
  { id: 'b8', name: 'Figma', url: 'https://www.figma.com', category: '工作' },
  { id: 'b9', name: 'MDN', url: 'https://developer.mozilla.org/zh-CN/', category: '学习' },
  { id: 'b10', name: '掘金', url: 'https://juejin.cn', category: '学习' },
  { id: 'b11', name: 'Stack Overflow', url: 'https://stackoverflow.com', category: '学习' },
  { id: 'b12', name: '菜鸟教程', url: 'https://www.runoob.com', category: '学习' },
  { id: 'b13', name: '豆瓣', url: 'https://www.douban.com', category: '娱乐' },
  { id: 'b14', name: '网易云音乐', url: 'https://music.163.com', category: '娱乐' },
  { id: 'b15', name: 'YouTube', url: 'https://www.youtube.com', category: '娱乐' },
  { id: 'b16', name: '小红书', url: 'https://www.xiaohongshu.com', category: '娱乐' },
]

/** 世界时钟城市 */
export const WORLD_CITIES = [
  { name: '北京', zone: 'Asia/Shanghai' },
  { name: '纽约', zone: 'America/New_York' },
  { name: '伦敦', zone: 'Europe/London' },
  { name: '东京', zone: 'Asia/Tokyo' },
]

export function createDefaultConfig() {
  const now = new Date()
  return {
    version: CONFIG_VERSION,
    theme: 'dark',
    followSystem: false,
    themeColor: DEFAULT_THEME_COLOR,
    wallpaper: { type: 'preset', presetKey: 'aurora', image: '', color: '', dim: 30, blur: 0, favorites: [] },
    search: { engine: 'baidu', history: [], customEngines: [] },
    weather: { city: '北京', region: '', latitude: null, longitude: null, cityId: 'city-default', cities: [] },
    work: { startTime: '09:00', offTime: '18:00', monthlySalary: 0, payday: 10 },
    countdown: {
      workdays: [1, 2, 3, 4, 5],
      background: { type: 'color', color: '' },
      textColor: '',
      font: 'system',
      show: { payday: true, friday: true, solarTerm: true, income: true },
      dailyIncome: 0,
    },
    clock: { showDate: true, showWeek: true, showLunar: true, hour24: true, showSeconds: true, size: 100, font: 'system', color: '', bold: false },
    memos: [],
    bookmarks: BOOKMARKS,
    bookmarkStyle: { shape: 'soft' },
    dock: { pinned: ['b1', 'b2', 'b6', 'b4'] },
    /** 热搜榜弹窗「我的订阅」平台列表：顺序即侧栏顺序，可在弹窗内拖拽调整 / 增删 */
    hotList: { subscriptions: [...HOT_DEFAULT_SUBSCRIPTIONS] },
    groupSidebar: { ...GROUP_SIDEBAR_DEFAULTS },
    activeGroupId: 'g-default',
    groups: [createGroup({ id: 'g-default', name: '主页', icon: '🏠' })],
    minimal: false,
    showFooter: true,
    webdav: { url: '', username: '', password: '', lastBackupAt: '' },
    meta: { deviceId: `dev-${Math.random().toString(36).slice(2, 8)}`, createdAt: now.toISOString(), syncedAt: '', weather2x2: true, iconGridUnit: true },
  }
}
