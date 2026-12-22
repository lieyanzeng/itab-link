import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'

function splitTime(text) {
  const [hour, minute] = String(text || '09:00').split(':').map(Number)
  return { hour: Number.isFinite(hour) ? hour : 9, minute: Number.isFinite(minute) ? minute : 0 }
}

export default function CountdownWidget({ delay }) {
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

    if (!isWeekend) {
      let off = todayOff
      if (now.isAfter(off)) off = now.add(1, 'day').hour(offClock.hour).minute(offClock.minute).second(0)
      const saturday = now.day() === 6 ? now : now.add(6 - now.day(), 'day').startOf('day')
      const workProgress = Math.min(1, Math.max(0, (now - todayStart) / (todayOff - todayStart)))
      return {
        mode: 'work',
        primaryLabel: now.isAfter(todayOff) ? '距离明天上班' : '距离下班',
        primaryTarget: off,
        secondaryLabel: '距离周末',
        secondaryTarget: saturday,
        progress: workProgress,
        progressLabel: '今日工作进度',
        workHours: Math.max(0, (now - todayStart) / 3600000).toFixed(1),
      }
    }

    const nextMonday = now.add(now.day() === 6 ? 2 : 1, 'day').startOf('day')
      .hour(startClock.hour).minute(startClock.minute).second(0)
    const weekendStart = now.startOf('day')
    const weekendProgress = Math.min(1, Math.max(0, (now - weekendStart) / (nextMonday - weekendStart)))
    return {
      mode: 'weekend',
      primaryLabel: '距离周一上班',
      primaryTarget: nextMonday,
      secondaryLabel: '周末进度',
      secondaryTarget: null,
      progress: weekendProgress,
      progressLabel: '周末进度',
      workHours: null,
    }
  }, [now, config.work])

  const diff = Math.max(0, model.primaryTarget.diff(now, 'second'))
  const days = Math.floor(diff / 86400)
  const hours = Math.floor((diff % 86400) / 3600)
  const minutes = Math.floor((diff % 3600) / 60)
  const seconds = diff % 60

  const weekendDiff = model.secondaryTarget ? Math.max(0, model.secondaryTarget.diff(now, 'second')) : 0
  const weekendDays = Math.floor(weekendDiff / 86400)
  const weekendHours = Math.floor((weekendDiff % 86400) / 3600)
  const weekendMinutes = Math.floor((weekendDiff % 3600) / 60)

  return (
    <Widget
      className="countdown-widget"
      title="打工倒计时"
      delay={delay}
      extra={<span className="widget-hint">{model.mode === 'work' ? '工作日' : '周末'}</span>}
    >
      <div className="cd-main">
        <div className="cd-label">{model.primaryLabel}</div>
        <div className="cd-value">
          {days > 0 && (
            <>
              <span>{days}</span>
              <em className="cd-unit">天</em>
            </>
          )}
          <span>{String(hours).padStart(2, '0')}</span>
          <em>:</em>
          <span>{String(minutes).padStart(2, '0')}</span>
          <em>:</em>
          <span className="cd-seconds">{String(seconds).padStart(2, '0')}</span>
        </div>
      </div>

      <div className="cd-progress">
        <div className="cd-progress-bar">
          <i style={{ width: `${Math.round(model.progress * 100)}%` }} />
        </div>
        <div className="cd-progress-text">
          <span>{model.progressLabel}</span>
          <strong>{Math.round(model.progress * 100)}%</strong>
        </div>
      </div>

      <div className="cd-footer">
        <div>
          <span>{model.secondaryLabel}</span>
          <strong>
            {model.secondaryTarget
              ? `${weekendDays} 天 ${String(weekendHours).padStart(2, '0')}:${String(weekendMinutes).padStart(2, '0')}`
              : '尽情放松'}
          </strong>
        </div>
        <div>
          <span>{model.mode === 'work' ? '今日在线' : '本周目标'}</span>
          <strong>{model.mode === 'work' ? `${model.workHours} 小时` : '好好休息'}</strong>
        </div>
      </div>
    </Widget>
  )
}
