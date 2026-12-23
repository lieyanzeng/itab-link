/**
 * 「添加图标 → 网址导航」推荐站点目录：纯数据，不引用组件。
 * 分类顺序与「添加图标」弹窗顶部标签一致；添加后写入 config.boardIcons，
 * 图标沿用 BookmarkIcon 的站点 favicon 抓取（失败回退首字母渐变），不额外存静态图。
 */

export const SITE_CATEGORIES = ['浏览器', 'AI', '热门', '应用', '新闻', '影音', '科技', '图片', '效率', '学习', '游戏', '购物', '社交', '阅读', '出行', '金融', '其他']

export const SITE_DIRECTORY = [
  // 浏览器
  { name: 'Chrome', url: 'https://www.google.com/chrome/', category: '浏览器', desc: '谷歌官方浏览器，快速稳定' },
  { name: 'Edge', url: 'https://www.microsoft.com/edge', category: '浏览器', desc: '微软浏览器，内置 AI 助手' },
  { name: 'Firefox', url: 'https://www.mozilla.org/firefox/', category: '浏览器', desc: '开源浏览器，注重隐私保护' },
  { name: '夸克', url: 'https://www.quark.cn/', category: '浏览器', desc: '轻量浏览器与智能搜索' },

  // AI
  { name: 'DeepSeek', url: 'https://chat.deepseek.com/', category: 'AI', desc: '深度求索推出的 AI 助手' },
  { name: '豆包', url: 'https://www.doubao.com/', category: 'AI', desc: '字节跳动推出的 AI 助手' },
  { name: 'Kimi', url: 'https://www.kimi.com/', category: 'AI', desc: '月之暗面长文本 AI 助手' },
  { name: '通义千问', url: 'https://tongyi.aliyun.com/', category: 'AI', desc: '阿里云推出的 AI 助手' },
  { name: '腾讯元宝', url: 'https://yuanbao.tencent.com/', category: 'AI', desc: '腾讯混元大模型 AI 助手' },
  { name: 'ChatGPT', url: 'https://chatgpt.com/', category: 'AI', desc: 'OpenAI 对话式 AI 助手' },

  // 热门
  { name: '抖音', url: 'https://www.douyin.com/', category: '热门', desc: '短视频与直播平台' },
  { name: '哔哩哔哩', url: 'https://www.bilibili.com/', category: '热门', desc: '国内知名的视频弹幕网站' },
  { name: '微博', url: 'https://weibo.com/', category: '热门', desc: '随时随地发现新鲜事' },
  { name: '知乎', url: 'https://www.zhihu.com/', category: '热门', desc: '中文互联网问答社区' },
  { name: '小红书', url: 'https://www.xiaohongshu.com/', category: '热门', desc: '生活方式分享社区' },
  { name: '百度', url: 'https://www.baidu.com/', category: '热门', desc: '中文搜索引擎' },
  { name: '淘宝', url: 'https://www.taobao.com/', category: '热门', desc: '综合性电商购物平台' },
  { name: '京东', url: 'https://www.jd.com/', category: '热门', desc: '正品电商与快速物流' },
  { name: 'GitHub', url: 'https://github.com/', category: '热门', desc: '全球最大的代码托管平台' },
  { name: '腾讯视频', url: 'https://v.qq.com/', category: '热门', desc: '腾讯在线视频平台' },
  { name: 'YouTube', url: 'https://www.youtube.com/', category: '热门', desc: '全球视频分享平台' },

  // 应用
  { name: '微信', url: 'https://wx.qq.com/', category: '应用', desc: '微信网页版聊天入口' },
  { name: '钉钉', url: 'https://www.dingtalk.com/', category: '应用', desc: '企业协同办公平台' },
  { name: '飞书', url: 'https://www.feishu.cn/', category: '应用', desc: '先进企业协作与管理平台' },
  { name: '腾讯会议', url: 'https://meeting.tencent.com/', category: '应用', desc: '云视频会议工具' },
  { name: 'WPS', url: 'https://www.wps.cn/', category: '应用', desc: '金山办公文档套件' },

  // 新闻
  { name: '今日头条', url: 'https://www.toutiao.com/', category: '新闻', desc: '个性化资讯推荐平台' },
  { name: '腾讯新闻', url: 'https://news.qq.com/', category: '新闻', desc: '腾讯新闻资讯门户' },
  { name: '新浪新闻', url: 'https://news.sina.com.cn/', category: '新闻', desc: '新浪综合新闻门户' },
  { name: '网易新闻', url: 'https://news.163.com/', category: '新闻', desc: '网易新闻资讯门户' },
  { name: '澎湃新闻', url: 'https://www.thepaper.cn/', category: '新闻', desc: '专注时政与思想的新媒体' },

  // 影音
  { name: '爱奇艺', url: 'https://www.iqiyi.com/', category: '影音', desc: '在线视频播放平台' },
  { name: '优酷', url: 'https://www.youku.com/', category: '影音', desc: '阿里巴巴旗下视频平台' },
  { name: '芒果TV', url: 'https://www.mgtv.com/', category: '影音', desc: '湖南卫视在线视频平台' },
  { name: '网易云音乐', url: 'https://music.163.com/', category: '影音', desc: '音乐社区与在线播放' },
  { name: 'QQ音乐', url: 'https://y.qq.com/', category: '影音', desc: '腾讯在线音乐平台' },

  // 科技
  { name: '掘金', url: 'https://juejin.cn/', category: '科技', desc: '面向开发者的技术社区' },
  { name: 'CSDN', url: 'https://www.csdn.net/', category: '科技', desc: '中文 IT 技术社区' },
  { name: '36氪', url: 'https://36kr.com/', category: '科技', desc: '科技商业资讯平台' },
  { name: 'IT之家', url: 'https://www.ithome.com/', category: '科技', desc: '科技数码资讯门户' },
  { name: '少数派', url: 'https://sspai.com/', category: '科技', desc: '高效工作与数字生活指南' },
  { name: 'V2EX', url: 'https://www.v2ex.com/', category: '科技', desc: '创意工作者社区' },
  { name: 'Stack Overflow', url: 'https://stackoverflow.com/', category: '科技', desc: '全球程序员问答社区' },

  // 图片
  { name: 'Unsplash', url: 'https://unsplash.com/', category: '图片', desc: '免费高清摄影图库' },
  { name: 'Pexels', url: 'https://www.pexels.com/', category: '图片', desc: '免费图片与视频素材' },
  { name: 'Pixabay', url: 'https://pixabay.com/', category: '图片', desc: '免费可商用素材图库' },
  { name: '花瓣网', url: 'https://huaban.com/', category: '图片', desc: '设计师灵感素材平台' },

  // 效率
  { name: '百度网盘', url: 'https://pan.baidu.com/', category: '效率', desc: '百度云端存储服务' },
  { name: '阿里云盘', url: 'https://www.alipan.com/', category: '效率', desc: '阿里云个人网盘服务' },
  { name: '语雀', url: 'https://www.yuque.com/', category: '效率', desc: '专业云端知识库' },
  { name: '石墨文档', url: 'https://shimo.im/', category: '效率', desc: '在线协同文档工具' },
  { name: '有道云笔记', url: 'https://note.youdao.com/', category: '效率', desc: '多端同步云笔记' },
  { name: 'Notion', url: 'https://www.notion.so/', category: '效率', desc: '全能的笔记与协作工具' },

  // 学习
  { name: '中国大学MOOC', url: 'https://www.icourse163.org/', category: '学习', desc: '国家精品课程在线学习' },
  { name: '学堂在线', url: 'https://www.xuetangx.com/', category: '学习', desc: '清华大学在线课程平台' },
  { name: '菜鸟教程', url: 'https://www.runoob.com/', category: '学习', desc: '编程基础教程网站' },
  { name: 'MDN', url: 'https://developer.mozilla.org/zh-CN/', category: '学习', desc: 'Web 开发技术文档' },
  { name: '力扣', url: 'https://leetcode.cn/', category: '学习', desc: '程序员算法刷题平台' },
  { name: '网易公开课', url: 'https://open.163.com/', category: '学习', desc: '国内外名校公开课' },

  // 游戏
  { name: 'Steam', url: 'https://store.steampowered.com/', category: '游戏', desc: '全球数字游戏发行平台' },
  { name: 'WeGame', url: 'https://www.wegame.com.cn/', category: '游戏', desc: '腾讯游戏平台' },
  { name: 'Epic Games', url: 'https://store.epicgames.com/', category: '游戏', desc: 'Epic 游戏商城' },
  { name: '斗鱼', url: 'https://www.douyu.com/', category: '游戏', desc: '游戏直播平台' },
  { name: '虎牙', url: 'https://www.huya.com/', category: '游戏', desc: '弹幕式游戏直播平台' },

  // 购物
  { name: '天猫', url: 'https://www.tmall.com/', category: '购物', desc: '品牌正品购物平台' },
  { name: '拼多多', url: 'https://www.pinduoduo.com/', category: '购物', desc: '社交电商购物平台' },
  { name: '苏宁易购', url: 'https://www.suning.com/', category: '购物', desc: '综合网上购物平台' },
  { name: '什么值得买', url: 'https://www.smzdm.com/', category: '购物', desc: '消费决策与优惠分享社区' },

  // 社交
  { name: '豆瓣', url: 'https://www.douban.com/', category: '社交', desc: '书影音与兴趣社区' },
  { name: '百度贴吧', url: 'https://tieba.baidu.com/', category: '社交', desc: '兴趣主题互动社区' },
  { name: '脉脉', url: 'https://maimai.cn/', category: '社交', desc: '职场社交平台' },
  { name: 'X', url: 'https://x.com/', category: '社交', desc: '全球实时社交平台' },

  // 阅读
  { name: '微信读书', url: 'https://weread.qq.com/', category: '阅读', desc: '微信官方阅读平台' },
  { name: '起点中文网', url: 'https://www.qidian.com/', category: '阅读', desc: '网络文学阅读平台' },
  { name: '晋江文学城', url: 'https://www.jjwxc.net/', category: '阅读', desc: '原创文学阅读网站' },
  { name: '番茄小说', url: 'https://fanqienovel.com/', category: '阅读', desc: '免费在线阅读平台' },

  // 出行
  { name: '高德地图', url: 'https://www.amap.com/', category: '出行', desc: '高德在线地图导航' },
  { name: '百度地图', url: 'https://map.baidu.com/', category: '出行', desc: '百度在线地图服务' },
  { name: '12306', url: 'https://www.12306.cn/', category: '出行', desc: '中国铁路购票官网' },
  { name: '携程旅行', url: 'https://www.ctrip.com/', category: '出行', desc: '在线旅行预订平台' },
  { name: '滴滴出行', url: 'https://www.didiglobal.com/', category: '出行', desc: '一站式移动出行平台' },

  // 金融
  { name: '东方财富', url: 'https://www.eastmoney.com/', category: '金融', desc: '财经资讯与证券交易' },
  { name: '同花顺', url: 'https://www.10jqka.com.cn/', category: '金融', desc: '金融资讯与炒股工具' },
  { name: '雪球', url: 'https://xueqiu.com/', category: '金融', desc: '投资者交流社区' },
  { name: '支付宝', url: 'https://www.alipay.com/', category: '金融', desc: '数字生活与支付平台' },

  // 其他
  { name: '快递100', url: 'https://www.kuaidi100.com/', category: '其他', desc: '快递单号查询平台' },
  { name: '中国天气网', url: 'https://www.weather.com.cn/', category: '其他', desc: '全国天气预报查询' },
  { name: '百度翻译', url: 'https://fanyi.baidu.com/', category: '其他', desc: '免费在线翻译工具' },
  { name: '阿里1688', url: 'https://www.1688.com/', category: '其他', desc: '企业间批发采购平台' },
]