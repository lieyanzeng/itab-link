import { useState } from 'react'
import { Calendar } from 'antd'
import dayjs from 'dayjs'
import Widget from '../Widget'

export default function CalendarWidget({ delay }) {
  const [value, setValue] = useState(dayjs())

  return (
    <Widget className="calendar-widget" title="日历" delay={delay} extra={<span className="widget-hint">{value.format('YYYY.MM')}</span>}>
      <div className="calendar-wrap">
        <Calendar fullscreen={false} value={value} onChange={setValue} />
      </div>
    </Widget>
  )
}
