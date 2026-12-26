import { lazy, Suspense, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import { useLazyMounted } from '../../utils/lazy'
import { computeEvent, eventVerb, readEvents } from './daysShared'
import '@/styles/DaysWidget.css'

const DaysModal = lazy(() => import('./DaysModal'))

/**
 * 布局 → 视图（1x1 = 56×56 迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 只显示主事件数值，2x1 / 1x2 显示主事件标题 + 数值，
 * 2x2 方卡三行紧凑列表，4x2 宽卡左侧主事件大数字 + 右侧三条倒计时。
 */
function daysPlan(size) {
  const key = size?.visual || size?.key || ''
  if (key === 'mini') return { view: 'mini' }
  if (key === 'bar') return { view: 'bar' }
  if (key === 'column') return { view: 'column' }
  if (key === '1x1') return { view: 'compact' }
  return { view: 'wide' }
}

export default function DaysWidget({ delay, size }) {
  const { config } = useConfig()
  const [open, setOpen] = useState(false)
  const modalMounted = useLazyMounted(open)
  const plan = useMemo(() => daysPlan(size), [size])
  const events = useMemo(() => readEvents(config), [config])
  const today = useMemo(() => dayjs().startOf('day'), [])
  const items = useMemo(() => events.map((event) => computeEvent(event, today)), [events, today])
  /** 主事件：优先置顶 / 开启独立组件的事件，否则取第一条 */
  const hero = items.find((item) => item.event.pinned || item.event.solo) || items[0]
  const rest = hero ? items.filter((item) => item !== hero) : []
  const compactItems = items.slice(0, 3)

  return (
    <>
      <Widget
        className={`days-widget is-${plan.view}`}
        delay={delay}
        size={size}
        onClick={() => setOpen(true)}
      >
        {!hero && <div className="days-empty">暂无倒数日</div>}

        {hero && plan.view === 'wide' && (
          <div className="days-wide">
            <div className="days-hero">
              <div className="days-hero-label">
                {hero.event.title}
                <em>{eventVerb(hero.kind)}</em>
              </div>
              <div className="days-hero-value">
                {hero.days}
                <small>天</small>
              </div>
              <div className="days-hero-date">{hero.target.format('YYYY-MM-DD')}</div>
            </div>
            <div className="days-side">
              {rest.slice(0, 3).map((item) => (
                <div className="days-side-row" key={item.event.id}>
                  <span>{item.event.title}</span>
                  <strong>
                    {item.days}
                    <small>天</small>
                  </strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {hero && plan.view === 'compact' && (
          <div className="days-compact">
            {compactItems.map((item) => (
              <div className="days-compact-row" key={item.event.id}>
                <span>{item.event.title}</span>
                <strong>
                  {item.days}
                  <small>天</small>
                </strong>
              </div>
            ))}
          </div>
        )}

        {hero && plan.view === 'mini' && (
          <div className="days-mini">
            <strong>{hero.days}</strong>
            <small>天</small>
          </div>
        )}

        {hero && plan.view === 'bar' && (
          <div className="days-bar">
            <span className="days-bar-label">{hero.event.title}</span>
            <strong>
              {hero.days}
              <small>天</small>
            </strong>
          </div>
        )}

        {hero && plan.view === 'column' && (
          <div className="days-column">
            <span className="days-column-label">{hero.event.title}</span>
            <strong>
              {hero.days}
              <small>天</small>
            </strong>
          </div>
        )}
      </Widget>

      {modalMounted && (
        <Suspense fallback={null}>
          <DaysModal open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
