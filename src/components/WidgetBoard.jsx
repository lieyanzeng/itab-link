import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { App, Button, ConfigProvider as AntConfigProvider, Input, Modal, theme } from 'antd'
import { AppstoreOutlined, DeleteOutlined, EditOutlined, HomeOutlined, PlusOutlined } from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'
import { BOOKMARK_ICON_SIZE, resolveBookmarkRadius, resolveGroupSidebar } from '../config/defaults'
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

/** 拖拽换位滑动动效参数 */
const SWAP_SLIDE_DURATION = 280
const SWAP_SLIDE_EASING = 'cubic-bezier(0.2, 0.75, 0.25, 1)'
/** 连续 dragover 防抖：间隔过短且指针几乎未动时不重复换位，避免边界抖动 */
const SWAP_MIN_INTERVAL = 80
const SWAP_MIN_MOVE = 8
/** 看板网格行轨道高度（px）：行跨度以 10px 为一档，小组件与图标共用同一 180px 行网格，避免图标压卡、半行错位与标题串行 */
const ROW_TRACK_HEIGHT = 10
/** 卡片下方标题区间预算（px）：5px 上边距 + 16px 标题行高 + 9px 下方留白（全部落在 30px 行间距内） */
const ROW_TITLE_SPACE = 30
/** 基础行跨度（span 单位）：180px = 150px 单行卡片 + 30px 标题/间距区；图标行与双行卡均按它的整数倍对齐 */
const ROW_SPAN_UNIT = 18

