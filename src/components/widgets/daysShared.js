import dayjs from 'dayjs'
import { DAY_CATEGORIES, DAY_REPEATS, DEFAULT_DAY_EVENTS } from '../../config/days'
import { WEEK_SHORT } from '../../utils/format'

/** 读取倒数日事件列表：配置缺失或非法时回退默认示例 */
export function readEvents(config) {
  const list = config?.days?.events
  return Array.isArray(list) ? list : DEFAULT_DAY_EVENTS
}

/** 按分类 key 查元数据，未知分类回退「其他」 */
export function findCategory(key) {
  return DAY_CATEGORIES.find((item) => item.key === key) || DAY_CATEGORIES[DAY_CATEGORIES.length - 1]
}

/** 重复方式文案 */
export function repeatLabel(value) {
  return DAY_REPEATS.find((item) => item.value === value)?.label || '不重复'
}

/** 构造某年某月某日的本地零点日期，目标日超出当月天数时自动收尾到月末 */
function clampDate(year, month, day) {
  const first = new Date(year, month, 1)
  const last = new Date(year, month + 1, 0).getDate()
  return dayjs(new Date(year, month, Math.min(day, last))).startOf('day')
}

/** 把事件解析为最近一次目标日：不重复取原日期，周期重复取今天（含）之后的最近一次 */
function resolveTarget(event, today) {
  const base = dayjs(event.date)
  if (!base.isValid()) return null
  const repeat = event.repeat || 'none'
  if (repeat === 'yearly') {
    let target = clampDate(today.year(), base.month(), base.date())
    if (target.isBefore(today, 'day')) target = clampDate(today.year() + 1, base.month(), base.date())
    return target
  }
  if (repeat === 'monthly') {
    let target = clampDate(today.year(), today.month(), base.date())
    if (target.isBefore(today, 'day')) {
      const next = today.add(1, 'month')
      target = clampDate(next.year(), next.month(), base.date())
    }
    return target
  }
  if (repeat === 'weekly') {
    const offset = (base.day() - today.day() + 7) % 7
    return today.add(offset, 'day').startOf('day')
  }
  return base.startOf('day')
}

/** 日期 + 星期文案（如 1995-10-27 周五） */
export function formatDate(date) {
  return `${date.format('YYYY-MM-DD')} ${WEEK_SHORT[date.day()]}`
}

/**
 * 计算单条事件的展示模型：
 * kind = past（不重复且目标日已过，显示「已经」）/ today（就是今天）/ future（显示「还有」）。
 */
export function computeEvent(event, today) {
  const target = resolveTarget(event, today)
  if (!target) {
    return { event, kind: 'future', days: 0, target: today, dateText: '' }
  }
  const diff = target.diff(today, 'day')
  const dateText = formatDate(target)
  if (event.repeat === 'none' && diff < 0) {
    return { event, kind: 'past', days: -diff, target, dateText }
  }
  if (diff === 0) return { event, kind: 'today', days: 0, target, dateText }
  return { event, kind: 'future', days: diff, target, dateText }
}

/** 状态动词：过去「已经」、当天「就是」、未来「还有」 */
export function eventVerb(kind) {
  if (kind === 'past') return '已经'
  if (kind === 'today') return '就是'
  return '还有'
}

/** 按详情面板选中的单位（日 / 周 / 月 / 年）换算展示数值 */
export function unitValue(item, unit, today) {
  if (unit === 'day') return item.days
  const past = item.kind === 'past'
  const from = past ? item.target : today
  const to = past ? today : item.target
  return Math.max(0, to.diff(from, unit))
}
