import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import { nextSolarTerm } from '../../services/almanac'
import { pad } from '../../utils/format'

const MONEY = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })

function splitTime(text) {
  const [hour, minute] = String(text || '09:00').split(':').map(Number)
  return { hour: Number.isFinite(hour) ? hour : 9, minute: Number.isFinite(minute) ? minute : 0 }
}

const workdayCache = new Map()

/** 某月的工作日（周一至周五）天数 */
function workdaysIn(month) {
  const key = month.format('YYYY-MM')
  if (!workdayCache.has(key)) {
    let total = 0
    for (let day = 1; day <= month.daysInMonth(); day += 1) {
      const weekday = month.date(day).day()
      if (weekday !== 0 && weekday !== 6) total += 1
    }
    workdayCache.set(key, total)
  }
  return workdayCache.get(key)
}

export default function CountdownWidget({ delay, onOpenSettings }) {
  const { config } = useConfig()
  const [now, setNow] = useState(() => dayjs())

  useEffect(() => {
    const timer = setInterval(() => setNow(dayjs()), 1000)
    return () => clearInterval(timer)
  }, [])

  const model = useMemo(() => {
    const startClock = splitTime(config.work?.startTime)
    const offClock = splitTime(config.work?.offTime)
    const isWeekend = now.day() === 0 || now.day() === 6
    const todayStart = now.startOf('day').hour(startClock.hour).minute(startClock.minute).second(0)
    const todayOff = now.startOf('day').hour(offClock.hour).minute(offClock.minute).second(0)

    let label = '下班还有'
    let target = todayOff
    if (isWeekend) {
      label = '距离周一上班'
      target = now
        .add(now.day() === 6 ? 2 : 1, 'day')
        .startOf('day')
        .hour(startClock.hour)
        .minute(startClock.minute)
        .second(0)
    } else if (now.isAfter(todayOff)) {
      label = '距离明天上班'
      target = now.add(1, 'day').startOf('day').hour(startClock.hour).minute(startClock.minute).second(0)
    }

    /** 发薪日：今天未过则取本月，已过则取下月；小月自动收尾 */
    const payday = Math.min(31, Math.max(1, Math.round(Number(config.work?.payday) || 10)))
    const payMonth = now.date() <= payday ? now.startOf('month') : now.add(1, 'month').startOf('month')
    const nextPay = payMonth.date(Math.min(payday, payMonth.daysInMonth())).startOf('day')

    /** 今日收入：月薪 ÷ 当月工作日 ÷ 每日工时 × 今日已工作时长 */
    const salary = Number(config.work?.monthlySalary) || 0
    let income = null
    if (salary > 0) {
      const dailyMs = Math.max(1, todayOff.valueOf() - todayStart.valueOf())
      const workedMs = isWeekend ? 0 : Math.min(Math.max(0, now.valueOf() - todayStart.valueOf()), dailyMs)
      income = (salary / workdaysIn(now)) * (workedMs / dailyMs)
    }

    return {
      label,
      target,
      payDays: nextPay.diff(now.startOf('day'), 'day'),
      term: nextSolarTerm(now.toDate()),
      income,
    }
  }, [now, config.work])

  const diff = Math.max(0, model.target.diff(now, 'second'))
  const days = Math.floor(diff / 86400)
  const hours = Math.floor((diff % 86400) / 3600)
  const minutes = Math.floor((diff % 3600) / 60)
  const seconds = diff % 60

  return (
    <Widget className="countdown-widget" delay={delay}>
      <div className="cd-main">
        <div className="cd-label">{model.label}</div>
        <div className="cd-value">
          {days > 0 && (
            <>
              <span>{days}</span>
              <em className="cd-unit">天</em>
            </>
          )}
          <span>{pad(hours)}</span>
          <em>:</em>
          <span>{pad(minutes)}</span>
          <em className="cd-colon-sec">:</em>
          <span className="cd-seconds">{pad(seconds)}</span>
        </div>
      </div>

      <div className="cd-tiles">
        <div className="cd-tile">
          <span>发薪</span>
          <strong>
            {model.payDays}
            <em>天</em>
          </strong>
        </div>
        <div className="cd-tile">
          <span>{model.term.name}</span>
          <strong>
            {model.term.days}
            <em>天</em>
          </strong>
        </div>
        <button type="button" className="cd-tile" onClick={() => onOpenSettings?.('widgets')} title="在设置中填写月薪">
          <span>今天赚了</span>
          <strong>
            {model.income === null ? (
              '未设置'
            ) : (
              <>
                {MONEY.format(model.income)}
                <em>¥</em>
              </>
            )}
          </strong>
        </button>
      </div>
    </Widget>
  )
}
