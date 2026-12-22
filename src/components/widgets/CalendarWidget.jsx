import { useState } from 'react'
import { Calendar } from 'antd'
import dayjs from 'dayjs'
import Widget from '../Widget'
import DateDetailModal from '../DateDetailModal'

export default function CalendarWidget({ delay }) {
  const [value, setValue] = useState(() => dayjs())
  const [detailOpen, setDetailOpen] = useState(false)

  const openDetail = (date) => {
    setValue(date)
    setDetailOpen(true)
  }

  return (
    <Widget
      className="calendar-widget"
      title="日历"
      delay={delay}
      extra={
        <button type="button" className="widget-hint calendar-more" onClick={() => setDetailOpen(true)}>
          {value.format('YYYY.MM')} · 详情
        </button>
      }
    >
      <div className="calendar-wrap">
        <Calendar fullscreen={false} value={value} onChange={setValue} onSelect={openDetail} />
      </div>
      <DateDetailModal open={detailOpen} value={value} onClose={() => setDetailOpen(false)} />
    </Widget>
  )
}
