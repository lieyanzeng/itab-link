import { useMemo, useState } from 'react'
import { Calendar } from 'antd'
import dayjs from 'dayjs'
import Widget from '../Widget'
import DateDetailModal from '../DateDetailModal'
import { dayLabel } from '../../services/almanac'
import { WEEK_SHORT, WEEK_TEXT } from '../../utils/format'

/**
 * 布局 → 视图：
 * 4x3 / 6x3 放得下月历；4x2 改为横向周视图；
 * 1x2 / 2x2 / 2x3 用纵向周视图；1x1 / 2x1 只留「今天」，
 * 极窄卡仅显示日期数字，矮宽卡补上年月、星期与农历。
 */
function calendarPlan(size) {
  const key = size?.key || ''
  const cols = size?.cols ?? 2
  const rows = size?.rows ?? 2
  /** 2x2 (330×330) 及以上方形/宽大方卡展示月历 */
  if (key === '2x2' || key === '2x3' || key === '4x3' || key === '6x3' || (cols >= 3 && rows >= 3)) return { view: 'month', title: true }
  /** 旧配置的「通栏一行」（无预设 key 且宽 ≥ 5 格）保留完整的今日信息 */
  if (key === 'full' || (!key && rows <= 1 && cols >= 5)) return { view: 'today', title: false, meta: true, sub: true }
  if (key === '1x1' || (cols <= 1 && rows <= 1)) return { view: 'today', title: false, meta: true, sub: true }
  if (key === '2x1' || rows <= 1) return { view: 'today', title: false, meta: true, sub: true }
  if (cols <= 1) return { view: 'week', orient: 'list', title: false, sub: true }
  return { view: 'week', orient: 'strip', title: false, sub: true }
}

export default function CalendarWidget({ delay, size }) {
  const [value, setValue] = useState(() => dayjs())
  const [detailOpen, setDetailOpen] = useState(false)
  const plan = useMemo(() => calendarPlan(size), [size])

  const openDetail = (date) => {
    setValue(date)
    setDetailOpen(true)
  }

  /** 本周七天（周一为一周起点） */
  const weekDays = useMemo(() => {
    const offset = (value.day() + 6) % 7
    const start = value.subtract(offset, 'day').startOf('day')
    return Array.from({ length: 7 }, (_, index) => start.add(index, 'day'))
  }, [value])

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
      {plan.view === 'month' && (
        <div className="calendar-wrap">
          <Calendar fullscreen={false} value={value} onChange={setValue} onSelect={openDetail} />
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

      <DateDetailModal open={detailOpen} value={value} onClose={() => setDetailOpen(false)} />
    </Widget>
  )
}
