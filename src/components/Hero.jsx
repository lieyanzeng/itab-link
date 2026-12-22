import { useEffect, useState } from 'react'
import { dateText, greetingOf, lunarText, pad } from '../utils/format'
import SearchBar from './SearchBar'

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export default function Hero() {
  const now = useNow()
  const lunar = lunarText(now)

  return (
    <section className="hero">
      <div className="greeting-chip">
        <span className="greeting-dot" />
        <span>
          {greetingOf(now)}，欢迎回来{lunar ? ` · 农历${lunar}` : ''}
        </span>
      </div>

      <div className="clock" aria-label="当前时间">
        <span>{pad(now.getHours())}</span>
        <span className="clock-colon">:</span>
        <span>{pad(now.getMinutes())}</span>
        <span className="clock-seconds">{pad(now.getSeconds())}</span>
      </div>

      <div className="clock-sub">{dateText(now)}</div>

      <SearchBar />
    </section>
  )
}
