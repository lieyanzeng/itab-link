import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { App, Button, ConfigProvider as AntConfigProvider, Input, Modal, theme } from 'antd'
import { AppstoreOutlined, DeleteOutlined, EditOutlined, HomeOutlined, PlusOutlined } from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'
import { resolveBookmarkIconSize, resolveBookmarkRadius, resolveGroupSidebar } from '../config/defaults'
import { WIDGETS, WIDGET_SIZES } from '../config/widgets'
import { resolveWidgetSize } from '../utils/widgetSize'
import { getActiveGroup, patchGroup } from '../utils/groups'
import BookmarkIcon, { iconSignature } from './BookmarkIcon'
import AddIconDialog from './AddIconDialog'
import BookmarksWidget from './widgets/BookmarksWidget'
import HotListWidget from './widgets/HotListWidget'
import CalendarWidget from './widgets/CalendarWidget'
import MemoWidget from './widgets/MemoWidget'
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
  memo: MemoWidget,
  quick: QuickActionsWidget,
  world: WorldClockWidget,
}

const WIDGET_ICON_PRESETS = ['⭐', '🌤️', '🔥', '📅', '⏰', '📚', '🧩', '🚀', '🎨', '💼', '🎵', '⚡']
const MENU_WIDTH = 232
const MENU_HEIGHT = 340
/** 滚轮切组：两次切换的最小间隔，避免惯性滚动连续跳过多个分组 */
const WHEEL_SWITCH_COOLDOWN = 600
/** 滚轮停下的判定时长：连续滚动手势（含触控板惯性）期间只切换一次 */
const WHEEL_GESTURE_IDLE = 180

