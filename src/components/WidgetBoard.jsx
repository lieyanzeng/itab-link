import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { App, Button, ConfigProvider as AntConfigProvider, Input, Modal, theme } from 'antd'
import { AppstoreOutlined, DeleteOutlined, EditOutlined, HomeOutlined } from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'
import { LEGACY_WIDGET_SIZES, WIDGETS, WIDGET_SIZES } from '../config/widgets'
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

const WIDGET_ICON_PRESETS = ['⭐', '🌤️', '🔥', '📅', '⏰', '📚', '🧩', '🚀', '🎨', '💼', '🎵', '⚡']
const MENU_WIDTH = 232
const MENU_HEIGHT = 340

/** 图标编辑弹窗固定浅色，避免深色页面主题影响 antd 表单控件 */
const LIGHT_MODAL_THEME = {
  algorithm: theme.defaultAlgorithm,
  token: { colorPrimary: '#1677ff', borderRadius: 10 },
}

/** 当前尺寸：优先右键选择的像素预设，否则用注册表默认布局；兼容旧配置的 2 / 4 */
function resolveSize(item, sizes) {
  const raw = sizes?.[item.key] || item.layout
  const preset = WIDGET_SIZES.find((size) => size.key === raw)
  if (preset) return { key: preset.key, width: preset.width, height: preset.height, cols: null }
  const legacy = LEGACY_WIDGET_SIZES[raw]
  if (legacy) return { key: legacy.key, width: legacy.width, height: legacy.height, cols: legacy.cols }
  return { key: '', width: null, height: item.size.height, cols: item.size.cols }
}

