/** 倒数日（纪念日 / 节日 / 目标）数据模型与默认配置 */

/** 分类元数据：icon 为弹窗内图标键，color / soft 用于列表图标底色 */
export const DAY_CATEGORIES = [
  { key: '纪念日', icon: 'heart', color: '#ff5a6e', soft: 'rgba(255, 90, 110, 0.14)' },
  { key: '节日', icon: 'gift', color: '#ffb020', soft: 'rgba(255, 176, 32, 0.16)' },
  { key: '生活', icon: 'home', color: '#8b6cf6', soft: 'rgba(139, 108, 246, 0.14)' },
  { key: '工作', icon: 'work', color: '#2f9bff', soft: 'rgba(47, 155, 255, 0.14)' },
  { key: '目标', icon: 'target', color: '#22b573', soft: 'rgba(34, 181, 115, 0.14)' },
  { key: '其他', icon: 'flag', color: '#8a94a6', soft: 'rgba(138, 148, 166, 0.16)' },
]

/** 重复方式：none 不重复（过去日期显示「已经」），其余按周期取下一次目标日 */
export const DAY_REPEATS = [
  { value: 'none', label: '不重复' },
  { value: 'yearly', label: '每年' },
  { value: 'monthly', label: '每月' },
  { value: 'weekly', label: '每周' },
]

/** 详情面板的时间单位分段：日 / 周 / 月 / 年 */
export const DAY_UNITS = [
  { value: 'day', label: '日' },
  { value: 'week', label: '周' },
  { value: 'month', label: '月' },
  { value: 'year', label: '年' },
]

/** 首次启用时的示例事件（对齐参考图：出生置顶 + 新年 / 妈妈生日 / 相识纪念日） */
export const DEFAULT_DAY_EVENTS = [
  { id: 'day-birth', title: '出生', date: '1995-10-27', category: '纪念日', repeat: 'none', pinned: true, solo: false },
  { id: 'day-newyear', title: '新年', date: '2027-01-01', category: '节日', repeat: 'yearly', pinned: false, solo: false },
  { id: 'day-mom', title: '妈妈的生日', date: '2027-10-11', category: '纪念日', repeat: 'yearly', pinned: false, solo: false },
  { id: 'day-meet', title: '相识纪念日', date: '2027-12-15', category: '目标', repeat: 'yearly', pinned: false, solo: false },
]
