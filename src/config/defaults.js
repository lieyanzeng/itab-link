import { createGroup } from '../utils/groups'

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

/** 热搜榜标签顺序：未列出的平台按 HOT_LISTS 的键顺序追加 */
export const HOT_PLATFORMS = ['weixin', 'douyin', 'weibo', 'baidu', 'zhihu']

/** 热搜榜离线示例数据 */
export const HOT_LISTS = {
  weixin: {
    name: '微信',
    color: '#07c160',
    board: '24h热文榜',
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
      { title: '冬日里的城市书房，成了年轻人的充电站', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=城市书房' },
      { title: '每天步行八千步，身体会发生哪些变化', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=每天步行八千步' },
      { title: '年货采购清单来了，这些好物最受欢迎', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=年货采购清单' },
      { title: '通勤族必看：冬季地铁出行小贴士', hot: '10.0万', url: 'https://weixin.sogou.com/weixin?type=2&query=冬季地铁出行' },
    ],
  },
  weibo: {
    name: '微博',
    color: '#ff8200',
    board: '热搜榜',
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
      { title: '年轻人为什么爱上逛菜市场', hot: '142.7万', url: 'https://s.weibo.com/weibo?q=年轻人逛菜市场' },
      { title: '冬日限定美景打卡地', hot: '128.4万', url: 'https://s.weibo.com/weibo?q=冬日美景打卡' },
      { title: '今年你读完了几本书', hot: '116.9万', url: 'https://s.weibo.com/weibo?q=今年读了几本书' },
      { title: '下班后的两小时怎么安排', hot: '103.5万', url: 'https://s.weibo.com/weibo?q=下班后的两小时' },
    ],
  },
  zhihu: {
    name: '知乎',
    color: '#1c6fe8',
    board: '热榜',
    glyph: '知',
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
      { title: '有哪些看似普通却很实用的生活技巧？', hot: '1086万', url: 'https://www.zhihu.com/search?type=content&q=实用生活技巧' },
      { title: '长期坚持阅读会带来怎样的改变？', hot: '962万', url: 'https://www.zhihu.com/search?type=content&q=长期阅读' },
      { title: '如何高效地整理自己的手机相册？', hot: '874万', url: 'https://www.zhihu.com/search?type=content&q=整理手机相册' },
      { title: '一个人旅行需要注意哪些事情？', hot: '785万', url: 'https://www.zhihu.com/search?type=content&q=一个人旅行' },
    ],
  },
  baidu: {
    name: '百度',
    color: '#2932e1',
    board: '实时热点',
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
      { title: '冬季室内取暖注意事项', hot: '162.4万', url: 'https://www.baidu.com/s?wd=冬季取暖注意事项' },
      { title: '家常菜谱大全', hot: '148.9万', url: 'https://www.baidu.com/s?wd=家常菜谱大全' },
      { title: '年终总结怎么写', hot: '136.2万', url: 'https://www.baidu.com/s?wd=年终总结怎么写' },
      { title: '适合冬天的室内运动', hot: '124.7万', url: 'https://www.baidu.com/s?wd=冬季室内运动' },
    ],
  },
  douyin: {
    name: '抖音',
    color: '#fe2c55',
    board: '热点榜',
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
      { title: '把普通日子过成诗', hot: '312.6万', url: 'https://www.douyin.com/search/普通日子' },
      { title: '冬日街头美食地图', hot: '286.4万', url: 'https://www.douyin.com/search/冬日街头美食' },
      { title: '家里的旧物改造小妙招', hot: '261.8万', url: 'https://www.douyin.com/search/旧物改造' },
      { title: '下班后的松弛感', hot: '239.5万', url: 'https://www.douyin.com/search/下班后的松弛感' },
    ],
  },
  toutiao: {
    name: '今日头条',
    color: '#f04142',
    board: '热点榜',
    glyph: '头',
    items: [
      { title: '冬季居家取暖安全指南，这些细节别忽略', hot: '986.2万', url: 'https://www.toutiao.com/search/?keyword=冬季取暖安全' },
      { title: '年轻人开始流行“反向旅游”', hot: '874.5万', url: 'https://www.toutiao.com/search/?keyword=反向旅游' },
      { title: '专家建议每天保持半小时户外活动', hot: '792.3万', url: 'https://www.toutiao.com/search/?keyword=户外活动' },
      { title: '家常菜里的营养搭配技巧', hot: '705.8万', url: 'https://www.toutiao.com/search/?keyword=家常菜营养搭配' },
      { title: '新能源汽车冬季续航实测', hot: '642.1万', url: 'https://www.toutiao.com/search/?keyword=新能源冬季续航' },
      { title: '职场新人如何快速适应工作节奏', hot: '588.4万', url: 'https://www.toutiao.com/search/?keyword=职场新人' },
      { title: '城市公园里的冬日烟火气', hot: '521.6万', url: 'https://www.toutiao.com/search/?keyword=城市公园' },
      { title: '手机摄影入门：构图的三个小技巧', hot: '463.2万', url: 'https://www.toutiao.com/search/?keyword=手机摄影构图' },
      { title: '年终奖到手后怎么规划更合理', hot: '418.7万', url: 'https://www.toutiao.com/search/?keyword=年终奖规划' },
      { title: '周末短途游目的地推荐', hot: '372.9万', url: 'https://www.toutiao.com/search/?keyword=周末短途游' },
    ],
  },
  kr36: {
    name: '36氪',
    color: '#1f6fff',
    board: '24h热榜',
    glyph: '36',
    items: [
      { title: '这届年轻人，开始为“情绪价值”买单', hot: '98.6万', url: 'https://36kr.com/search/articles/情绪价值' },
      { title: 'AI 应用落地，中小企业如何低成本试水', hot: '92.3万', url: 'https://36kr.com/search/articles/AI应用落地' },
      { title: '新消费品牌集体转向线下门店', hot: '87.5万', url: 'https://36kr.com/search/articles/新消费线下门店' },
      { title: '远程办公工具的下一个增长点', hot: '81.4万', url: 'https://36kr.com/search/articles/远程办公' },
      { title: '从实验室到货架：硬科技创业的慢生意', hot: '76.8万', url: 'https://36kr.com/search/articles/硬科技创业' },
      { title: '咖啡价格战之后，独立咖啡馆靠什么留住客人', hot: '71.2万', url: 'https://36kr.com/search/articles/独立咖啡馆' },
      { title: '二手经济升温，闲置交易平台迎来新机会', hot: '66.9万', url: 'https://36kr.com/search/articles/二手经济' },
      { title: '出海观察：小家电在东南亚卖爆了', hot: '61.5万', url: 'https://36kr.com/search/articles/小家电出海' },
      { title: '智能硬件创业，供应链才是隐形门槛', hot: '57.3万', url: 'https://36kr.com/search/articles/智能硬件供应链' },
      { title: '年终盘点：今年最值得关注的十个商业趋势', hot: '52.7万', url: 'https://36kr.com/search/articles/年度商业趋势' },
    ],
  },
  ithome: {
    name: 'IT之家',
    color: '#d93a3a',
    board: '热榜',
    glyph: 'IT',
    items: [
      { title: '新款轻薄本集中发布，续航与散热成比拼焦点', hot: '68.4万', url: 'https://www.ithome.com/search/?keyword=轻薄本' },
      { title: '开源大模型迎来新一轮更新', hot: '64.2万', url: 'https://www.ithome.com/search/?keyword=开源大模型' },
      { title: '手机厂商加速布局端侧 AI', hot: '61.8万', url: 'https://www.ithome.com/search/?keyword=端侧AI' },
      { title: '固态电池量产时间表再引关注', hot: '58.3万', url: 'https://www.ithome.com/search/?keyword=固态电池' },
      { title: '国产操作系统生态适配进展如何', hot: '54.9万', url: 'https://www.ithome.com/search/?keyword=国产操作系统' },
      { title: '机械键盘怎么选？三种轴体一次讲清', hot: '51.6万', url: 'https://www.ithome.com/search/?keyword=机械键盘' },
      { title: '家用 NAS 入门：从选盘到备份', hot: '47.2万', url: 'https://www.ithome.com/search/?keyword=家用NAS' },
      { title: '显示器高刷与色准，哪个更重要', hot: '43.8万', url: 'https://www.ithome.com/search/?keyword=显示器高刷' },
      { title: '智能家居互联互通还有多远', hot: '40.5万', url: 'https://www.ithome.com/search/?keyword=智能家居互联' },
      { title: '本周数码新品盘点', hot: '36.7万', url: 'https://www.ithome.com/search/?keyword=数码新品' },
    ],
  },
  sspai: {
    name: '少数派',
    color: '#d33a2c',
    board: '热门文章',
    glyph: '派',
    items: [
      { title: '用这套方法，我把桌面收拾得井井有条', hot: '32.6万', url: 'https://sspai.com/search/post/桌面整理' },
      { title: '我的 2026 年度效率工具清单', hot: '30.8万', url: 'https://sspai.com/search/post/效率工具' },
      { title: '从零开始搭建个人知识库', hot: '29.4万', url: 'https://sspai.com/search/post/个人知识库' },
      { title: '让手机少一点打扰的五个设置', hot: '27.9万', url: 'https://sspai.com/search/post/手机设置' },
      { title: '一份适合新手的阅读管理方案', hot: '26.1万', url: 'https://sspai.com/search/post/阅读管理' },
      { title: '通勤路上也能完成的高效小事', hot: '24.7万', url: 'https://sspai.com/search/post/通勤效率' },
      { title: '用日历块规划一周，告别临时抱佛脚', hot: '23.2万', url: 'https://sspai.com/search/post/日历规划' },
      { title: '记账三个月后，我改掉了这些消费习惯', hot: '21.8万', url: 'https://sspai.com/search/post/记账' },
      { title: '桌面线材整理实战', hot: '20.3万', url: 'https://sspai.com/search/post/线材整理' },
      { title: '那些用了就回不去的小工具', hot: '18.9万', url: 'https://sspai.com/search/post/小工具' },
    ],
  },
  qbitai: {
    name: '量子位',
    color: '#5b5bf0',
    board: '热榜',
    glyph: 'Q',
    items: [
      { title: '多模态大模型再进化，能看懂视频也能操作软件', hot: '45.2万', url: 'https://www.qbitai.com/?s=多模态大模型' },
      { title: 'AI 智能体开始接管重复性办公任务', hot: '42.7万', url: 'https://www.qbitai.com/?s=AI智能体' },
      { title: '开源社区发布轻量级推理框架', hot: '40.1万', url: 'https://www.qbitai.com/?s=推理框架' },
      { title: '具身智能机器人走进工厂实训', hot: '38.6万', url: 'https://www.qbitai.com/?s=具身智能' },
      { title: 'AI 辅助编程工具渗透率持续提升', hot: '36.9万', url: 'https://www.qbitai.com/?s=AI编程' },
      { title: '大模型价格战之后，应用层机会在哪', hot: '34.3万', url: 'https://www.qbitai.com/?s=大模型应用' },
      { title: '语音合成新进展：语气和停顿更自然', hot: '31.8万', url: 'https://www.qbitai.com/?s=语音合成' },
      { title: '高校纷纷开设人工智能通识课', hot: '29.5万', url: 'https://www.qbitai.com/?s=人工智能通识课' },
      { title: '图像生成模型在创意设计中的新玩法', hot: '27.1万', url: 'https://www.qbitai.com/?s=图像生成' },
      { title: '边缘端小模型，让离线 AI 成为可能', hot: '24.6万', url: 'https://www.qbitai.com/?s=端侧小模型' },
    ],
  },
  jiqizhixin: {
    name: '机器之心',
    color: '#0f6bff',
    board: '热榜',
    glyph: '机',
    items: [
      { title: '新一代视觉模型在复杂场景下表现更稳', hot: '39.4万', url: 'https://www.jiqizhixin.com/search?q=视觉模型' },
      { title: '强化学习在机器人控制中的新突破', hot: '37.2万', url: 'https://www.jiqizhixin.com/search?q=强化学习机器人' },
      { title: '大模型长文本能力评测结果出炉', hot: '35.6万', url: 'https://www.jiqizhixin.com/search?q=长文本评测' },
      { title: '多智能体协作框架受到开发者关注', hot: '33.1万', url: 'https://www.jiqizhixin.com/search?q=多智能体' },
      { title: '模型压缩技术让推理成本继续下降', hot: '31.4万', url: 'https://www.jiqizhixin.com/search?q=模型压缩' },
      { title: '学术圈热议：如何评估大模型的真实推理能力', hot: '29.8万', url: 'https://www.jiqizhixin.com/search?q=推理能力评测' },
      { title: '端侧部署成为大模型落地关键战场', hot: '27.5万', url: 'https://www.jiqizhixin.com/search?q=端侧部署' },
      { title: '从论文到产品：AI 研究成果转化观察', hot: '25.2万', url: 'https://www.jiqizhixin.com/search?q=研究成果转化' },
      { title: '开源数据集推动中文多模态研究', hot: '23.7万', url: 'https://www.jiqizhixin.com/search?q=中文多模态' },
      { title: '对话系统评测新标准发布', hot: '21.3万', url: 'https://www.jiqizhixin.com/search?q=对话系统评测' },
    ],
  },
  douban: {
    name: '豆瓣',
    color: '#2e963d',
    board: '热门讨论',
    glyph: '豆',
    items: [
      { title: '你今年看过最难忘的一部电影是？', hot: '28.6万', url: 'https://www.douban.com/search?q=年度电影' },
      { title: '独居生活的第 100 天，我都准备了什么', hot: '26.4万', url: 'https://www.douban.com/search?q=独居生活' },
      { title: '分享一道冬天怎么吃都不腻的家常菜', hot: '24.8万', url: 'https://www.douban.com/search?q=冬季家常菜' },
      { title: '有哪些便宜但提升幸福感的小物', hot: '23.1万', url: 'https://www.douban.com/search?q=提升幸福感的小物' },
      { title: '今年读到最好的一本书', hot: '21.7万', url: 'https://www.douban.com/search?q=年度好书' },
      { title: '周末一个人可以做的十件小事', hot: '20.2万', url: 'https://www.douban.com/search?q=周末一个人' },
      { title: '租房改造记录：花小钱也能住得舒服', hot: '18.9万', url: 'https://www.douban.com/search?q=租房改造' },
      { title: '坚持早睡一个月后，我的变化', hot: '17.3万', url: 'https://www.douban.com/search?q=早睡' },
      { title: '最近单曲循环的一首歌', hot: '15.8万', url: 'https://www.douban.com/search?q=单曲循环' },
      { title: '你的城市冬天有什么必吃美食', hot: '14.2万', url: 'https://www.douban.com/search?q=冬季美食' },
    ],
  },
  bilibili: {
    name: '哔哩哔哩',
    color: '#fb7299',
    board: '热门榜',
    items: [
      { title: '冬日暖胃汤品合集，新手也能一次成功', hot: '542.3万', url: 'https://search.bilibili.com/all?keyword=冬日暖胃汤' },
      { title: '手账入门：把平凡日子认真记录下来', hot: '498.6万', url: 'https://search.bilibili.com/all?keyword=手账入门' },
      { title: '一个人住的第 N 天：小厨房改造', hot: '463.1万', url: 'https://search.bilibili.com/all?keyword=小厨房改造' },
      { title: '跟着镜头逛一逛冬天的菜市场', hot: '421.7万', url: 'https://search.bilibili.com/all?keyword=冬天的菜市场' },
      { title: '零基础学水彩，第一课画一片叶子', hot: '387.4万', url: 'https://search.bilibili.com/all?keyword=零基础水彩' },
      { title: '那些年被低估的宝藏纪录片', hot: '352.8万', url: 'https://search.bilibili.com/all?keyword=宝藏纪录片' },
      { title: '桌面改造挑战：从杂乱到治愈', hot: '318.5万', url: 'https://search.bilibili.com/all?keyword=桌面改造' },
      { title: '城市骑行路线分享，风景太治愈了', hot: '286.2万', url: 'https://search.bilibili.com/all?keyword=城市骑行' },
      { title: '用电饭煲搞定的三道懒人晚餐', hot: '253.9万', url: 'https://search.bilibili.com/all?keyword=电饭煲懒人餐' },
      { title: '三十天早起打卡，我收获了什么', hot: '221.6万', url: 'https://search.bilibili.com/all?keyword=三十天早起' },
    ],
  },
  xiaohongshu: {
    name: '小红书',
    color: '#ff2442',
    board: '热榜',
    glyph: '红',
    items: [
      { title: '冬天通勤穿搭，保暖和好看可以兼得', hot: '186.4万', url: 'https://www.xiaohongshu.com/search_result?keyword=冬季通勤穿搭' },
      { title: '小户型的收纳思路，照着做就对了', hot: '172.8万', url: 'https://www.xiaohongshu.com/search_result?keyword=小户型收纳' },
      { title: '周末在家做一顿治愈系晚餐', hot: '161.5万', url: 'https://www.xiaohongshu.com/search_result?keyword=治愈系晚餐' },
      { title: '平价好用的冬日护肤清单', hot: '152.3万', url: 'https://www.xiaohongshu.com/search_result?keyword=冬日护肤清单' },
      { title: '一个人的出租屋也能很有氛围感', hot: '143.7万', url: 'https://www.xiaohongshu.com/search_result?keyword=出租屋氛围感' },
      { title: '新手养绿植不踩坑的五个建议', hot: '134.6万', url: 'https://www.xiaohongshu.com/search_result?keyword=新手养绿植' },
      { title: '冬季旅游怎么穿？这份清单请收好', hot: '126.1万', url: 'https://www.xiaohongshu.com/search_result?keyword=冬季旅游穿搭' },
      { title: '咖啡机入手一个月真实体验', hot: '117.8万', url: 'https://www.xiaohongshu.com/search_result?keyword=咖啡机体验' },
      { title: '早八人的快手早餐公式', hot: '109.4万', url: 'https://www.xiaohongshu.com/search_result?keyword=快手早餐' },
      { title: '拍照构图小心机，随手拍也出片', hot: '101.2万', url: 'https://www.xiaohongshu.com/search_result?keyword=拍照构图' },
    ],
  },
  smzdm: {
    name: '什么值得买',
    color: '#e4393c',
    board: '24h热榜',
    glyph: '值',
    items: [
      { title: '冬季取暖家电怎么选？一篇讲清', hot: '76.4万', url: 'https://search.smzdm.com/?c=home&s=取暖家电' },
      { title: '千元价位耳机横评：降噪和音质怎么平衡', hot: '71.8万', url: 'https://search.smzdm.com/?c=home&s=千元耳机' },
      { title: '超市里的高性价比日用品清单', hot: '67.2万', url: 'https://search.smzdm.com/?c=home&s=日用品清单' },
      { title: '羽绒服选购避坑指南', hot: '63.5万', url: 'https://search.smzdm.com/?c=home&s=羽绒服选购' },
      { title: '家用净水器滤芯更换周期科普', hot: '59.1万', url: 'https://search.smzdm.com/?c=home&s=净水器滤芯' },
      { title: '年末大促，这几类商品值得蹲', hot: '55.6万', url: 'https://search.smzdm.com/?c=home&s=年末大促' },
      { title: '空气炸锅值不值得买？用了半年说实话', hot: '51.3万', url: 'https://search.smzdm.com/?c=home&s=空气炸锅' },
      { title: '通勤背包挑选指南', hot: '47.8万', url: 'https://search.smzdm.com/?c=home&s=通勤背包' },
      { title: '电热毯安全使用提醒', hot: '43.2万', url: 'https://search.smzdm.com/?c=home&s=电热毯' },
      { title: '这些家居小物便宜又耐用', hot: '39.6万', url: 'https://search.smzdm.com/?c=home&s=家居小物' },
    ],
  },
  eastmoney: {
    name: '东方财富',
    color: '#e63946',
    board: '热点榜',
    glyph: '财',
    items: [
      { title: '年终奖如何规划？三种思路供参考', hot: '86.3万', url: 'https://so.eastmoney.com/news/s?keyword=年终奖规划' },
      { title: '新手理财第一课：先搞懂风险等级', hot: '81.7万', url: 'https://so.eastmoney.com/news/s?keyword=理财风险等级' },
      { title: '基金定投适合哪些人', hot: '77.2万', url: 'https://so.eastmoney.com/news/s?keyword=基金定投' },
      { title: '存款利率变化，家庭资产怎么配置', hot: '73.5万', url: 'https://so.eastmoney.com/news/s?keyword=家庭资产配置' },
      { title: '读懂财报的三个基础指标', hot: '69.1万', url: 'https://so.eastmoney.com/news/s?keyword=读懂财报' },
      { title: '黄金价格波动，普通人如何理性看待', hot: '64.8万', url: 'https://so.eastmoney.com/news/s?keyword=黄金价格' },
      { title: '个人养老金账户值得开吗', hot: '60.2万', url: 'https://so.eastmoney.com/news/s?keyword=个人养老金账户' },
      { title: '信用卡账单分期划算吗', hot: '56.7万', url: 'https://so.eastmoney.com/news/s?keyword=信用卡分期' },
      { title: '家庭应急备用金该留多少', hot: '52.4万', url: 'https://so.eastmoney.com/news/s?keyword=应急备用金' },
      { title: '今年表现亮眼的行业板块盘点', hot: '48.9万', url: 'https://so.eastmoney.com/news/s?keyword=行业板块盘点' },
    ],
  },
  xueqiu: {
    name: '雪球',
    color: '#1f7ae0',
    board: '热帖榜',
    glyph: '雪',
    items: [
      { title: '长期持有的底气来自哪里', hot: '42.6万', url: 'https://xueqiu.com/k?q=长期持有' },
      { title: '如何建立自己的投资检查清单', hot: '39.8万', url: 'https://xueqiu.com/k?q=投资检查清单' },
      { title: '聊聊复利：慢就是快', hot: '37.1万', url: 'https://xueqiu.com/k?q=复利' },
      { title: '新手最容易犯的三个投资错误', hot: '34.5万', url: 'https://xueqiu.com/k?q=投资错误' },
      { title: '分红再投入，长期效果有多大差别', hot: '32.2万', url: 'https://xueqiu.com/k?q=分红再投入' },
      { title: '如何看懂一家公司的护城河', hot: '29.7万', url: 'https://xueqiu.com/k?q=护城河' },
      { title: '市场波动时，怎样管住手', hot: '27.3万', url: 'https://xueqiu.com/k?q=市场波动' },
      { title: '估值高低，应该看哪些指标', hot: '25.6万', url: 'https://xueqiu.com/k?q=估值指标' },
      { title: '资产配置比选股更重要吗', hot: '23.4万', url: 'https://xueqiu.com/k?q=资产配置' },
      { title: '我的年度投资复盘', hot: '21.1万', url: 'https://xueqiu.com/k?q=年度投资复盘' },
    ],
  },
  people: {
    name: '人民日报',
    color: '#d71920',
    board: '热榜',
    glyph: '人',
    items: [
      { title: '冬季流感高发，这些防护要点请收好', hot: '126.8万', url: 'http://search.people.cn/s/?keyword=冬季流感防护' },
      { title: '寒潮来袭，这份保暖指南请查收', hot: '118.4万', url: 'http://search.people.cn/s/?keyword=寒潮保暖指南' },
      { title: '全国多地迎来今冬初雪', hot: '109.6万', url: 'http://search.people.cn/s/?keyword=今冬初雪' },
      { title: '年底体检，这些项目别漏掉', hot: '98.2万', url: 'http://search.people.cn/s/?keyword=年底体检' },
      { title: '雨雪天气出行，交通安全提示请查收', hot: '91.5万', url: 'http://search.people.cn/s/?keyword=雨雪天气出行' },
      { title: '冬季用电用气，安全细节要牢记', hot: '85.3万', url: 'http://search.people.cn/s/?keyword=冬季用电用气安全' },
      { title: '大学生就业服务季启动', hot: '79.7万', url: 'http://search.people.cn/s/?keyword=大学生就业服务' },
      { title: '各地推出多项便民新举措', hot: '73.1万', url: 'http://search.people.cn/s/?keyword=便民新举措' },
      { title: '冬季运动，科学热身很重要', hot: '67.4万', url: 'http://search.people.cn/s/?keyword=冬季运动热身' },
      { title: '这些冬季养生误区你中招了吗', hot: '61.8万', url: 'http://search.people.cn/s/?keyword=冬季养生误区' },
    ],
  },
  thepaper: {
    name: '澎湃新闻',
    color: '#d81e06',
    board: '热榜',
    glyph: '澎',
    items: [
      { title: '寒潮下的城市守护者', hot: '84.2万', url: 'https://www.thepaper.cn/searchResult?searchWord=寒潮城市守护者' },
      { title: '老厂房变身文创园，城市更新有了新样本', hot: '78.6万', url: 'https://www.thepaper.cn/searchResult?searchWord=老厂房文创园' },
      { title: '社区食堂里的烟火气', hot: '73.5万', url: 'https://www.thepaper.cn/searchResult?searchWord=社区食堂' },
      { title: '冬日街头，那些温暖的瞬间', hot: '68.9万', url: 'https://www.thepaper.cn/searchResult?searchWord=冬日街头' },
      { title: '年轻人爱上逛博物馆', hot: '64.3万', url: 'https://www.thepaper.cn/searchResult?searchWord=年轻人逛博物馆' },
      { title: '传统手艺人走进直播间', hot: '59.7万', url: 'https://www.thepaper.cn/searchResult?searchWord=手艺人直播' },
      { title: '城市公园里的晨练图景', hot: '55.1万', url: 'https://www.thepaper.cn/searchResult?searchWord=城市公园晨练' },
      { title: '旧书市集回归，淘书人挤满小巷', hot: '50.8万', url: 'https://www.thepaper.cn/searchResult?searchWord=旧书市集' },
      { title: '乡村小学的冰雪体育课', hot: '46.4万', url: 'https://www.thepaper.cn/searchResult?searchWord=冰雪体育课' },
      { title: '地铁里的读书角', hot: '42.1万', url: 'https://www.thepaper.cn/searchResult?searchWord=地铁读书角' },
    ],
  },
  bjd: {
    name: '北京日报',
    color: '#c8161d',
    board: '热榜',
    glyph: '京',
    items: [
      { title: '北京多条地铁线路年底开通新段', hot: '72.5万', url: 'https://news.bjd.com.cn/search?keyword=地铁新线开通' },
      { title: '周末去哪儿？京城冬季活动指南', hot: '67.8万', url: 'https://news.bjd.com.cn/search?keyword=京城冬季活动' },
      { title: '老胡同里的冬日暖意', hot: '63.2万', url: 'https://news.bjd.com.cn/search?keyword=老胡同冬日' },
      { title: '社区便民服务再升级', hot: '58.6万', url: 'https://news.bjd.com.cn/search?keyword=社区便民服务' },
      { title: '北京冰雪消费季启动', hot: '54.1万', url: 'https://news.bjd.com.cn/search?keyword=冰雪消费季' },
      { title: '公园里的越冬候鸟', hot: '49.7万', url: 'https://news.bjd.com.cn/search?keyword=公园越冬候鸟' },
      { title: '博物馆里过周末，这些展览别错过', hot: '45.3万', url: 'https://news.bjd.com.cn/search?keyword=博物馆周末展览' },
      { title: '冬季供暖，这些事可以线上办', hot: '41.8万', url: 'https://news.bjd.com.cn/search?keyword=供暖线上办理' },
      { title: '城市书房成市民新去处', hot: '37.6万', url: 'https://news.bjd.com.cn/search?keyword=城市书房' },
      { title: '京城老字号的新味道', hot: '33.9万', url: 'https://news.bjd.com.cn/search?keyword=老字号新味道' },
    ],
  },
  shobserver: {
    name: '上观新闻',
    color: '#e02020',
    board: '热榜',
    glyph: '观',
    items: [
      { title: '上海冬日 citywalk 路线推荐', hot: '66.4万', url: 'https://www.jfdaily.com/search?keyword=冬日citywalk' },
      { title: '梧桐区的小马路，藏着多少惊喜', hot: '61.8万', url: 'https://www.jfdaily.com/search?keyword=梧桐区小马路' },
      { title: '社区长者食堂的新菜单', hot: '57.3万', url: 'https://www.jfdaily.com/search?keyword=社区长者食堂' },
      { title: '苏州河畔的晨跑者', hot: '52.9万', url: 'https://www.jfdaily.com/search?keyword=苏州河晨跑' },
      { title: '老洋房里的城市记忆', hot: '48.5万', url: 'https://www.jfdaily.com/search?keyword=老洋房城市记忆' },
      { title: '上海书展冬季场人气旺', hot: '44.2万', url: 'https://www.jfdaily.com/search?keyword=上海书展' },
      { title: '弄堂口的修鞋摊', hot: '40.1万', url: 'https://www.jfdaily.com/search?keyword=弄堂修鞋摊' },
      { title: '滨江步道成周末打卡地', hot: '36.3万', url: 'https://www.jfdaily.com/search?keyword=滨江步道' },
      { title: '早餐摊里的城市温度', hot: '32.7万', url: 'https://www.jfdaily.com/search?keyword=早餐摊' },
      { title: '美术馆之夜，年轻人的新选择', hot: '29.4万', url: 'https://www.jfdaily.com/search?keyword=美术馆之夜' },
    ],
  },
}

