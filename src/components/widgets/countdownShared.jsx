import dayjs from 'dayjs'
import { festivalsOf, nextSolarTerm } from '../../services/almanac'
import { pad } from '../../utils/format'
import { isAssetRef } from '../../utils/assets'
import { COUNTDOWN_BACKGROUND_MAP } from '../../config/countdownBackgrounds'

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
export const WEEK_FULL = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

/** 工作日预设：双休（周一至周五）/ 单休（周一至周六），其余组合归为自定义 */
export const WORKDAY_PRESETS = [
  { key: 'double', label: '双休', days: [1, 2, 3, 4, 5] },
  { key: 'single', label: '单休', days: [1, 2, 3, 4, 5, 6] },
]

export function workdayPresetOf(workdays) {
  const joined = [...workdays].sort((a, b) => a - b).join(',')
  const hit = WORKDAY_PRESETS.find((preset) => preset.days.join(',') === joined)
  return hit ? hit.key : 'custom'
}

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

/** 字体颜色圆点：空串 = 跟随主题（默认白字），其余为固定色；最后一个是自定义取色器 */
export const TEXT_COLORS = ['', '#2f7cf6', '#a855f7', '#ec4899', '#ef4444', '#f59e0b', '#64748b', '#22c55e', '#38bdf8']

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
  { key: 'solarTerm', label: '下一个节日' },
  { key: 'income', label: '今天收入' },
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
  const lunch = cd.lunch || {}
  return {
    workdays: Array.isArray(cd.workdays) && cd.workdays.length ? cd.workdays.map(Number) : [1, 2, 3, 4, 5],
    background: { type: 'color', color: '', image: '', preset: '', ...(cd.background || {}) },
    textColor: cd.textColor || '',
    font: cd.font || 'system',
    show: { payday: true, friday: true, solarTerm: true, income: true, ...(cd.show || {}) },
    incomeMode,
    dailyIncome,
    startTime: work.startTime || '09:00',
    offTime: work.offTime || '18:00',
    payday: Math.min(31, Math.max(1, Math.round(Number(work.payday) || 10))),
    monthlySalary,
    lunch: {
      enabled: Boolean(lunch.enabled),
      start: lunch.start || '12:00',
      end: lunch.end || '13:00',
    },
    mascot: cd.mascot === 'bird' ? 'bird' : 'cat',
    mask: Math.min(100, Math.max(0, Math.round(Number(cd.mask) || 0))),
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

/** 今天或之后最近的一个节日：按天向后找，结果按日期缓存避免每秒重算 */
const festivalCache = new Map()
export function nextFestival(now) {
  const key = now.format('YYYY-MM-DD')
  if (!festivalCache.has(key)) {
    if (festivalCache.size > 90) festivalCache.clear()
    let found = null
    for (let i = 0; i < 400; i += 1) {
      const day = now.startOf('day').add(i, 'day')
      const list = festivalsOf(day.toDate())
      if (list.length) {
        found = { name: list[0], days: i }
        break
      }
    }
    festivalCache.set(key, found || { name: '—', days: 0 })
  }
  return festivalCache.get(key)
}

/** 今日工作窗口：总时长扣除午休，用来算今日进度与收入折算 */
function daySpan(now, settings) {
  const startClock = splitTime(settings.startTime)
  const offClock = splitTime(settings.offTime)
  const start = now.startOf('day').hour(startClock.hour).minute(startClock.minute).second(0)
  const off = now.startOf('day').hour(offClock.hour).minute(offClock.minute).second(0)
  const totalMs = Math.max(1, off.diff(start))

  let lunchStart = null
  let lunchEnd = null
  if (settings.lunch?.enabled) {
    const lunchStartClock = splitTime(settings.lunch.start)
    const lunchEndClock = splitTime(settings.lunch.end)
    const rawStart = now.startOf('day').hour(lunchStartClock.hour).minute(lunchStartClock.minute).second(0)
    const rawEnd = now.startOf('day').hour(lunchEndClock.hour).minute(lunchEndClock.minute).second(0)
    const clampedStart = rawStart.isAfter(start) ? rawStart : start
    const clampedEnd = rawEnd.isBefore(off) ? rawEnd : off
    if (clampedEnd.isAfter(clampedStart)) {
      lunchStart = clampedStart
      lunchEnd = clampedEnd
    }
  }

  const lunchMs = lunchStart ? lunchEnd.diff(lunchStart) : 0
  const workMs = Math.max(1, totalMs - lunchMs)
  const nowMs = now.valueOf()
  const elapsed = Math.min(Math.max(0, nowMs - start.valueOf()), totalMs)
  const lunchPassed = lunchStart ? Math.min(Math.max(0, nowMs - lunchStart.valueOf()), lunchMs) : 0
  const workedMs = Math.max(0, Math.min(workMs, elapsed - lunchPassed))
  const inLunch = Boolean(lunchStart && nowMs >= lunchStart.valueOf() && nowMs < lunchEnd.valueOf())
  return { start, off, lunchStart, lunchEnd, totalMs, workMs, workedMs, inLunch }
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

  /** 距离休息日：今天休息算 0 天，否则找下一个非工作日；全周无休时为 null */
  let restDays = null
  let restName = '无休'
  for (let i = 0; i < 8; i += 1) {
    const day = now.startOf('day').add(i, 'day')
    if (!workdays.includes(day.day())) {
      restDays = i
      restName = i === 0 ? '今天' : WEEK_LABELS[day.day()]
      break
    }
  }

  /** 今日工作窗口：扣除午休后的进度 */
  const span = daySpan(now, settings)
  const progress = isWorkday ? Math.min(100, Math.max(0, Math.round((span.workedMs / span.workMs) * 100))) : 0

  /** 状态徽标：工作中 / 午休中 / 待上班 / 已下班 / 休息中 */
  let status = { key: 'rest', label: '休息中' }
  if (isWorkday) {
    if (now.isBefore(todayStart)) status = { key: 'idle', label: '待上班' }
    else if (now.isAfter(todayOff)) status = { key: 'off', label: '已下班' }
    else if (span.inLunch) status = { key: 'lunch', label: '午休中' }
    else status = { key: 'working', label: '工作中' }
  }

  /** 今日收入：按选中的收入方式计算（每日直接按比例，每月按当月工作日数折算到每天） */
  const monthWorkdays = workdaysIn(now, workdays)
  const todayFraction = isWorkday ? span.workedMs / span.workMs : 0
  let income = null
  const hasIncome = incomeMode === 'monthly' ? monthlySalary > 0 : dailyIncome > 0
  if (hasIncome) {
    income = incomeMode === 'monthly'
      ? (monthlySalary / Math.max(1, monthWorkdays)) * todayFraction
      : dailyIncome * todayFraction
  }

  /** 本月已赚：本月已过的工作日 + 今天的进度 */
  let passedWorkdays = 0
  for (let day = 1; day < now.date(); day += 1) {
    if (workdays.includes(now.startOf('month').date(day).day())) passedWorkdays += 1
  }
  const monthEarned = incomeMode === 'monthly'
    ? monthlySalary * ((passedWorkdays + todayFraction) / Math.max(1, monthWorkdays))
    : dailyIncome * (passedWorkdays + todayFraction)
  const dailyAvg = incomeMode === 'monthly' ? monthlySalary / Math.max(1, monthWorkdays) : dailyIncome

  return {
    label,
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    minutes: Math.floor((diff % 3600) / 60),
    seconds: diff % 60,
    payDays: nextPay.diff(now.startOf('day'), 'day'),
    fridayDays,
    restDays,
    restName,
    isWorkday,
    status,
    progress,
    term: nextSolarTerm(now.toDate()),
    festival: nextFestival(now),
    income,
    monthEarned,
    dailyAvg,
    monthWorkdays,
  }
}

/** 预览卡上的倒计时文本：默认 时:分:秒，可带天数前缀 */
export function formatClock(model, withDays = false) {
  const clock = `${pad(model.hours)}:${pad(model.minutes)}:${pad(model.seconds)}`
  return withDays && model.days > 0 ? `${model.days}天 ${clock}` : clock
}

/** 图片背景的最终地址：已解析的上传/链接优先，其次是配置原值，最后是内置场景 */
function resolveBackgroundImage(background, resolvedImage) {
  if (!background || background.type !== 'image') return ''
  if (resolvedImage) return resolvedImage
  // 资源引用尚未从 IndexedDB 解析完成时不要直接拼进 CSS，避免发出无效请求
  if (background.image && !isAssetRef(background.image)) return background.image
  return COUNTDOWN_BACKGROUND_MAP[background.preset]?.image || ''
}

/** 粗算十六进制颜色亮度，用来给浅色背景自动配深色文字 */
function hexLuminance(hex) {
  const text = String(hex || '').replace('#', '')
  if (!/^[0-9a-f]{6}$/i.test(text)) return null
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(text.slice(index, index + 2), 16) / 255)
  return 0.299 * r + 0.587 * g + 0.114 * b
}

