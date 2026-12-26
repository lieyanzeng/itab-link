import { lazy, Suspense, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useLazyMounted } from '../../utils/lazy'
import { dayLabel, dayOfYear, lunarParts, yearWeek } from '../../services/almanac'
import { WEEK_SHORT, WEEK_TEXT } from '../../utils/format'
import '@/styles/CalendarWidget.css'

const DateDetailModal = lazy(() => import('../DateDetailModal'))

/** 月历表头（周一为一周起点） */
const MONTH_WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

/**
 * 布局 → 视图（1x1 = 56×56 图标大小迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 仅显示日期数字，2x1 横排日期与年月/星期，1x2 竖排日期/年月/星期/农历，
 * 2x2 红幅年月 + 大日期 + 周次 + 农历，4x2 左侧今日信息 + 右侧整月月历。
 */
function calendarPlan(size) {
  const key = size?.visual || size?.key || ''
  if (key === 'mini') return { view: 'today', title: false, meta: false, sub: false, mini: true }
  if (key === 'bar') return { view: 'today', title: false, meta: true, sub: false, bar: true }
  if (key === 'column') return { view: 'today', title: false, meta: true, sub: true, column: true }
  if (key === '2x1') return { view: 'month' }
  if (key === '1x1') return { view: 'square' }
  return { view: 'week', orient: 'strip', title: false, sub: true }
}

