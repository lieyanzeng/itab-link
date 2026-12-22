import { useEffect, useMemo, useState } from 'react'
import Widget from '../Widget'
import { isoWeek, lunarParts, yearWeek } from '../../services/almanac'
import { WEEK_SHORT, lunarText } from '../../utils/format'

/** 布局 → 内容计划：窄卡或矮卡隐藏年月条与周次，只留日期与简短农历 */
function almanacPlan(size) {
  const cols = size?.cols ?? 4
  const rows = size?.rows ?? 3
  if (cols <= 1 || rows <= 1) return { band: false, weeks: false, short: true }
  return { band: true, weeks: true, short: false }
}

export default function AlmanacWidget({ delay, size }) {
  const [now, setNow] = useState(() => new Date())
  const plan = useMemo(() => almanacPlan(size), [size])

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  const lunar = lunarText(now)
  const short = lunarParts(now)?.dayName || ''

  return (
    <Widget className={`almanac-widget${plan.short ? ' is-narrow' : ''}`} delay={delay} size={size}>
      {plan.band && (
        <div className="alm-band">
          {now.getFullYear()}年{now.getMonth() + 1}月
        </div>
      )}
      <div className="alm-body">
        <div className="alm-day">{now.getDate()}</div>
        {plan.weeks && (
          <div className="alm-weeks">
            <span>第{yearWeek(now)}周</span>
            <span>第{isoWeek(now)}周</span>
          </div>
        )}
        <div className="alm-lunar">
          {plan.short ? short || '农历' : lunar || '农历'} {WEEK_SHORT[now.getDay()]}
        </div>
      </div>
    </Widget>
  )
}
