import { useMemo, useState } from 'react'
import { Calendar } from 'antd'
import dayjs from 'dayjs'
import Widget from '../Widget'
import DateDetailModal from '../DateDetailModal'
import { dayLabel } from '../../services/almanac'
import { WEEK_SHORT, WEEK_TEXT } from '../../utils/format'
import '@/styles/CalendarWidget.css'

/**
 * 布局 → 视图（1x1 = 56×56 图标大小迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 仅显示日期数字，2x1 横排日期与年月/星期，1x2 竖排日期/年月/星期/农历，
 * 2x2 / 4x2 展示今日日期、年月、星期与农历。
 */
function calendarPlan(size) {
  const key = size?.visual || size?.key || ''
  if (key === 'mini') return { view: 'today', title: false, meta: false, sub: false, mini: true }
  if (key === 'bar') return { view: 'today', title: false, meta: true, sub: false, bar: true }
  if (key === 'column') return { view: 'today', title: false, meta: true, sub: true, column: true }
  if (key === '1x1' || key === '2x1') return { view: 'today', title: false, meta: true, sub: true }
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