/** 热搜榜弹窗标签：我的订阅 / 全部 + 各分类（顺序即标签展示顺序） */
export const HOT_CATEGORIES = [
  { key: 'sub', label: '我的订阅' },
  { key: 'all', label: '全部' },
  { key: 'general', label: '综合' },
  { key: 'tech', label: '科技' },
  { key: 'ai', label: '人工智能' },
  { key: 'entertainment', label: '娱乐' },
  { key: 'community', label: '社区' },
  { key: 'shopping', label: '购物' },
  { key: 'finance', label: '财经' },
  { key: 'university', label: '大学' },
  { key: 'daily', label: '日报' },
  { key: 'local', label: '地方门户' },
]

/** 各分类包含的平台（我的订阅 / 全部 由配置与平台表推导） */
export const HOT_CATEGORY_PLATFORMS = {
  general: ['weibo', 'zhihu', 'baidu', 'douyin', 'weixin', 'toutiao'],
  tech: ['kr36', 'ithome', 'sspai', 'zhihu', 'weibo'],
  ai: ['qbitai', 'jiqizhixin', 'kr36', 'ithome'],
  entertainment: ['weibo', 'douyin', 'bilibili', 'douban'],
  community: ['zhihu', 'douban', 'xiaohongshu', 'weibo'],
  shopping: ['xiaohongshu', 'smzdm', 'douyin', 'baidu'],
  finance: ['eastmoney', 'xueqiu', 'weixin', 'zhihu'],
  university: ['zhihu', 'weibo', 'baidu', 'douban'],
  daily: ['people', 'thepaper', 'weixin', 'baidu'],
  local: ['bjd', 'shobserver', 'thepaper', 'weixin'],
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
    bookmarkStyle: { shape: 'soft' },
    dock: { pinned: ['b1', 'b2', 'b6', 'b4'] },
    /** 热搜榜弹窗「我的订阅」平台列表：顺序即侧栏顺序，可在弹窗内拖拽调整 / 增删 */
    hotList: { subscriptions: [...HOT_PLATFORMS] },
    groupSidebar: { ...GROUP_SIDEBAR_DEFAULTS },
    activeGroupId: 'g-default',
    groups: [createGroup({ id: 'g-default', name: '主页', icon: '🏠' })],
    minimal: false,
    showFooter: true,
    webdav: { url: '', username: '', password: '', lastBackupAt: '' },
    meta: { deviceId: `dev-${Math.random().toString(36).slice(2, 8)}`, createdAt: now.toISOString(), syncedAt: '', weather2x2: true, iconGridUnit: true },
  }
}
