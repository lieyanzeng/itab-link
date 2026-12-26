import dayjs from 'dayjs'
import { nextSolarTerm } from '../../services/almanac'
import { pad } from '../../utils/format'

export const MONEY = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })

export const WEEK_OPTIONS = [
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
  { value: 0, label: '周日' },
]

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
export const DEFAULT_WORKDAYS = [1, 2, 3, 4, 5]

export const BG_COLORS = [
  '',
  '#ffffff',
  '#ffd166',
  '#ff5c5c',
  '#4a2c2a',
  '#1f5f3f',
  '#3b82f6',
  '#8b5a2b',
  '#f5e6d3',
  '#2f2a25',
  '#c0392b',
  '#2563eb',
  '#16a34a',
  '#0f766e',
]

export const TEXT_COLORS = ['', '#ffffff', '#111827', '#2563eb', '#7c3aed', '#ec4899', '#ef4444', '#f59e0b', '#64748b', '#22c55e', '#38bdf8']

export const FONT_OPTIONS = [
  {
    value: 'system',
    label: '系统默认',
    stack:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  },
  {
    value: 'harmony',
    label: 'HarmonyOS',
    stack: '"HarmonyOS Sans SC", "HarmonyOS Sans", "HarmonyOS", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif',
  },
  { value: 'sans', label: '无衬线', stack: 'Helvetica, Arial, "PingFang SC", "Microsoft YaHei", sans-serif' },
  { value: 'serif', label: '衬线', stack: 'Georgia, "Songti SC", SimSun, serif' },
  {
    value: 'mono',
    label: '等宽',
    stack: '"DIN Alternate", "SFMono-Regular", Consolas, "Courier New", monospace',
  },
  { value: 'kai', label: '楷体', stack: '"Kaiti SC", KaiTi, STKaiti, serif' },
]

export const SHOW_OPTIONS = [
  { key: 'payday', label: '发薪日' },
  { key: 'friday', label: '距离周五' },
  { key: 'solarTerm', label: '下一个节气' },
  { key: 'income', label: '今天收入' },
]

/** 配置弹窗里的预览卡固定按大号形态渲染 */
export const PREVIEW_PLAN = { tiles: 4, seconds: true, days: true, tileCols: 4, narrow: false }

/** 预览区左右箭头 / 圆点切换的背景配色 */
export const PREVIEW_PRESETS = [
  { key: 'theme', label: '跟随主题', color: '' },
  { key: 'ocean', label: '深海蓝', color: '#1f4e79' },
  { key: 'sunset', label: '日落橙', color: '#b45309' },
  { key: 'forest', label: '森林绿', color: '#166534' },
  { key: 'night', label: '夜空紫', color: '#312e81' },
]

export function splitTime(text) {
  const [hour, minute] = String(text || '09:00').split(':').map(Number)
  return { hour: Number.isFinite(hour) ? hour : 9, minute: Number.isFinite(minute) ? minute : 0 }
}

/** 把 HH:mm 字符串转成 TimePicker 需要的 dayjs 对象 */
export function timeToDayjs(text) {
  const { hour, minute } = splitTime(text)
  return dayjs().hour(hour).minute(minute).second(0).millisecond(0)
}

/** 某月的工作日天数，按用户选中的工作日计算 */
const workdayCache = new Map()
function workdaysIn(month, workdays) {
  const key = `${month.format('YYYY-MM')}-${workdays.join(',')}`
  if (!workdayCache.has(key)) {
    let total = 0
    for (let day = 1; day <= month.daysInMonth(); day += 1) {
      if (workdays.includes(month.date(day).day())) total += 1
    }
    workdayCache.set(key, total)
  }
  return workdayCache.get(key)
}

/** 读取配置并补齐旧配置缺失的字段 */
export function readSettings(config) {
  const cd = config.countdown || {}
  const work = config.work || {}
  const dailyIncome = Math.max(0, Number(cd.dailyIncome) || 0)
  const monthlySalary = Math.max(0, Number(work.monthlySalary) || 0)
  const incomeMode = cd.incomeMode === 'monthly' || cd.incomeMode === 'daily'
    ? cd.incomeMode
    : !dailyIncome && monthlySalary > 0 ? 'monthly' : 'daily'
  return {
    workdays: Array.isArray(cd.workdays) && cd.workdays.length ? cd.workdays.map(Number) : DEFAULT_WORKDAYS,
    background: { type: 'color', color: '', image: '', ...(cd.background || {}) },
    textColor: cd.textColor || '',
    font: cd.font || 'system',
    show: { payday: true, friday: true, solarTerm: true, income: true, ...(cd.show || {}) },
    incomeMode,
    dailyIncome,
    startTime: work.startTime || '09:00',
    offTime: work.offTime || '18:00',
    payday: Math.min(31, Math.max(1, Math.round(Number(work.payday) || 10))),
    monthlySalary,
  }
}

/** 找到 from 之后（含 from）最近的一个工作日 */
function nextWorkday(from, workdays) {
  for (let i = 0; i <= 7; i += 1) {
    const day = from.add(i, 'day')
    if (workdays.includes(day.day())) return day
  }
  return from
}

