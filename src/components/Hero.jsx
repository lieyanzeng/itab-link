import { useEffect, useState } from 'react'
import { WEEK_TEXT, lunarText, pad } from '../utils/format'
import { CLOCK_FONTS, resolveSearchBar } from '../config/defaults'
import { useConfig } from '../store/ConfigContext'
import SearchBar from './SearchBar'

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export default function Hero({ onOpenSettings }) {
  const now = useNow()
  const { config, update } = useConfig()
  const clock = config.clock || {}
  const {
    show = true,
    showDate = true,
    showWeek = true,
    showLunar = true,
    hour24 = true,
    showSeconds = true,
    size = 130,
    font = 'system',
    color = '',
    bold = false,
  } = clock

  const dateParts = []
  if (showDate) dateParts.push(`${now.getMonth() + 1}月${now.getDate()}日`)
  if (showWeek) dateParts.push(WEEK_TEXT[now.getDay()])
  const lunar = showLunar ? lunarText(now) : ''
  if (lunar) dateParts.push(`农历${lunar}`)

  const fontStack = CLOCK_FONTS.find((item) => item.value === font)?.stack || CLOCK_FONTS[0].stack
  const style = { '--clock-size': `${size}px`, '--clock-font': fontStack }
  if (color) style['--clock-color'] = color

  const hour = hour24 ? now.getHours() : now.getHours() % 12 || 12

  return (
    <section className={`hero ${color ? 'is-clock-custom' : ''} ${bold ? 'is-clock-bold' : ''}`} style={style}>
      {show && (
        <>
          <div className="clock" aria-label="当前时间" onDoubleClick={() => update({ minimal: !config.minimal })}>
            {!hour24 && <span className="clock-period">{now.getHours() < 12 ? '上午' : '下午'}</span>}
            <span>{pad(hour)}</span>
            <span className="clock-colon">:</span>
            <span>{pad(now.getMinutes())}</span>
            {/* 以秒数为 key：每秒换值即重挂载，重播秒数轻跳动画（见 global.css 的 clockSecTick） */}
            {showSeconds && (
              <span className="clock-seconds" key={pad(now.getSeconds())}>
                {pad(now.getSeconds())}
              </span>
            )}
          </div>

          {dateParts.length > 0 && <div className="clock-sub">{dateParts.join(' · ')}</div>}
        </>
      )}

      {resolveSearchBar(config.search).show && <SearchBar onOpenSettings={onOpenSettings} />}
    </section>
  )
}
