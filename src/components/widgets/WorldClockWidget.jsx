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

/** 布局 → 内容计划：按卡片可容纳的行列数决定城市数量、列数与副信息显隐 */
function worldPlan(size) {
  const key = size?.key || ''
  const cols = size?.cols ?? 2
  const rows = size?.rows ?? 1
  const base = { cities: 4, city: true, offset: false, day: false, title: false, hint: false, columns: 2 }
  /** 旧配置的「通栏一行」（无预设 key 且宽 ≥ 5 格）四座城市排成一行 */
  if (key === "full" || (!key && rows <= 1 && cols >= 5)) return { ...base, columns: 4, offset: true, day: true }
  /** 1x1 = 150×150 方卡：2×2 城市时间宫格；2x1 = 330×150 宽卡：四城横向一排 */
  if (key === '2x1' || (rows <= 1 && cols >= 2)) return { ...base, columns: 4 }
  if (cols <= 1 && rows >= 2) return { ...base, cities: 4, columns: 1, offset: true, day: true }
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
      className={`world-widget is-cols-${plan.columns}`}
      delay={delay}
      size={size}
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
                  {plan.offset && <em>{offsetIn(city.zone, now)}</em>}
                </div>
              )}
              <div className="world-time">{timeIn(city.zone, now)}</div>
              {plan.day && <div className="world-day">{dayLabel}</div>}
            </div>
          )
        })}
      </div>
    </Widget>
  )
}
