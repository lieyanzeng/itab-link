import { createGroup } from '../utils/groups'

export const STORAGE_KEY = 'itab.newtab.config.v1'
export const CONFIG_VERSION = 1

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

/** 收藏图标尺寸可调范围（px）：设置滑杆与运行时钳制共用 */
export const BOOKMARK_ICON_SIZE = { min: 30, max: 50, default: 48 }

/** 读取收藏图标尺寸：空值 / 非法值回退默认 48，并钳制在 30~50 */
export function resolveBookmarkIconSize(style) {
  const value = Number(style?.iconSize)
  if (!Number.isFinite(value) || value <= 0) return BOOKMARK_ICON_SIZE.default
  return Math.min(BOOKMARK_ICON_SIZE.max, Math.max(BOOKMARK_ICON_SIZE.min, Math.round(value)))
}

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

/** 热搜榜标签顺序：未列出的平台按 HOT_LISTS 的键顺序追加 */
export const HOT_PLATFORMS = ['weixin', 'douyin', 'weibo', 'baidu', 'zhihu']

/** 热搜榜离线示例数据 */
export const HOT_LISTS = {
  weixin: {
    name: '微信',
    color: '#07c160',
    items: [
      { title: '多地迎来今冬首场降雪，出行提示来了', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=今冬首场降雪' },
      { title: '个人养老金制度扩围，参保人关注这些问题', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=个人养老金' },
      { title: '年度汉字揭晓：哪一个字最能代表这一年', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=年度汉字' },
      { title: '冬季呼吸道疾病高发，医生给出防护建议', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=冬季呼吸道疾病' },
      { title: '年末消费季开启，这些补贴别错过', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=年末消费补贴' },
      { title: '打工人年度总结：有人升职有人转行', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=打工人年度总结' },
      { title: '新能源汽车年检新规落地，车主看过来', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=新能源汽车年检' },
      { title: '寒假时间表陆续公布，家长如何规划', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=寒假时间表' },
      { title: '城市更新提速，老街区变身打卡地', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=城市更新' },
      { title: '冬季运动指南：室内也能高效燃脂', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=冬季运动指南' },
    ],
  },
  weibo: {
    name: '微博',
    color: '#ff8200',
    items: [
      { title: '全国多地迎来今冬首场大范围降雪', hot: '682.4万', url: 'https://s.weibo.com/weibo?q=全国多地迎来降雪' },
      { title: '打工人年度总结报告出炉', hot: '531.7万', url: 'https://s.weibo.com/weibo?q=打工人年度总结' },
      { title: '国产动画电影票房再创新高', hot: '486.2万', url: 'https://s.weibo.com/weibo?q=国产动画电影票房' },
      { title: '年轻人的第一台新能源车怎么选', hot: '402.9万', url: 'https://s.weibo.com/weibo?q=新能源车怎么选' },
      { title: '演唱会门票开售秒空', hot: '358.1万', url: 'https://s.weibo.com/weibo?q=演唱会门票' },
      { title: '高校陆续公布寒假放假时间', hot: '312.6万', url: 'https://s.weibo.com/weibo?q=高校寒假时间' },
      { title: '冬季穿搭的三个关键层次', hot: '287.3万', url: 'https://s.weibo.com/weibo?q=冬季穿搭' },
      { title: '外卖骑手的新春保障计划', hot: '241.8万', url: 'https://s.weibo.com/weibo?q=外卖骑手保障' },
      { title: '宠物经济规模持续增长', hot: '198.5万', url: 'https://s.weibo.com/weibo?q=宠物经济' },
      { title: '城市马拉松带动周边消费', hot: '156.2万', url: 'https://s.weibo.com/weibo?q=城市马拉松' },
    ],
  },
  zhihu: {
    name: '知乎',
    color: '#1c6fe8',
    items: [
      { title: '如何评价今年的年终总结风气？', hot: '4862万', url: 'https://www.zhihu.com/search?type=content&q=年终总结' },
      { title: '年轻人的第一份工作应该看重什么？', hot: '3921万', url: 'https://www.zhihu.com/search?type=content&q=第一份工作' },
      { title: 'AI 编程助手真的能替代初级开发者吗？', hot: '3548万', url: 'https://www.zhihu.com/search?type=content&q=AI编程助手' },
      { title: '长期坚持早起是一种什么体验？', hot: '2987万', url: 'https://www.zhihu.com/search?type=content&q=长期早起' },
      { title: '有哪些让人相见恨晚的效率工具？', hot: '2634万', url: 'https://www.zhihu.com/search?type=content&q=效率工具' },
      { title: '如何在三个月内系统入门前端开发？', hot: '2215万', url: 'https://www.zhihu.com/search?type=content&q=前端入门' },
      { title: '为什么越来越多人选择独居？', hot: '1986万', url: 'https://www.zhihu.com/search?type=content&q=独居' },
      { title: '普通人如何建立自己的知识体系？', hot: '1742万', url: 'https://www.zhihu.com/search?type=content&q=知识体系' },
      { title: '冬季室内运动有哪些推荐？', hot: '1435万', url: 'https://www.zhihu.com/search?type=content&q=冬季室内运动' },
      { title: '如何用一句话总结你的这一年？', hot: '1208万', url: 'https://www.zhihu.com/search?type=content&q=总结这一年' },
    ],
  },
  baidu: {
    name: '百度',
    color: '#2932e1',
    items: [
      { title: '寒潮蓝色预警发布', hot: '498.6万', url: 'https://www.baidu.com/s?wd=寒潮蓝色预警' },
      { title: '年度关键词盘点', hot: '452.3万', url: 'https://www.baidu.com/s?wd=年度关键词' },
      { title: '个人所得税专项附加扣除确认', hot: '412.7万', url: 'https://www.baidu.com/s?wd=个税专项附加扣除' },
      { title: '春运火车票开售时间', hot: '386.4万', url: 'https://www.baidu.com/s?wd=春运火车票' },
      { title: '医保个人账户改革解读', hot: '331.2万', url: 'https://www.baidu.com/s?wd=医保个人账户' },
      { title: '新能源汽车补贴政策', hot: '298.8万', url: 'https://www.baidu.com/s?wd=新能源补贴政策' },
      { title: '冬季流感预防指南', hot: '265.1万', url: 'https://www.baidu.com/s?wd=流感预防' },
      { title: '考研初试成绩查询时间', hot: '231.9万', url: 'https://www.baidu.com/s?wd=考研初试成绩' },
      { title: '房贷利率最新调整', hot: '204.6万', url: 'https://www.baidu.com/s?wd=房贷利率' },
      { title: '各地文旅消费券发放', hot: '178.3万', url: 'https://www.baidu.com/s?wd=文旅消费券' },
    ],
  },
  douyin: {
    name: '抖音',
    color: '#fe2c55',
    items: [
      { title: '这一刻想去东北的欲望达到顶峰', hot: '982.1万', url: 'https://www.douyin.com/search/东北' },
      { title: '打工人的周一早晨真实写照', hot: '864.5万', url: 'https://www.douyin.com/search/打工人的周一' },
      { title: '把家常菜做成米其林的样子', hot: '731.2万', url: 'https://www.douyin.com/search/家常菜' },
      { title: '三分钟看懂今年的流行色', hot: '689.7万', url: 'https://www.douyin.com/search/流行色' },
      { title: '用旧衣服改造冬日暖搭', hot: '612.4万', url: 'https://www.douyin.com/search/旧衣改造' },
      { title: '城市夜跑路线推荐', hot: '548.3万', url: 'https://www.douyin.com/search/夜跑' },
      { title: '普通人也能拍的氛围感照片', hot: '486.9万', url: 'https://www.douyin.com/search/氛围感照片' },
      { title: '工位收纳改造挑战', hot: '421.6万', url: 'https://www.douyin.com/search/工位收纳' },
      { title: '一分钟学会的早餐搭配', hot: '387.2万', url: 'https://www.douyin.com/search/早餐搭配' },
      { title: '周末城市漫步打卡地图', hot: '341.8万', url: 'https://www.douyin.com/search/城市漫步' },
    ],
  },
}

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
    wallpaper: { type: 'preset', presetKey: 'aurora', image: '', dim: 30, blur: 0 },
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
    bookmarkStyle: { shape: 'soft', iconSize: BOOKMARK_ICON_SIZE.default },
    dock: { pinned: ['b1', 'b2', 'b6', 'b4'] },
    groupSidebar: { ...GROUP_SIDEBAR_DEFAULTS },
    activeGroupId: 'g-default',
    groups: [createGroup({ id: 'g-default', name: '主页', icon: '🏠' })],
    minimal: false,
    showFooter: true,
    webdav: { url: '', username: '', password: '', lastBackupAt: '' },
    meta: { deviceId: `dev-${Math.random().toString(36).slice(2, 8)}`, createdAt: now.toISOString(), syncedAt: '' },
  }
}
