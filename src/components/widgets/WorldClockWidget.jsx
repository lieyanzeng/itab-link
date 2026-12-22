import { useEffect, useMemo, useState } from 'react'
import Widget from '../Widget'
import { WORLD_CITIES } from '../../config/defaults'

function timeIn(zone, date = new Date()) {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: zone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

function dayIn(zone, date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function offsetIn(zone, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' }).formatToParts(date)
  return parts.find((part) => part.type === 'timeZoneName')?.value?.replace('GMT', 'UTC') || ''
}

/** 布局 → 内容计划：窄卡减少城市数量并隐藏时区偏移 */
function worldPlan(size) {
  const cols = size?.cols ?? 6
  const rows = size?.rows ?? 3
  const base = { cities: 4, meta: true, title: true, columns: 'auto', city: true }
  const narrowMeta = cols <= 2
  if (cols <= 1 && rows <= 1) return { ...base, cities: 1, meta: false, title: false, columns: 1, city: false }
  if (rows <= 1) return { ...base, cities: 1, columns: cols >= 2 ? 2 : 1, meta: !narrowMeta, city: false }
  if (cols <= 1) return { ...base, cities: 2, meta: false, title: false, columns: 1 }
  if (cols <= 2 && rows <= 2) return { ...base, cities: 2, columns: 2, meta: !narrowMeta }
  if (rows <= 2) return { ...base, cities: 2, columns: 2, meta: !narrowMeta }
  if (cols <= 2) return { ...base, cities: 4, columns: 2, meta: !narrowMeta }
  return base
}

export default function WorldClockWidget({ delay, size }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const today = dayIn(Intl.DateTimeFormat().resolvedOptions().timeZone, now)
  const plan = useMemo(() => worldPlan(size), [size])
  const cities = WORLD_CITIES.slice(0, plan.cities)

  return (
    <Widget
      className={`world-widget ${plan.columns === 'auto' ? '' : `is-cols-${plan.columns}`}`}
      title={plan.title ? '世界时钟' : ''}
      delay={delay}
      size={size}
      extra={plan.title ? <span className="widget-hint">实时</span> : null}
    >
      <div className="world-grid">
        {cities.map((city) => {
          const cityDay = dayIn(city.zone, now)
          const dayDiff = Math.round((new Date(cityDay) - new Date(today)) / 86400000)
          const dayLabel = dayDiff === 1 ? '明天' : dayDiff === -1 ? '昨天' : '今天'
          return (
            <div className="world-item" key={city.zone}>
              {plan.city && (
                <div className="world-city">
                  {city.name}
                  {plan.meta && <em>{offsetIn(city.zone, now)}</em>}
                </div>
              )}
              <div className="world-time">{timeIn(city.zone, now)}</div>
              {plan.meta && <div className="world-day">{dayLabel}</div>}
            </div>
          )
        })}
      </div>
    </Widget>
  )
}
