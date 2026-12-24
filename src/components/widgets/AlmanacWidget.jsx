import { useEffect, useMemo, useState } from 'react'
import Widget from '../Widget'
import { isoWeek, lunarParts, yearWeek } from '../../services/almanac'
import { WEEK_SHORT, lunarText } from '../../utils/format'
import '@/styles/AlmanacWidget.css'

/** 布局 → 内容计划：1x1 迷你卡只留日期数字；2x1 / 1x2 横竖条卡留日期 + 简短农历；2x2 / 4x2 完整展示红色年月横幅 + 大日期 + 周次 + 农历 */
function almanacPlan(size) {
  const key = size?.visual || size?.key || ''
  if (key === 'mini') return { band: false, weeks: false, short: true, mini: true }
  if (key === 'bar') return { band: false, weeks: false, short: true, bar: true }
  if (key === 'column') return { band: false, weeks: false, short: true, column: true }
  if (key || (size?.height >= 140 && size?.cols >= 1)) return { band: true, weeks: true, short: false }
  return { band: false, weeks: false, short: true }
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
