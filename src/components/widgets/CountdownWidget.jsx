import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import { useLazyMounted } from '../../utils/lazy'
import { CountdownContent, buildCardStyle, computeModel, readSettings } from './countdownShared'
import '@/styles/CountdownWidget.css'

const CountdownSettingsModal = lazy(() => import('./CountdownSettingsModal'))

/**
 * 布局 → 内容计划（1x1 = 56×56 图标大小迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 只显示时:分，2x1 / 1x2 显示标题 + 时:分，2x2 方卡保留主计时 + 2 张信息格，
 * 4x2 宽卡对齐参考「下班倒计时」：带秒倒计时 + 一排 4 张信息格。
 */
function countdownPlan(size) {
  const key = size?.visual || size?.key || ''
  const base = { tiles: 4, seconds: true, days: true, tileCols: 4, narrow: false, mini: false, bar: false, column: false }
  if (key === 'mini') return { ...base, tiles: 0, seconds: false, days: false, tileCols: 0, narrow: false, mini: true }
  if (key === 'bar') return { ...base, tiles: 0, seconds: false, days: false, tileCols: 0, narrow: false, bar: true }
  if (key === 'column') return { ...base, tiles: 0, seconds: false, days: false, tileCols: 0, narrow: false, column: true }
  if (key === '1x1') return { ...base, tiles: 2, seconds: false, tileCols: 2, narrow: true }
  if (key === '2x1') return { ...base, tiles: 4, tileCols: 4, seconds: true, narrow: false }
  return base
}

export default function CountdownWidget({ delay, size }) {
  const { config } = useConfig()
  const [now, setNow] = useState(() => dayjs())
  const [open, setOpen] = useState(false)
  const settingsModalMounted = useLazyMounted(open)

  useEffect(() => {
    const timer = setInterval(() => setNow(dayjs()), 1000)
    return () => clearInterval(timer)
  }, [])

  const plan = useMemo(() => countdownPlan(size), [size])
  const settings = useMemo(() => readSettings(config), [config])
  const model = useMemo(() => computeModel(now, settings), [now, settings])
  const cardStyle = useMemo(() => buildCardStyle(settings), [settings])

  return (
    <>
      <Widget
        className="countdown-widget is-clickable"
        delay={delay}
        size={size}
        style={cardStyle}
        onClick={() => setOpen(true)}
      >
        <CountdownContent model={model} show={settings.show} plan={plan} />
      </Widget>

      {settingsModalMounted && (
        <Suspense fallback={null}>
          <CountdownSettingsModal open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
