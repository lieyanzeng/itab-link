import { useConfig } from '../store/ConfigContext'
import { WIDGETS } from '../config/widgets'
import BookmarksWidget from './widgets/BookmarksWidget'
import HotListWidget from './widgets/HotListWidget'
import CalendarWidget from './widgets/CalendarWidget'
import WeatherWidget from './widgets/WeatherWidget'
import CountdownWidget from './widgets/CountdownWidget'
import WorldClockWidget from './widgets/WorldClockWidget'
import QuickActionsWidget from './widgets/QuickActionsWidget'
import AlmanacWidget from './widgets/AlmanacWidget'
import DockWidget from './widgets/DockWidget'

/** 注册表 key → 组件，新增组件在此挂载即可 */
const NODES = {
  weather: WeatherWidget,
  hot: HotListWidget,
  countdown: CountdownWidget,
  almanac: AlmanacWidget,
  dock: DockWidget,
  bookmarks: BookmarksWidget,
  calendar: CalendarWidget,
  quick: QuickActionsWidget,
  world: WorldClockWidget,
}

export default function WidgetBoard({ onOpenSettings }) {
  const { config } = useConfig()
  const visible = WIDGETS.filter((item) => config.widgets?.[item.key] !== false && NODES[item.key])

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
        const Component = NODES[item.key]
        return (
          <div className={`widget-slot ${item.className}`} key={item.key}>
            <Component delay={index * 60} onOpenSettings={onOpenSettings} />
          </div>
        )
      })}
    </div>
  )
}