export default function CalendarWidget({ delay, size }) {
  const [value, setValue] = useState(() => dayjs())
  const [viewMonth, setViewMonth] = useState(() => dayjs().startOf('month'))
  /** 翻月方向：is-next / is-prev，驱动月历网格滑入动画；首次渲染为空不播动画 */
  const [monthDir, setMonthDir] = useState('')
  const [detailOpen, setDetailOpen] = useState(false)
  const detailMounted = useLazyMounted(detailOpen)
  const plan = useMemo(() => calendarPlan(size), [size])
  const today = useMemo(() => dayjs().startOf('day'), [])

  const openDetail = (date) => {
    setValue(date)
    setDetailOpen(true)
  }

  const shiftMonth = (delta) => {
    setMonthDir(delta > 0 ? 'is-next' : 'is-prev')
    setViewMonth((current) => current.add(delta, 'month'))
  }

  /** 本周七天（周一为一周起点） */
  const weekDays = useMemo(() => {
    const offset = (value.day() + 6) % 7
    const start = value.subtract(offset, 'day').startOf('day')
    return Array.from({ length: 7 }, (_, index) => start.add(index, 'day'))
  }, [value])

  /** 月历 6 行 × 7 列，从当月 1 号所在周的周一开始 */
  const monthDays = useMemo(() => {
    const first = viewMonth.startOf('month')
    const start = first.subtract((first.day() + 6) % 7, 'day')
    return Array.from({ length: 42 }, (_, index) => start.add(index, 'day'))
  }, [viewMonth])

  const todayInfo = useMemo(() => {
    const date = today.toDate()
    const lunar = lunarParts(date)
    return {
      dayOfYear: dayOfYear(date),
      week: yearWeek(date),
      lunar: lunar ? `${lunar.monthName}${lunar.dayName}` : '',
    }
  }, [today])

  const todayLabel = useMemo(() => dayLabel(value.toDate()), [value])

  return (
    <Widget
      className={`calendar-widget is-${plan.view}`}
      delay={delay}
      size={size}
      extra={
        plan.title ? (
          <button type="button" className="widget-hint calendar-more" onClick={() => setDetailOpen(true)}>
            {value.format('YYYY.MM')} · 详情
          </button>
        ) : null
      }
    >
      {plan.view === 'square' && (
        <button type="button" className="cal-square" onClick={() => openDetail(today)}>
          <span className="cal-square-band">{today.format('YYYY年M月')}</span>
          <span className="cal-square-body">
            <span className="cal-square-day">{today.format('D')}</span>
            <span className="cal-square-count">
              第{todayInfo.dayOfYear}天 第{todayInfo.week}周
            </span>
            <span className="cal-square-lunar">
              {todayInfo.lunar ? `${todayInfo.lunar} ` : ''}
              {WEEK_SHORT[today.day()]}
            </span>
          </span>
        </button>
      )}

      {plan.view === 'month' && (
        <div className="cal-month">
          <div className="cal-month-side">
            <div className="cal-month-title">
              <button type="button" className="cal-month-nav" aria-label="上个月" onClick={() => shiftMonth(-1)}>
                ‹
              </button>
              <span>{viewMonth.format('YYYY年M月')}</span>
              <button type="button" className="cal-month-nav" aria-label="下个月" onClick={() => shiftMonth(1)}>
                ›
              </button>
            </div>
            <button type="button" className="cal-month-today" onClick={() => openDetail(today)}>
              <span className="cal-month-day">{today.format('D')}</span>
              <span className="cal-month-count">
                第{todayInfo.dayOfYear}天 第{todayInfo.week}周
              </span>
              <span className="cal-month-lunar">
                {todayInfo.lunar ? `${todayInfo.lunar} ` : ''}
                {WEEK_SHORT[today.day()]}
              </span>
            </button>
          </div>
          <div className="cal-month-grid">
            <div className="cal-month-weekdays">
              {MONTH_WEEKDAYS.map((name, index) => (
                <span key={name} className={index >= 5 ? 'is-weekend' : ''}>
                  {name}
                </span>
              ))}
            </div>
            {/* 以月份为 key 重挂载网格：每次翻月按方向重播滑入淡入动画 */}
            <div className={`cal-month-days${monthDir ? ` ${monthDir}` : ''}`} key={viewMonth.format('YYYY-MM')}>
              {monthDays.map((day) => {
                const classes = ['cal-month-cell']
                if (day.month() !== viewMonth.month()) classes.push('is-outside')
                if (day.day() === 0 || day.day() === 6) classes.push('is-weekend')
                if (day.isSame(today, 'day')) classes.push('is-today')
                return (
                  <button
                    type="button"
                    key={day.format('YYYY-MM-DD')}
                    className={classes.join(' ')}
                    onClick={() => openDetail(day)}
                  >
                    {day.date()}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {plan.view === 'today' && (
        <button type="button" className="cal-today" onClick={() => openDetail(value)}>
          <span className="cal-today-day">{value.format('DD')}</span>
          {plan.meta && (
            <span className="cal-today-meta">
              <em>{value.format('YYYY.MM')}</em>
              <em>{WEEK_TEXT[value.day()]}</em>
            </span>
          )}
          {plan.sub && <span className={`cal-today-sub is-${todayLabel.kind}`}>{todayLabel.text || '农历'}</span>}
        </button>
      )}

      {plan.view === 'week' && plan.orient === 'list' && (
        <div className="cal-week-list">
          {weekDays.map((day) => {
            const label = dayLabel(day.toDate())
            return (
              <button
                type="button"
                key={day.format('YYYY-MM-DD')}
                className={`cal-week-row${day.isSame(value, 'day') ? ' is-today' : ''}`}
                onClick={() => openDetail(day)}
              >
                <span className="cal-week-name">{WEEK_SHORT[day.day()]}</span>
                <span className="cal-week-day">{day.format('DD')}</span>
                {plan.sub && <span className={`cal-week-sub is-${label.kind}`}>{label.text}</span>}
              </button>
            )
          })}
        </div>
      )}

      {plan.view === 'week' && plan.orient === 'strip' && (
        <div className="cal-week-strip">
          {weekDays.map((day) => {
            const label = dayLabel(day.toDate())
            return (
              <button
                type="button"
                key={day.format('YYYY-MM-DD')}
                className={`cal-week-cell${day.isSame(value, 'day') ? ' is-today' : ''}`}
                onClick={() => openDetail(day)}
              >
                <span className="cal-week-name">{WEEK_SHORT[day.day()]}</span>
                <span className="cal-week-day">{day.format('DD')}</span>
                <span className={`cal-week-sub is-${label.kind}`}>{label.text}</span>
              </button>
            )
          })}
        </div>
      )}

      {detailMounted && (
        <Suspense fallback={null}>
          <DateDetailModal open={detailOpen} value={value} onClose={() => setDetailOpen(false)} />
        </Suspense>
      )}
    </Widget>
  )
}
