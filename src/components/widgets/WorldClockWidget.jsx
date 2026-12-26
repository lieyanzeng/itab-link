import { useEffect, useMemo, useState } from 'react'
import Widget from '../Widget'
import { WORLD_CITIES } from '../../config/defaults'
import '@/styles/WorldClockWidget.css'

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

/** 布局 → 内容计划：1x1 只显示一个时间；2x1 横排 2 城、1x2 竖排 2 城；2x2 展示 2×2 城市宫格；4x2 展示四城横向一排 */
function worldPlan(size) {
  const key = size?.visual || size?.key || ''
  const base = { cities: 4, city: true, offset: false, day: false, title: false, hint: false, columns: 2, mini: false, bar: false, column: false }
  if (key === 'mini') return { ...base, cities: 1, columns: 1, city: false, offset: false, day: false, mini: true }
  if (key === 'bar') return { ...base, cities: 2, columns: 2, offset: false, day: false, bar: true }
  if (key === 'column') return { ...base, cities: 2, columns: 1, offset: false, day: false, column: true }
  if (key === '2x1') return { ...base, columns: 4 }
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
          const timeText = timeIn(city.zone, now)
          return (
            <div className="world-item" key={city.zone}>
              {plan.city && (
                <div className="world-city">
                  {city.name}
                  {plan.offset && <em>{offsetIn(city.zone, now)}</em>}
                </div>
              )}
              {/* 以时间为 key：跨分钟换值才重挂载，重播淡入微移动画（见 WorldClockWidget.css 的 worldMinuteTick） */}
              <div className="world-time" key={timeText}>{timeText}</div>
              {plan.day && <div className="world-day">{dayLabel}</div>}
            </div>
          )
        })}
      </div>
    </Widget>
  )
}