export function computeModel(now, settings) {
  const { workdays, startTime, offTime, payday, incomeMode, dailyIncome, monthlySalary } = settings
  const startClock = splitTime(startTime)
  const offClock = splitTime(offTime)
  const todayStart = now.startOf('day').hour(startClock.hour).minute(startClock.minute).second(0)
  const todayOff = now.startOf('day').hour(offClock.hour).minute(offClock.minute).second(0)
  const isWorkday = workdays.includes(now.day())

  let label = '下班还有'
  let target = todayOff

  if (!isWorkday) {
    const next = nextWorkday(now.startOf('day').add(1, 'day'), workdays)
    label = `距离${WEEK_LABELS[next.day()]}上班`
    target = next.hour(startClock.hour).minute(startClock.minute).second(0)
  } else if (now.isBefore(todayStart)) {
    label = '距离上班'
    target = todayStart
  } else if (now.isAfter(todayOff)) {
    const next = nextWorkday(now.startOf('day').add(1, 'day'), workdays)
    label = '距离下次上班'
    target = next.hour(startClock.hour).minute(startClock.minute).second(0)
  }

  const diff = Math.max(0, target.diff(now, 'second'))

  /** 发薪日：今天未过则取本月，已过则取下月；小月自动收尾 */
  const payMonth = now.date() <= payday ? now.startOf('month') : now.add(1, 'month').startOf('month')
  const nextPay = payMonth.date(Math.min(payday, payMonth.daysInMonth())).startOf('day')

  /** 距离周五：今天就是周五则为 0 天 */
  const fridayDays = (5 - now.day() + 7) % 7

  /** 今日收入：按选中的收入方式计算（每日直接按比例，每月按工作日数折算到每天） */
  let income = null
  const hasIncome = incomeMode === 'monthly' ? monthlySalary > 0 : dailyIncome > 0
  if (hasIncome) {
    const dailyMs = Math.max(1, todayOff.valueOf() - todayStart.valueOf())
    const workedMs = isWorkday ? Math.min(Math.max(0, now.valueOf() - todayStart.valueOf()), dailyMs) : 0
    const fraction = workedMs / dailyMs
    income = incomeMode === 'monthly'
      ? (monthlySalary / Math.max(1, workdaysIn(now, workdays))) * fraction
      : dailyIncome * fraction
  }

  return {
    label,
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    minutes: Math.floor((diff % 3600) / 60),
    seconds: diff % 60,
    payDays: nextPay.diff(now.startOf('day'), 'day'),
    fridayDays,
    term: nextSolarTerm(now.toDate()),
    income,
  }
}

export function buildCardStyle(settings) {
  const { background, textColor, font } = settings
  const fontStack = FONT_OPTIONS.find((item) => item.value === font)?.stack || FONT_OPTIONS[0].stack
  const style = { fontFamily: fontStack }

  if (background.type === 'image' && background.image) {
    const url = String(background.image).replace(/"/g, '%22')
    style.backgroundImage = `linear-gradient(rgba(8, 15, 28, 0.28), rgba(8, 15, 28, 0.28)), url("${url}")`
    style.backgroundSize = 'cover'
    style.backgroundPosition = 'center'
    style.backgroundColor = '#16324f'
  } else if (background.color) {
    style.background = background.color
  }

  if (textColor) style['--cd-text'] = textColor
  return style
}

export function CountdownContent({ model, show, plan }) {
  const tiles = []
  if (show.payday) tiles.push({ key: 'payday', label: '发薪', value: model.payDays, unit: '天' })
  if (show.friday) tiles.push({ key: 'friday', label: '距离周五', value: model.fridayDays, unit: '天' })
  if (show.solarTerm) tiles.push({ key: 'solarTerm', label: model.term.name, value: model.term.days, unit: '天' })
  if (show.income) {
    tiles.push({
      key: 'income',
      label: '今天赚了',
      value: model.income === null ? '未设置' : MONEY.format(model.income),
      unit: model.income === null ? '' : '¥',
    })
  }

  /** 按布局裁剪：信息卡取前 N 张，窄卡把「天数」并进标题行 */
  const visible = tiles.slice(0, plan.tiles)
  const showDays = plan.days && model.days > 0

  return (
    <>
      <div className="cd-main">
        <div className="cd-label">
          {model.label}
          {plan.narrow && showDays ? ` ${model.days}天` : ''}
        </div>
        <div className="cd-value">
          {showDays && !plan.narrow && (
            <>
              <span>{model.days}</span>
              <em className="cd-unit">天</em>
            </>
          )}
          <span>{plan.narrow ? model.hours : pad(model.hours)}</span>
          <em>:</em>
          <span>{pad(model.minutes)}</span>
          {plan.seconds && (
            <>
              <em className="cd-colon-sec">:</em>
              {/* 以秒数为 key：每秒换值即重挂载，重播 .cd-seconds 的轻跳动画（见 CountdownWidget.css 的 cdTick） */}
              <span className="cd-seconds" key={model.seconds}>
                {pad(model.seconds)}
              </span>
            </>
          )}
        </div>
      </div>

      {visible.length > 0 && (
        <div
          className="cd-tiles"
          style={{ gridTemplateColumns: `repeat(${plan.tileCols}, minmax(0, 1fr))` }}
        >
          {visible.map((tile) => (
            <div className="cd-tile" key={tile.key}>
              <span>{tile.label}</span>
              <strong>
                {tile.value}
                {tile.unit && <em>{tile.unit}</em>}
              </strong>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
