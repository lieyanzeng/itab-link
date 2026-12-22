import { useEffect, useState } from 'react'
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

export default function WorldClockWidget({ delay }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const today = dayIn(Intl.DateTimeFormat().resolvedOptions().timeZone, now)

  return (
    <Widget className="world-widget" title="世界时钟" delay={delay} extra={<span className="widget-hint">实时</span>}>
      <div className="world-grid">
        {WORLD_CITIES.map((city) => {
          const cityDay = dayIn(city.zone, now)
          const dayDiff = Math.round((new Date(cityDay) - new Date(today)) / 86400000)
          const dayLabel = dayDiff === 1 ? '明天' : dayDiff === -1 ? '昨天' : '今天'
          return (
            <div className="world-item" key={city.zone}>
              <div className="world-city">
                {city.name}
                <em>{offsetIn(city.zone, now)}</em>
              </div>
              <div className="world-time">{timeIn(city.zone, now)}</div>
              <div className="world-day">{dayLabel}</div>
            </div>
          )
        })}
      </div>
    </Widget>
  )
}
