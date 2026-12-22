import { useConfig } from '../store/ConfigContext'
import BookmarksWidget from './widgets/BookmarksWidget'
import HotListWidget from './widgets/HotListWidget'
import CalendarWidget from './widgets/CalendarWidget'
import WeatherWidget from './widgets/WeatherWidget'
import CountdownWidget from './widgets/CountdownWidget'
import WorldClockWidget from './widgets/WorldClockWidget'
import QuickActionsWidget from './widgets/QuickActionsWidget'

const ORDER = [
  { key: 'bookmarks', className: 'w-bookmarks', node: BookmarksWidget },
  { key: 'hot', className: 'w-hot', node: HotListWidget },
  { key: 'calendar', className: 'w-calendar', node: CalendarWidget },
  { key: 'weather', className: 'w-weather', node: WeatherWidget },
  { key: 'countdown', className: 'w-countdown', node: CountdownWidget },
  { key: 'world', className: 'w-world', node: WorldClockWidget },
  { key: 'quick', className: 'w-quick', node: QuickActionsWidget },
]

export default function WidgetBoard({ onOpenSettings }) {
  const { config } = useConfig()
  const visible = ORDER.filter((item) => config.widgets?.[item.key] !== false)

  if (!visible.length) {
    return (
      <div className="widget-board is-empty">
        <p>所有小组件都已隐藏，可在右上角「设置 → 小组件」中重新开启。</p>
      </div>
    )
  }

  return (
    <div className="widget-board">
      {visible.map((item, index) => {
        const Component = item.node
        return (
          <div className={`widget-slot ${item.className}`} key={item.key}>
            <Component delay={index * 60} onOpenSettings={onOpenSettings} />
          </div>
        )
      })}
    </div>
  )
}