/** 小组件 grid-row 跨度：恒为 ROW_SPAN_UNIT 的整数倍，330px 双行卡 → span 36（360px = 2×180），零累积误差 */
function resolveCardRowSpan(height) {
  const spanPx = ROW_TRACK_HEIGHT * ROW_SPAN_UNIT
  if (typeof height !== 'number' || Number.isNaN(height)) return ROW_SPAN_UNIT * 2
  return Math.max(ROW_SPAN_UNIT, Math.ceil((height + ROW_TITLE_SPACE) / spanPx) * ROW_SPAN_UNIT)
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

/** 把 sourceKey 移到 beforeKey 之前（beforeKey 为 null 时放到最后一个可见项之后），隐藏组件相对位置不变 */
function insertKeyBefore(currentOrder, sourceKey, beforeKey, visibleKeys) {
  const next = currentOrder.filter((key) => key !== sourceKey)
  if (beforeKey && beforeKey !== sourceKey) {
    const targetIndex = next.indexOf(beforeKey)
    if (targetIndex >= 0) {
      next.splice(targetIndex, 0, sourceKey)
      return next
    }
  }
  let insertAt = next.length
  for (let index = next.length - 1; index >= 0; index -= 1) {
    if (visibleKeys.has(next[index])) {
      insertAt = index + 1
      break
    }
  }
  next.splice(insertAt, 0, sourceKey)
  return next
}

/**
 * 瀑布流网格下按指针坐标计算插入锚点（插到哪个可见项之前；null = 可见区末尾；undefined = 无可参考项保持现状）。
 * 使用 offsetLeft/offsetTop 布局坐标而非 getBoundingClientRect，避免进行中的 FLIP 滑动动画位移干扰命中而反复横跳。
 */
function findInsertBeforeKey(board, order, sourceKey, visibleKeys, x, y) {
  const slotNodes = new Map()
  board.querySelectorAll('.widget-slot').forEach((node) => {
    if (node.dataset.key) slotNodes.set(node.dataset.key, node)
  })

  const items = []
  order.forEach((key) => {
    if (key === sourceKey || !visibleKeys.has(key)) return
    const node = slotNodes.get(key)
    if (!node) return
    const isWidget = node.classList.contains('is-widget-cell')
    items.push({
      key,
      left: node.offsetLeft,
      top: node.offsetTop,
      width: node.offsetWidth,
      // 小组件命中区向下覆盖到下方标题底部，指针停在标题文字上也能稳定命中该卡片
      height: node.offsetHeight + (isWidget ? 22 : 0),
    })
  })
  if (!items.length) return undefined

  /** 返回 order 中 targetKey 之后下一个可见项的 key（插到 target 之后 = 插到该项之前）；无则 null 放末尾 */
  const nextVisibleKeyAfter = (targetKey) => {
    const start = order.indexOf(targetKey)
    for (let index = start + 1; index < order.length; index += 1) {
      const key = order[index]
      if (key !== sourceKey && visibleKeys.has(key)) return key
    }
    return null
  }

  // 1) 指针落在某个槽位（含下方标题区）内：按指针相对中心的归一化偏移判断插到前/后
  const hit = items.find(
    (item) => x >= item.left && x <= item.left + item.width && y >= item.top && y <= item.top + item.height,
  )
  if (hit) {
    const nx = (x - hit.left) / Math.max(1, hit.width) - 0.5
    const ny = (y - hit.top) / Math.max(1, hit.height) - 0.5
    const after = Math.abs(ny) > Math.abs(nx) * 0.8 ? ny > 0 : nx > 0
    return after ? nextVisibleKeyAfter(hit.key) : hit.key
  }

  // 2) 指针在卡片间隙或看板边缘：找距离最近的槽位，按纵向位置决定插到其前或其后
  let nearest = items[0]
  let bestDist = Infinity
  for (const item of items) {
    const dx = x - (item.left + item.width / 2)
    const dy = y - (item.top + item.height / 2)
    const dist = Math.hypot(dx * 1.2, dy)
    if (dist < bestDist) {
      bestDist = dist
      nearest = item
    }
  }
  return y < nearest.top + nearest.height / 2 ? nearest.key : nextVisibleKeyAfter(nearest.key)
}

export default function WidgetBoard({ onOpenSettings }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const iconSize = BOOKMARK_ICON_SIZE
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
  /** 拖拽预览顺序：仅通过网格 order 改变视觉位置，拖拽期间 DOM 顺序不变，避免原生拖拽中断与重播入场动画 */
  const [previewOrder, setPreviewOrder] = useState(null)
  /** 已完成入场的卡片 key（必须走 React className 声明式渲染，手动改 classList 会被 is-dragging 等类名更新覆盖） */
  const [enteredState, setEnteredState] = useState(() => ({ groupId, keys: new Set() }))
  const enteredKeys = enteredState.groupId === groupId ? enteredState.keys : null
  const [menu, setMenu] = useState(null)
  const [iconEditor, setIconEditor] = useState(null)
  const [iconDraft, setIconDraft] = useState('')
  /** 单个图标：null 关闭弹窗；{ item: null } 新增；{ item } 编辑 */
  const [iconModal, setIconModal] = useState(null)
  /** 弹窗重置令牌：每次打开自增，让共享弹窗清空上一次的内容 */
  const [iconToken, setIconToken] = useState(0)
  const dragFrame = useRef(0)
  const menuRef = useRef(null)
  const boardRef = useRef(null)
  /** 以下 ref 与拖拽 state 同步：原生 dragover/drop/dragend 高频触发时可同步读取最新值，不受闭包滞后影响 */
  const dragKeyRef = useRef('')
  const previewOrderRef = useRef(null)
  const committedDropRef = useRef(false)
  const lastSwapRef = useRef({ at: 0, x: 0, y: 0 })
  const firstRectsRef = useRef(null)
  const slotAnimationsRef = useRef(new Map())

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
      size: { cols: 1, height: 86 },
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
    cancelAnimationFrame(dragFrame.current)
    dragKeyRef.current = ''
    previewOrderRef.current = null
    committedDropRef.current = false
    setDragKey('')
    setOverKey('')
    setPreviewOrder(null)
  }, [groupId])

  useEffect(() => () => {
    cancelAnimationFrame(dragFrame.current)
    slotAnimationsRef.current.forEach((animation) => animation.cancel())
    slotAnimationsRef.current.clear()
  }, [])

  /** 防重叠兜底：按槽位与内部卡片的实际较高者同步 grid-row 跨度（向上对齐到 180px 网格整数倍），内容意外撑高也不压下方元素 */
  useEffect(() => {
    const board = boardRef.current
    if (!board || typeof ResizeObserver !== 'function') return undefined
    const syncSpan = (node) => {
      const card = node.querySelector(':scope > .widget')
      const contentHeight = Math.max(node.offsetHeight, card ? card.offsetHeight : 0)
      const span = resolveCardRowSpan(contentHeight)
      const next = `span ${span}`
      if (node.style.gridRow !== next) node.style.gridRow = next
    }
    const targets = board.querySelectorAll('[data-auto-span="true"]')
    targets.forEach((node) => syncSpan(node))
    const observer = new ResizeObserver((entries) => entries.forEach((entry) => syncSpan(entry.target)))
    targets.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [groupId, visible.length, groupLayout?.sizes])

  /** 窄屏（≤760px）下显式列轨道数有限，4x2 等宽卡改用整行跨度，避免 span 8 撑出隐式列造成横向裁切 */
  const [isNarrowBoard, setIsNarrowBoard] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 760px)').matches
      : false
  )
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const media = window.matchMedia('(max-width: 760px)')
    const onChange = (event) => setIsNarrowBoard(event.matches)
    setIsNarrowBoard(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const markEntered = (keys) => {
    if (!keys.length) return
    setEnteredState((current) => {
      const base = current.groupId === groupId ? current.keys : new Set()
      const next = new Set(base)
      keys.forEach((key) => next.add(key))
      return next.size === base.size ? current : { groupId, keys: next }
    })
  }

  /** 兜底：入场动画若因后台节流等原因未触发 animationend，超时后也标记已入场，确保后续换位只滑动不闪隐 */
  useEffect(() => {
    const keys = visible.map((item) => item.key)
    const timer = window.setTimeout(() => markEntered(keys), visible.length * 60 + 700)
    return () => window.clearTimeout(timer)
  }, [groupId, visible.length])

  /** 记录当前屏幕视觉位置（含未播完的位移变换），作为下一轮 FLIP 起点 */
  const prepareSlotFlip = () => {
    const board = boardRef.current
    if (!board) return
    const rects = new Map()
    board.querySelectorAll('.widget-slot').forEach((node) => {
      const rect = node.getBoundingClientRect()
      rects.set(node.dataset.key, { left: rect.left, top: rect.top })
    })
    firstRectsRef.current = rects
  }

  /** FLIP 播放：DOM 提交后、浏览器绘制前完成旧动画取消与新动画启动，连续换位衔接顺滑无跳帧 */
  useLayoutEffect(() => {
    const firstRects = firstRectsRef.current
    firstRectsRef.current = null
    const board = boardRef.current
    if (!firstRects || !board) return

    slotAnimationsRef.current.forEach((animation) => animation.cancel())
    slotAnimationsRef.current.clear()
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    board.querySelectorAll('.widget-slot').forEach((node) => {
      const key = node.dataset.key
      const first = firstRects.get(key)
      if (!first || typeof node.animate !== 'function') return
      const last = node.getBoundingClientRect()
      const dx = first.left - last.left
      const dy = first.top - last.top
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return
      const animation = node.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0)` },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        { duration: SWAP_SLIDE_DURATION, easing: SWAP_SLIDE_EASING },
      )
      slotAnimationsRef.current.set(key, animation)
      const cleanup = () => {
        if (slotAnimationsRef.current.get(key) === animation) slotAnimationsRef.current.delete(key)
      }
      animation.onfinish = cleanup
      animation.oncancel = cleanup
    })
  })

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
    dragKey ? 'is-sorting' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const previewOrderMap = useMemo(() => {
    if (!previewOrder) return null
    return new Map(previewOrder.map((key, index) => [key, index]))
  }, [previewOrder])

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

  /** 按指针当前位置计算预览顺序；顺序无变化时返回 null */
  const resolvePreviewOrder = (board, sourceKey, clientX, clientY) => {
    const currentOrder = previewOrderRef.current || cells.map((item) => item.key)
    const visibleKeys = new Set(visible.map((item) => item.key))
    const boardRect = board.getBoundingClientRect()
    const x = clientX - boardRect.left - board.clientLeft + board.scrollLeft
    const y = clientY - boardRect.top - board.clientTop + board.scrollTop
    const beforeKey = findInsertBeforeKey(board, currentOrder, sourceKey, visibleKeys, x, y)
    if (beforeKey === undefined) return null
    const nextOrder = insertKeyBefore(currentOrder, sourceKey, beforeKey, visibleKeys)
    return arraysEqual(nextOrder, currentOrder) ? null : nextOrder
  }

  const handleDragStart = (event, key) => {
    /** 卡片内的输入框 / 文本域保持原生选字与光标操作，不触发卡片拖拽 */
    if (event.target.closest?.('input, textarea, [contenteditable="true"]')) {
      event.preventDefault()
      return
    }
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', key)
    // ref 同步写入供紧随其后的 dragover/drop 读取；拖拽态类名延后一帧再加，保证原生拖拽残影截取的是完整卡片
    dragKeyRef.current = key
    previewOrderRef.current = null
    committedDropRef.current = false
    lastSwapRef.current = { at: 0, x: 0, y: 0 }
    // 拖拽一开始即锁定所有可见卡片的已入场状态，杜绝换位与松手时重播 widgetIn 造成先隐藏再显示
    markEntered(visible.map((item) => item.key))
    cancelAnimationFrame(dragFrame.current)
    dragFrame.current = requestAnimationFrame(() => setDragKey(key))
  }

  const handleBoardDragOver = (event) => {
    const sourceKey = dragKeyRef.current
    if (!sourceKey) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
    // Chrome 偶发派发 (0,0) 的合成 dragover，忽略以免把卡片瞬移到首位
    if (!event.clientX && !event.clientY) return

    const hoveredKey = event.target.closest?.('.widget-slot')?.dataset.key || ''
    setOverKey((current) => (current === hoveredKey ? current : hoveredKey))
    if (slideDir) return

    const now = performance.now()
    const last = lastSwapRef.current
    if (now - last.at < SWAP_MIN_INTERVAL && Math.hypot(event.clientX - last.x, event.clientY - last.y) < SWAP_MIN_MOVE) return

    const board = boardRef.current
    if (!board) return
    const nextOrder = resolvePreviewOrder(board, sourceKey, event.clientX, event.clientY)
    if (!nextOrder) return

    lastSwapRef.current = { at: now, x: event.clientX, y: event.clientY }
    prepareSlotFlip()
    previewOrderRef.current = nextOrder
    setPreviewOrder(nextOrder)
  }

  const handleBoardDragLeave = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOverKey('')
  }

  const handleBoardDrop = (event) => {
    const sourceKey = dragKeyRef.current || event.dataTransfer?.getData('text/plain')
    // 只处理看板内组件 / 图标换位；外部拖入文本或链接时交给浏览器默认行为，不改动布局
    if (!sourceKey || !cells.some((item) => item.key === sourceKey)) return
    event.preventDefault()

    const board = boardRef.current
    const dropPreview = board ? resolvePreviewOrder(board, sourceKey, event.clientX, event.clientY) : null
    const nextOrder = dropPreview || previewOrderRef.current || cells.map((item) => item.key)
    committedDropRef.current = true

    prepareSlotFlip()
    if (!arraysEqual(nextOrder, cells.map((item) => item.key))) {
      patchActiveGroup({ layout: { order: nextOrder } })
    }
    dragKeyRef.current = ''
    previewOrderRef.current = null
    setPreviewOrder(null)
    setDragKey('')
    setOverKey('')
  }

  const handleDragEnd = () => {
    cancelAnimationFrame(dragFrame.current)
    // 未触发有效 drop（如按 Esc 取消或拖到看板外）：不写配置，其余卡片平滑滑回原位
    if (!committedDropRef.current && previewOrderRef.current) prepareSlotFlip()
    committedDropRef.current = false
    dragKeyRef.current = ''
    previewOrderRef.current = null
    setDragKey('')
    setOverKey('')
    setPreviewOrder(null)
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
    <div
      key={groupId}
      ref={boardRef}
      className={boardClass}
      onAnimationEnd={handleBoardAnimEnd}
      onWheel={handleBoardWheel}
      onDragOver={handleBoardDragOver}
      onDragLeave={handleBoardDragLeave}
      onDrop={handleBoardDrop}
    >
      {visible.map((cell, index) => {
        const Component = cell.kind === 'widget' ? NODES[cell.key] : null
        const badge = cell.kind === 'widget' ? groupLayout?.icons?.[cell.key] : null
        /** 面板图标格宽度对齐图标图形本身（高度 86 容纳 56px 图标 + 下方名称），顶部与相邻卡片对齐 */
        const size = cell.kind === 'icon'
          ? { key: '', width: iconSize, height: cell.size.height, cols: cell.size.cols }
          : resolveSize(cell, groupLayout?.sizes)
        const dragState = [
          enteredKeys?.has(cell.key) ? 'is-entered' : '',
          dragKey === cell.key ? 'is-dragging' : '',
          overKey === cell.key && dragKey !== cell.key ? 'is-over' : '',
        ]
          .filter(Boolean)
          .join(' ')
        const slotClass = [
          'widget-slot',
          cell.className,
          cell.kind === 'widget' ? 'is-widget-cell' : '',
          dragState,
        ]
          .filter(Boolean)
          .join(' ')
        /** 网格跨度：卡片 1 格宽（150px）占 2 条列轨道（2 个图标位 + 30px 列距），4x2 占 8 条（窄屏整行）；
         *  行跨度统一为 180px（span 18）的整数倍：单行卡与图标同为 span 18、双行卡 span 36，
         *  所有元素严格落在同一行网格线上，图标永不压卡片半腰，图标名称与卡片标题也各归其行。 */
        const isWidget = cell.kind === 'widget'
        const cardHeight = size.height
        const gridColumn = !isWidget
          ? 'span 1'
          : isNarrowBoard
            ? (size.cols ?? 1) >= 4
              ? '1 / -1'
              : (size.cols ?? 1) >= 2
                ? 'span 4'
                : 'span 2'
            : `span ${Math.max(2, (size.cols ?? 1) * 2)}`
        const gridRow = isWidget ? `span ${resolveCardRowSpan(cardHeight)}` : `span ${ROW_SPAN_UNIT}`
        return (
          <div
            key={cell.key}
            data-key={cell.key}
            data-auto-span={isWidget ? 'true' : undefined}
            className={slotClass}
            style={{
              order: previewOrderMap ? previewOrderMap.get(cell.key) ?? 0 : undefined,
              gridColumn,
              gridRow,
              height: isWidget ? (typeof cardHeight === 'number' ? `${cardHeight}px` : 'auto') : '86px',
            }}
            draggable
            onContextMenu={(event) => openContextMenu(event, cell)}
            onDragStart={(event) => handleDragStart(event, cell.key)}
            onDragEnd={handleDragEnd}
            onAnimationEnd={(event) => {
              if (event.animationName === 'widgetIn') markEntered([cell.key])
            }}
          >
            {badge && <span className="widget-icon-badge">{badge}</span>}
            {cell.kind === 'widget' ? (
              <>
                <Component delay={index * 60} size={size} onOpenSettings={onOpenSettings} />
                <span className="widget-caption" style={{ animationDelay: `${index * 60}ms` }}>
                  {cell.name}
                </span>
              </>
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