export function buildCardStyle(settings, resolvedImage = '') {
  const { background, textColor, font, mask } = settings
  const fontStack = FONT_OPTIONS.find((item) => item.value === font)?.stack || FONT_OPTIONS[0].stack
  const style = { fontFamily: fontStack }
  const image = resolveBackgroundImage(background, resolvedImage)

  if (background.type === 'image' && image) {
    const url = String(image).replace(/"/g, '%22')
    const alpha = Math.min(0.85, Math.max(0, (Number(mask) || 0) / 100))
    style.backgroundImage = alpha > 0
      ? `linear-gradient(rgba(6, 10, 20, ${alpha}), rgba(6, 10, 20, ${alpha})), url("${url}")`
      : `url("${url}")`
    style.backgroundSize = 'cover'
    style.backgroundPosition = 'center'
    style.backgroundColor = COUNTDOWN_BACKGROUND_MAP[background.preset]?.color || '#16324f'
    /** 图片背景上用柔和的浅色描边，避免默认卡片描边在画面上形成亮白框 */
    style['--card-border'] = 'rgba(255, 255, 255, 0.22)'
    style['--card-border-hover'] = 'rgba(255, 255, 255, 0.45)'
    if (!textColor) style['--cd-text'] = '#ffffff'
  } else if (background.type === 'color' && background.color) {
    style.background = background.color
    if (!textColor) {
      const lum = hexLuminance(background.color)
      if (lum !== null) style['--cd-text'] = lum > 0.62 ? '#1b1f2a' : '#ffffff'
    }
  }

  if (textColor) style['--cd-text'] = textColor
  return style
}

export function CountdownContent({ model, show, plan }) {
  const festival = model.festival || model.term
  const tiles = []
  if (show.payday) tiles.push({ key: 'payday', label: '发薪', value: model.payDays, unit: '天' })
  if (show.friday) tiles.push({ key: 'friday', label: '距离周五', value: model.fridayDays, unit: '天' })
  if (show.solarTerm) tiles.push({ key: 'solarTerm', label: festival.name, value: festival.days, unit: '天' })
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
              <span className="cd-seconds">{pad(model.seconds)}</span>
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
