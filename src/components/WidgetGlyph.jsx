import {
  AlarmClock,
  Bookmark,
  CalendarDays,
  CalendarHeart,
  CloudSun,
  Earth,
  Flame,
  LayoutGrid,
  LockKeyhole,
  MoonStar,
  NotebookPen,
  SquareCheckBig,
  Zap,
} from 'lucide-react'

/** 小组件 key → 身份字形；纯映射，未知 key 回退到宫格图标 */
const WIDGET_GLYPHS = {
  weather: CloudSun,
  hot: Flame,
  countdown: AlarmClock,
  days: CalendarHeart,
  almanac: MoonStar,
  dock: LayoutGrid,
  bookmarks: Bookmark,
  calendar: CalendarDays,
  memo: NotebookPen,
  todo: SquareCheckBig,
  quick: Zap,
  world: Earth,
  crypto: LockKeyhole,
}

/**
 * 小组件身份图标磁贴：色相渐变底 + 白色字形（样式见 global.css 的 .glyph-tile）。
 * hue 一般取 config/widgets.js 里该小组件的 hue，size 为磁贴边长（px）。
 */
export default function WidgetGlyph({ widgetKey, hue, size }) {
  const Glyph = WIDGET_GLYPHS[widgetKey] || LayoutGrid
  return (
    <span
      className="glyph-tile"
      style={{ '--hue': hue ?? 214, ...(size ? { '--tile-size': `${size}px` } : {}) }}
      aria-hidden="true"
    >
      <Glyph />
    </span>
  )
}