export default function WidgetBoard({ onOpenSettings }) {
  const { config, update, patchConfig } = useConfig()
  const { message } = App.useApp()
  const [dragKey, setDragKey] = useState('')
  const [overKey, setOverKey] = useState('')
  const [menu, setMenu] = useState(null)
  const [iconEditor, setIconEditor] = useState(null)
  const [iconDraft, setIconDraft] = useState('')
  const dragFrame = useRef(0)
  const menuRef = useRef(null)

  /** 展示顺序：先按用户拖拽保存的顺序，其余按注册表顺序追加 */
  const ordered = useMemo(() => {
    const known = WIDGETS.filter((item) => NODES[item.key])
    const saved = (config.layout?.order || []).filter((key) => known.some((item) => item.key === key))
    const rest = known.filter((item) => !saved.includes(item.key))
    return [...saved.map((key) => known.find((item) => item.key === key)), ...rest]
  }, [config.layout])

  const visible = ordered.filter((item) => config.widgets?.[item.key] !== false)
  const menuItem = menu ? ordered.find((item) => item.key === menu.key) : null
  const menuSize = menuItem ? resolveSize(menuItem, config.layout?.sizes) : null

  useEffect(() => {
    if (!menu) return undefined
    const handlePointerDown = (event) => {
      if (menuRef.current && menuRef.current.contains(event.target)) return
      setMenu(null)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenu(null)
    }
    const close = () => setMenu(null)
    window.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [menu])

  /** 把被拖拽的卡片插入到目标卡片所在位置 */
  const moveWidget = (fromKey, toKey) => {
    const keys = ordered.map((item) => item.key)
    const from = keys.indexOf(fromKey)
    const to = keys.indexOf(toKey)
    if (from < 0 || to < 0 || from === to) return
    keys.splice(to, 0, keys.splice(from, 1)[0])
    patchConfig({ layout: { order: keys } })
  }

  const handleDragStart = (event, key) => {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', key)
    // 延后一帧再标记拖拽态，避免部分浏览器在 dragstart 期间重绘导致拖拽中断
    dragFrame.current = requestAnimationFrame(() => setDragKey(key))
  }

  const handleDragOver = (event, key) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (overKey !== key) setOverKey(key)
  }

  const handleDragLeave = (event, key) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOverKey((current) => (current === key ? '' : current))
    }
  }

  const handleDragEnd = () => {
    cancelAnimationFrame(dragFrame.current)
    setDragKey('')
    setOverKey('')
  }

  const handleDrop = (event, key) => {
    event.preventDefault()
    moveWidget(dragKey || event.dataTransfer.getData('text/plain'), key)
    handleDragEnd()
  }

  const openContextMenu = (event, item) => {
    event.preventDefault()
    event.stopPropagation()
    const maxX = Math.max(8, window.innerWidth - MENU_WIDTH - 8)
    const maxY = Math.max(8, window.innerHeight - MENU_HEIGHT - 8)
    setMenu({
      key: item.key,
      x: Math.min(Math.max(8, event.clientX), maxX),
      y: Math.min(Math.max(8, event.clientY), maxY),
    })
  }

  const applySize = (widgetKey, sizeKey) => {
    patchConfig({ layout: { sizes: { [widgetKey]: sizeKey } } })
  }

  const removeWidget = (item) => {
    patchConfig({ widgets: { [item.key]: false } })
    message.success(`已删除「${item.name}」，可在设置 → 小组件中恢复`)
  }

  const openIconEditor = (item) => {
    setIconEditor(item)
    setIconDraft(config.layout?.icons?.[item.key] || '')
  }

  const saveIcon = () => {
    if (!iconEditor) return
    const value = iconDraft.trim()
    update((current) => {
      const icons = { ...(current.layout?.icons || {}) }
      if (value) icons[iconEditor.key] = value
      else delete icons[iconEditor.key]
      return { layout: { ...current.layout, icons } }
    })
    message.success(value ? `已更新「${iconEditor.name}」图标` : `已清除「${iconEditor.name}」图标`)
    setIconEditor(null)
  }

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
        const size = resolveSize(item, config.layout?.sizes)
        const icon = config.layout?.icons?.[item.key]
        const dragState = [
          dragKey === item.key ? 'is-dragging' : '',
          overKey === item.key && dragKey !== item.key ? 'is-over' : '',
        ]
          .filter(Boolean)
          .join(' ')
        return (
          <div
            key={item.key}
            className={`widget-slot ${item.className} ${dragState}`.trim()}
            style={{
              width: size.width ? `${size.width}px` : undefined,
              ...(size.width
                ? { height: typeof size.height === 'number' ? `${size.height}px` : size.height }
                : { '--w-height': typeof size.height === 'number' ? `${size.height}px` : size.height }),
              '--w-cols': size.cols ?? undefined,
            }}
            draggable
            onContextMenu={(event) => openContextMenu(event, item)}
            onDragStart={(event) => handleDragStart(event, item.key)}
            onDragOver={(event) => handleDragOver(event, item.key)}
            onDragLeave={(event) => handleDragLeave(event, item.key)}
            onDrop={(event) => handleDrop(event, item.key)}
            onDragEnd={handleDragEnd}
          >
            {icon && <span className="widget-icon-badge">{icon}</span>}
            <Component delay={index * 60} onOpenSettings={onOpenSettings} />
          </div>
        )
      })}

      {menu && menuItem && menuSize &&
        createPortal(
          <div ref={menuRef} className="widget-context-menu" style={{ left: menu.x, top: menu.y }} role="menu">
            <div className="wcm-head">
              <AppstoreOutlined />
              <span>布局</span>
            </div>
            <div className="wcm-layout-grid">
              {WIDGET_SIZES.map((sizeItem) => (
                <button
                  type="button"
                  key={sizeItem.key}
                  className={`wcm-size ${menuSize.key === sizeItem.key ? 'is-active' : ''}`}
                  onClick={() => {
                    applySize(menuItem.key, sizeItem.key)
                    setMenu(null)
                  }}
                >
                  {sizeItem.label}
                </button>
              ))}
            </div>
            <div className="wcm-divider" />
            <button
              type="button"
              className="wcm-item"
              role="menuitem"
              onClick={() => {
                const item = menuItem
                setMenu(null)
                openIconEditor(item)
              }}
            >
              <EditOutlined />
              <span>编辑图标</span>
            </button>
            <button
              type="button"
              className="wcm-item"
              role="menuitem"
              onClick={() => {
                setMenu(null)
                onOpenSettings?.('wallpaper')
              }}
            >
              <HomeOutlined />
              <span>编辑主页</span>
            </button>
            <button
              type="button"
              className="wcm-item is-danger"
              role="menuitem"
              onClick={() => {
                const item = menuItem
                setMenu(null)
                removeWidget(item)
              }}
            >
              <DeleteOutlined />
              <span>删除</span>
            </button>
          </div>,
          document.body,
        )}

      <AntConfigProvider theme={LIGHT_MODAL_THEME}>
        <Modal
          title={iconEditor ? `编辑图标 · ${iconEditor.name}` : '编辑图标'}
          open={Boolean(iconEditor)}
          onCancel={() => setIconEditor(null)}
          footer={null}
          width={380}
          centered
          rootClassName="widget-icon-modal"
        >
          {iconEditor && (
            <div className="wi-editor">
              <div className="wi-preview">
                <span className="wi-preview-badge">{iconDraft || <AppstoreOutlined />}</span>
                <div className="wi-preview-text">
                  <strong>{iconEditor.name}</strong>
                  <small>选择或输入图标，将显示在卡片左上角</small>
                </div>
              </div>
              <div className="wi-presets">
                {WIDGET_ICON_PRESETS.map((icon) => (
                  <Button
                    key={icon}
                    className={`wi-preset ${iconDraft === icon ? 'is-active' : ''}`}
                    onClick={() => setIconDraft(icon)}
                  >
                    {icon}
                  </Button>
                ))}
              </div>
              <Input
                className="wi-input"
                value={iconDraft}
                maxLength={4}
                onChange={(event) => setIconDraft(event.target.value)}
                placeholder="输入 Emoji 或 1-2 个字符"
              />
              <div className="wi-actions">
                <Button className="wi-btn" onClick={() => setIconDraft('')}>
                  清除
                </Button>
                <span className="wi-spacer" />
                <Button className="wi-btn" onClick={() => setIconEditor(null)}>
                  取消
                </Button>
                <Button type="primary" className="wi-btn is-primary" onClick={saveIcon}>
                  保存
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </AntConfigProvider>
    </div>
  )
}