/** 事件目标到看板之间若有还能沿滚动方向继续滚动的子容器，则交给子容器处理 */
function hasInnerScroll(target, boundary, deltaY) {
  let node = target instanceof Element ? target : null
  while (node && node !== boundary) {
    const style = window.getComputedStyle(node)
    const scrollable = (style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1
    if (scrollable) {
      if (deltaY < 0 && node.scrollTop > 0) return true
      if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true
    }
    node = node.parentElement
  }
  return false
}

/** 小组件角标弹窗固定浅色，避免深色页面主题影响 antd 表单控件 */
const LIGHT_MODAL_THEME = {
  algorithm: theme.defaultAlgorithm,
  token: { colorPrimary: '#1677ff', borderRadius: 10 },
}

/** 当前尺寸：优先右键选择的像素预设，否则用注册表默认布局；兼容旧配置的 2 / 4 */
function resolveSize(item, sizes) {
  const raw = sizes?.[item.key] || item.layout
  return resolveWidgetSize(raw, { cols: item.size.cols, height: item.size.height })
}

export default function WidgetBoard({ onOpenSettings }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const iconSize = resolveBookmarkIconSize(config.bookmarkStyle)
  const iconRadius = resolveBookmarkRadius(config.bookmarkStyle)
  /** 当前分组：面板图标、布局与小组件显隐都按分组独立存储 */
  const activeGroup = getActiveGroup(config)
  const groupId = activeGroup?.id || ''
  const groupIndex = (config.groups || []).findIndex((item) => item.id === groupId)
  const boardIcons = activeGroup?.boardIcons || []
  const groupLayout = activeGroup?.layout || {}
  const groupWidgets = activeGroup?.widgets || {}
  /** 分组切换方向：'' 无动画 / 'up' 切到下方分组向上滑入 / 'down' 切到上方分组向下滑入 */
  const [slideDir, setSlideDir] = useState('')
  const prevGroupIndexRef = useRef(groupIndex)
  const initialSlideRef = useRef(true)
  /** 滚轮切组时记录的方向，用于首尾循环切换也保持正确的滑动动画 */
  const wheelSlideRef = useRef(null)
  /** 滚轮切组状态：是否处于一次连续滚动手势中、上次切换时间、手势结束定时器 */
  const wheelStateRef = useRef({ locked: false, lastAt: 0, timer: 0 })
  const [dragKey, setDragKey] = useState('')
  const [overKey, setOverKey] = useState('')
  const [menu, setMenu] = useState(null)
  const [iconEditor, setIconEditor] = useState(null)
  const [iconDraft, setIconDraft] = useState('')
  /** 单个图标：null 关闭弹窗；{ item: null } 新增；{ item } 编辑 */
  const [iconModal, setIconModal] = useState(null)
  /** 弹窗重置令牌：每次打开自增，让共享弹窗清空上一次的内容 */
  const [iconToken, setIconToken] = useState(0)
  const dragFrame = useRef(0)
  const menuRef = useRef(null)

  /** 栅格单元 = 小组件 + 当前分组的单个图标（key 前缀 bi:），统一参与拖拽排序 */
  const cells = useMemo(() => {
    const widgetCells = WIDGETS.filter((item) => NODES[item.key]).map((item) => ({ kind: 'widget', ...item }))
    const iconCells = boardIcons.map((data) => ({
      kind: 'icon',
      key: `bi:${data.id}`,
      name: data.name || '图标',
      data,
      className: 'w-board-icon',
      layout: '1x1',
      size: { cols: 1, height: 90 },
    }))
    const known = [...widgetCells, ...iconCells]
    const saved = (groupLayout?.order || []).filter((key) => known.some((item) => item.key === key))
    const rest = known.filter((item) => !saved.includes(item.key))
    return [...saved.map((key) => known.find((item) => item.key === key)), ...rest]
  }, [groupLayout, boardIcons])

  const visible = cells.filter((item) => item.kind === 'icon' || groupWidgets[item.key] !== false)
  const menuItem = menu ? cells.find((item) => item.key === menu.key) : null
  const menuSize = menuItem && menuItem.kind === 'widget' ? resolveSize(menuItem, groupLayout?.sizes) : null

  /** 切换分组时收起残留的右键菜单与拖拽态 */
  useEffect(() => {
    setMenu(null)
    setDragKey('')
    setOverKey('')
  }, [groupId])

  /** 按分组在列表中的上下位置决定看板滑动方向：切到下方分组 → 上滑，切到上方分组 → 下滑 */
  useLayoutEffect(() => {
    if (initialSlideRef.current) {
      initialSlideRef.current = false
      prevGroupIndexRef.current = groupIndex
      return
    }
    const prevIndex = prevGroupIndexRef.current
    prevGroupIndexRef.current = groupIndex
    if (prevIndex === groupIndex || prevIndex < 0 || groupIndex < 0) return
    const forced = wheelSlideRef.current
    wheelSlideRef.current = null
    const forcedDir = forced && Date.now() - forced.at < 500 ? forced.dir : ''
    setSlideDir(forcedDir || (groupIndex > prevIndex ? 'up' : 'down'))
  }, [groupIndex])

  useEffect(() => () => window.clearTimeout(wheelStateRef.current.timer), [])

  /**
   * 滚轮到达看板顶部仍向上滚 → 上一个分组；到达底部仍向下滚 → 下一个分组。
   * 首尾循环；一次连续手势只切换一次，子容器还能滚动时先滚子容器。
   */
  const handleBoardWheel = (event) => {
    if (event.ctrlKey) return
    if (!resolveGroupSidebar(config.groupSidebar).wheelSwitch) return
    const { deltaX, deltaY } = event
    if (!deltaY || Math.abs(deltaY) <= Math.abs(deltaX)) return
    const board = event.currentTarget
    /** 弹窗 / 抽屉 / 下拉层通过 Portal 挂在 body 下，React 事件仍会冒泡到看板；
     *  仅处理看板内部滚轮，避免弹窗内滚动到边界时误切分组或关闭弹窗 */
    if (!(event.target instanceof Node) || !board.contains(event.target)) return
    const state = wheelStateRef.current

    // 一次滚动手势尚未结束：继续刷新静默计时但不重复切换
    if (state.locked) {
      window.clearTimeout(state.timer)
      state.timer = window.setTimeout(() => {
        state.locked = false
      }, WHEEL_GESTURE_IDLE)
      return
    }

    if (hasInnerScroll(event.target, board, deltaY)) return

    const atTop = board.scrollTop <= 0
    const atBottom = board.scrollTop + board.clientHeight >= board.scrollHeight - 1
    if (deltaY < 0 ? !atTop : !atBottom) return

    const now = Date.now()
    if (now - state.lastAt < WHEEL_SWITCH_COOLDOWN) return

    const groups = config.groups || []
    if (groups.length < 2 || groupIndex < 0) return
    const step = deltaY < 0 ? -1 : 1
    const nextIndex = (groupIndex + step + groups.length) % groups.length
    const nextGroup = groups[nextIndex]
    if (!nextGroup || nextGroup.id === groupId) return

    state.locked = true
    state.lastAt = now
    window.clearTimeout(state.timer)
    state.timer = window.setTimeout(() => {
      state.locked = false
    }, WHEEL_GESTURE_IDLE)
    // 向上滚动 = 切到上一个分组（看板向下滑入）；向下滚动 = 切到下一个分组（看板向上滑入）
    wheelSlideRef.current = { dir: step < 0 ? 'down' : 'up', at: now }
    update({ activeGroupId: nextGroup.id })
  }

  const handleBoardAnimEnd = (event) => {
    if (event.target !== event.currentTarget) return
    setSlideDir('')
  }

  const boardClass = [
    'widget-board',
    visible.length ? '' : 'is-empty',
    slideDir ? `is-switch-${slideDir}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  /** 修改当前分组（拖拽排序 / 尺寸 / 图标编辑 / 删除等），写回 config.groups */
  const patchActiveGroup = (patch) =>
    update((current) => {
      const target = getActiveGroup(current)
      if (!target) return current
      return patchGroup(current, target.id, patch)
    })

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

  /** 把被拖拽的卡片（小组件或单个图标）插入到目标卡片所在位置 */
  const moveWidget = (fromKey, toKey) => {
    const keys = cells.map((item) => item.key)
    const from = keys.indexOf(fromKey)
    const to = keys.indexOf(toKey)
    if (from < 0 || to < 0 || from === to) return
    keys.splice(to, 0, keys.splice(from, 1)[0])
    patchActiveGroup({ layout: { order: keys } })
  }

  const handleDragStart = (event, key) => {
    /** 卡片内的输入框 / 文本域保持原生选字与光标操作，不触发卡片拖拽 */
    if (event.target.closest?.('input, textarea, [contenteditable="true"]')) {
      event.preventDefault()
      return
    }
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
    /** 输入控件、弹窗与气泡/下拉层内保留原生右键行为，不弹出小组件布局菜单 */
    if (event.target.closest?.('input, textarea, [contenteditable="true"], .ant-modal-root, .ant-modal, .ant-popover, .ant-dropdown')) return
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
    update((current) => {
      const target = getActiveGroup(current)
      if (!target) return current
      return patchGroup(current, target.id, {
        layout: { sizes: { ...(target.layout?.sizes || {}), [widgetKey]: sizeKey } },
      })
    })
  }

  const removeWidget = (item) => {
    patchActiveGroup({ widgets: { [item.key]: false } })
    message.success(`已删除「${item.name}」，可在设置 → 小组件中恢复`)
  }

  const openIconEditor = (item) => {
    setIconEditor(item)
    setIconDraft(groupLayout?.icons?.[item.key] || '')
  }

  const saveIcon = () => {
    if (!iconEditor) return
    const value = iconDraft.trim()
    const icons = { ...(groupLayout?.icons || {}) }
    if (value) icons[iconEditor.key] = value
    else delete icons[iconEditor.key]
    patchActiveGroup({ layout: { icons } })
    message.success(value ? `已更新「${iconEditor.name}」图标` : `已清除「${iconEditor.name}」图标`)
    setIconEditor(null)
  }

  /** 打开「添加图标」弹窗（新增默认落在网址导航，编辑直接进自定义图标页并回填） */
  const openIconModal = (cell = null) => {
    setIconModal({ item: cell ? cell.data : null })
    setIconToken((token) => token + 1)
  }

  /** 删除单个图标：同时清掉当前分组排序、尺寸与图标里遗留的 bi: 键 */
  const removeBoardIcon = (cell) => {
    update((current) => {
      const target = getActiveGroup(current)
      if (!target) return current
      const order = (target.layout?.order || []).filter((key) => key !== cell.key)
      const sizes = { ...(target.layout?.sizes || {}) }
      delete sizes[cell.key]
      const icons = { ...(target.layout?.icons || {}) }
      delete icons[cell.key]
      return patchGroup(current, target.id, {
        boardIcons: (target.boardIcons || []).filter((item) => item.id !== cell.data.id),
        layout: { order, sizes, icons },
      })
    })
    message.success(`已移除「${cell.name}」图标`)
  }

  /** 两个弹窗（小组件角标 / 单个图标）在空面板分支也要挂载，抽成公共节点 */
  const modals = (
    <>
      {/* 小组件角标弹窗固定浅色，避免深色页面主题影响 antd 表单控件 */}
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

      {/* 添加图标弹窗：小组件 / 网址导航 / 自定义图标三页，主题跟随应用 */}
      <AddIconDialog
        open={Boolean(iconModal)}
        editing={iconModal?.item || null}
        resetToken={iconToken}
        onClose={() => setIconModal(null)}
      />
    </>
  )

  if (!visible.length) {
    return (
      <div key={groupId} className={boardClass} onAnimationEnd={handleBoardAnimEnd} onWheel={handleBoardWheel}>
        <p>
          {activeGroup?.name ? `「${activeGroup.name}」` : ''}还没有小组件或图标，可先添加一个图标，或到「设置 → 小组件」重新开启。
        </p>
        <button type="button" className="widget-add-slot" onClick={() => openIconModal()}>
          <PlusOutlined />
          <span>添加图标</span>
        </button>
        {modals}
      </div>
    )
  }

  return (
    <div key={groupId} className={boardClass} onAnimationEnd={handleBoardAnimEnd} onWheel={handleBoardWheel}>
      {visible.map((cell, index) => {
        const Component = cell.kind === 'widget' ? NODES[cell.key] : null
        const badge = cell.kind === 'widget' ? groupLayout?.icons?.[cell.key] : null
        /** 面板图标格固定 70×90，不走 1x1 预设（80px 装不下 48px 图标 + 名称） */
        const size = cell.kind === 'icon'
          ? { key: '', width: null, height: cell.size.height, cols: cell.size.cols }
          : resolveSize(cell, groupLayout?.sizes)
        const dragState = [
          dragKey === cell.key ? 'is-dragging' : '',
          overKey === cell.key && dragKey !== cell.key ? 'is-over' : '',
        ]
          .filter(Boolean)
          .join(' ')
        return (
          <div
            key={cell.key}
            className={`widget-slot ${cell.className} ${dragState}`.trim()}
            style={{
              width: size.width ? `${size.width}px` : undefined,
              ...(size.width
                ? { height: typeof size.height === 'number' ? `${size.height}px` : size.height }
                : { '--w-height': typeof size.height === 'number' ? `${size.height}px` : size.height }),
              '--w-cols': size.cols ?? undefined,
            }}
            draggable
            onContextMenu={(event) => openContextMenu(event, cell)}
            onDragStart={(event) => handleDragStart(event, cell.key)}
            onDragOver={(event) => handleDragOver(event, cell.key)}
            onDragLeave={(event) => handleDragLeave(event, cell.key)}
            onDrop={(event) => handleDrop(event, cell.key)}
            onDragEnd={handleDragEnd}
          >
            {badge && <span className="widget-icon-badge">{badge}</span>}
            {cell.kind === 'widget' ? (
              <Component delay={index * 60} size={size} onOpenSettings={onOpenSettings} />
            ) : (
              <a
                className="board-icon-card"
                href={cell.data.url}
                target="_self"
                rel="noreferrer"
                draggable={false}
                style={{ '--bm-size': `${iconSize}px`, '--bm-radius': iconRadius }}
              >
                <BookmarkIcon key={iconSignature(cell.data.icon, cell.data.url)} item={cell.data} />
                <span className="bm-name">{cell.data.name}</span>
              </a>
            )}
          </div>
        )
      })}

      <button type="button" className="widget-add-slot" onClick={() => openIconModal()}>
        <PlusOutlined />
        <span>添加图标</span>
      </button>

      {menu && menuItem &&
        createPortal(
          <div ref={menuRef} className="widget-context-menu" style={{ left: menu.x, top: menu.y }} role="menu">
            <div className="wcm-head">
              <AppstoreOutlined />
              <span>{menuItem.kind === 'icon' ? '图标' : '布局'}</span>
            </div>
            {menuItem.kind === 'widget' && menuSize && (
              <>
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
              </>
            )}
            {menuItem.kind === 'icon' && (
              <button
                type="button"
                className="wcm-item"
                role="menuitem"
                onClick={() => {
                  const cell = menuItem
                  setMenu(null)
                  openIconModal(cell)
                }}
              >
                <EditOutlined />
                <span>编辑图标</span>
              </button>
            )}
            <button
              type="button"
              className="wcm-item is-danger"
              role="menuitem"
              onClick={() => {
                const cell = menuItem
                setMenu(null)
                if (cell.kind === 'icon') removeBoardIcon(cell)
                else removeWidget(cell)
              }}
            >
              <DeleteOutlined />
              <span>删除</span>
            </button>
          </div>,
          document.body,
        )}

      {modals}
    </div>
  )
}
