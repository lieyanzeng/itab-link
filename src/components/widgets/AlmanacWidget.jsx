import { useEffect, useState } from 'react'
import Widget from '../Widget'
import { isoWeek, yearWeek } from '../../services/almanac'
import { WEEK_SHORT, lunarText } from '../../utils/format'

export default function AlmanacWidget({ delay }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  const lunar = lunarText(now)

  return (
    <Widget className="almanac-widget" delay={delay}>
      <div className="alm-band">
        {now.getFullYear()}年{now.getMonth() + 1}月
      </div>
      <div className="alm-body">
        <div className="alm-day">{now.getDate()}</div>
        <div className="alm-weeks">
          <span>第{yearWeek(now)}周</span>
          <span>第{isoWeek(now)}周</span>
        </div>
        <div className="alm-lunar">
          {lunar || '农历'} {WEEK_SHORT[now.getDay()]}
        </div>
      </div>
    </Widget>
  )
}
