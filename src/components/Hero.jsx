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

/**
 * 时间数字滚动：值变化时旧值向上滑出、新值从下方滑入（odometer 效果）。
 * 首帧静态渲染不播动画；外层不裁切以保留 flex 基线对齐，裁切交给内层 view。
 */
function RollValue({ value, className = '' }) {
  const [roll, setRoll] = useState({ current: value, previous: null, tick: 0 })
  if (roll.current !== value) {
    setRoll({ current: value, previous: roll.current, tick: roll.tick + 1 })
  }
  const rolling = roll.previous !== null
  return (
    <span className={`clock-roll ${className}`.trim()}>
      <span className="clock-roll-view">
        {rolling && (
          <span key={`out-${roll.tick}`} className="clock-roll-out" aria-hidden="true">
            {roll.previous}
          </span>
        )}
        <span key={`in-${roll.tick}`} className={rolling ? 'clock-roll-in' : undefined}>
          {roll.current}
        </span>
      </span>
    </span>
  )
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
            {!hour24 && <RollValue value={now.getHours() < 12 ? '上午' : '下午'} className="clock-period" />}
            <RollValue value={pad(hour)} />
            <span className="clock-colon">:</span>
            <RollValue value={pad(now.getMinutes())} />
            {showSeconds && <RollValue value={pad(now.getSeconds())} className="clock-seconds" />}
          </div>

          {dateParts.length > 0 && <div className="clock-sub">{dateParts.join(' · ')}</div>}
        </>
      )}

      {resolveSearchBar(config.search).show && <SearchBar onOpenSettings={onOpenSettings} />}
    </section>
  )
}
