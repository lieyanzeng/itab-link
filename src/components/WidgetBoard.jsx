import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { App } from 'antd'
import {
  AppstoreOutlined,
  DeleteOutlined,
  EditOutlined,
  FolderOpenOutlined,
  HomeOutlined,
  PlusOutlined,
  UngroupOutlined,
} from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'
import { on } from '../utils/events'
import { resolveGroupSidebar, resolveIconStyle } from '../config/defaults'
import { ROW_GAP, WIDGETS, WIDGET_SIZES } from '../config/widgets'
import { resolveWidgetSize } from '../utils/widgetSize'
import { getActiveGroup, patchGroup } from '../utils/groups'
import {
  DEFAULT_FOLDER_NAME,
  FOLDER_NAME_MAX,
  isFolder,
  mergeBoardIcons,
  renameFolderInIcons,
  ungroupFolderInIcons,
} from '../utils/folders'
import BookmarkIcon, { iconSignature } from './BookmarkIcon'
import { useLazyMounted } from '../utils/lazy'
import { useSpotlight } from '../utils/spotlight'
import BookmarksWidget from './widgets/BookmarksWidget'
import HotListWidget from './widgets/HotListWidget'
import CalendarWidget from './widgets/CalendarWidget'
import MemoWidget from './widgets/MemoWidget'
import WeatherWidget from './widgets/WeatherWidget'
import CountdownWidget from './widgets/CountdownWidget'
import DaysWidget from './widgets/DaysWidget'
import WorldClockWidget from './widgets/WorldClockWidget'
import CryptoToolWidget from './widgets/CryptoToolWidget'
import QuickActionsWidget from './widgets/QuickActionsWidget'
import AlmanacWidget from './widgets/AlmanacWidget'
import DockWidget from './widgets/DockWidget'
import '@/styles/WidgetBoard.css'

const AddIconDialog = lazy(() => import('./AddIconDialog'))
const FolderPanel = lazy(() => import('./FolderPanel'))
const WidgetIconEditor = lazy(() => import('./WidgetIconEditor'))

/** 注册表 key → 组件，新增组件在此挂载即可 */
const NODES = {
  weather: WeatherWidget,
  hot: HotListWidget,
  countdown: CountdownWidget,
  days: DaysWidget,
  almanac: AlmanacWidget,
  dock: DockWidget,
  bookmarks: BookmarksWidget,
  calendar: CalendarWidget,
  memo: MemoWidget,
  quick: QuickActionsWidget,
  world: WorldClockWidget,
  crypto: CryptoToolWidget,
}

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

/** 当前尺寸：优先右键选择的像素预设，否则用注册表默认布局；宽高按当前图标大小与间距换算 */
function resolveSize(item, sizes, iconSize, gap) {
  const raw = sizes?.[item.key] || item.layout
  const base = resolveWidgetSize(raw, { cols: item.size.cols, height: item.size.height })
  return {
    ...base,
    width: base.cols * iconSize + (base.cols - 1) * gap,
    height: base.rows * iconSize + (base.rows - 1) * gap,
  }
}

/** 拖拽换位滑动动效参数 */
const SWAP_SLIDE_DURATION = 280
const SWAP_SLIDE_EASING = 'cubic-bezier(0.2, 0.75, 0.25, 1)'
/** 布局切换形变动效参数：卡片槽位宽高与位移同步过渡，避免尺寸瞬间跳变 */
const LAYOUT_SWITCH_DURATION = 360
const LAYOUT_SWITCH_EASING = 'cubic-bezier(0.22, 0.8, 0.24, 1)'
/** 连续 dragover 防抖：间隔过短且指针几乎未动时不重复换位，避免边界抖动 */
const SWAP_MIN_INTERVAL = 80
const SWAP_MIN_MOVE = 8
/** 看板网格行轨道高度（px）：行跨度以 2px 为一档 */
const ROW_TRACK_HEIGHT = 2
/** 小组件 grid-row 跨度：卡片高度 + 行间距区间，统一按图标行网格对齐 */
function resolveCardRowSpan(height, rowUnit, gap) {
  if (typeof height !== 'number' || Number.isNaN(height)) return rowUnit * 2
  return Math.max(rowUnit, Math.round((height + gap) / ROW_TRACK_HEIGHT))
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

  // 2) 指针在卡片间隙或看板边缘：找距离最近的槽位，横向间隙按左右、纵向间隙按上下决定插前/后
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
  const dx = x - (nearest.left + nearest.width / 2)
  const dy = y - (nearest.top + nearest.height / 2)
  const after = Math.abs(dy) > Math.abs(dx) * 1.2 ? dy > 0 : dx > 0
  return after ? nextVisibleKeyAfter(nearest.key) : nearest.key
}

export default function WidgetBoard({ onOpenSettings }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const iconStyle = resolveIconStyle(config.iconStyle)
  const iconSize = iconStyle.size
  const iconGap = iconStyle.gap
  const rowGap = iconStyle.gapSync ? iconGap : ROW_GAP
  const rowUnit = (iconSize + rowGap) / ROW_TRACK_HEIGHT
  const iconRadius = iconStyle.shape === 'circle' ? '50%' : `${iconStyle.radius}px`
  const boardStyle = {
    '--icon-size': `${iconSize}px`,
    '--icon-gap': `${iconGap}px`,
    '--icon-name-size': `${iconStyle.nameSize}px`,
    '--icon-name-color': iconStyle.nameColor || 'var(--text-1)',
    maxWidth: iconStyle.maxWidthUnit === '%' ? `${iconStyle.maxWidthPercent}%` : `${iconStyle.maxWidthPx}px`,
  }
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
  /** 正在切换布局的组件 key：驱动槽位形变与内容淡入，短暂保留后自动清除 */
  const [layoutSwitchKey, setLayoutSwitchKey] = useState('')
  const [overKey, setOverKey] = useState('')
  /** 拖拽图标悬停在另一个图标 / 文件夹上时的合并目标 key（松手即合并，不再触发换位预览） */
  const [mergeTargetKey, setMergeTargetKey] = useState('')
  /** 拖拽预览顺序：仅通过网格 order 改变视觉位置，拖拽期间 DOM 顺序不变，避免原生拖拽中断与重播入场动画 */
  const [previewOrder, setPreviewOrder] = useState(null)
  /** 文件夹重命名：正在编辑的文件夹槽位 key 与草稿 */
  const [renamingKey, setRenamingKey] = useState('')
  const [renameDraft, setRenameDraft] = useState('')
  /** 打开的文件夹面板 id（null / '' 关闭） */
  const [openFolderId, setOpenFolderId] = useState('')
  /** 刚合并生成的文件夹 key：短暂播放弹出动效 */
  const [popFolderKey, setPopFolderKey] = useState('')
  /** 已完成入场的卡片 key（必须走 React className 声明式渲染，手动改 classList 会被 is-dragging 等类名更新覆盖） */
  const [enteredState, setEnteredState] = useState(() => ({ groupId, keys: new Set() }))
  const enteredKeys = enteredState.groupId === groupId ? enteredState.keys : null
  const [menu, setMenu] = useState(null)
  const [iconEditor, setIconEditor] = useState(null)
  const [iconDraft, setIconDraft] = useState('')
  /** 单个图标：null 关闭弹窗；{ item: null } 新增；{ item } 编辑 */
  const [iconModal, setIconModal] = useState(null)
  const iconEditorMounted = useLazyMounted(Boolean(iconEditor))
  const iconModalMounted = useLazyMounted(Boolean(iconModal))
  /** 弹窗重置令牌：每次打开自增，让共享弹窗清空上一次的内容 */
  const [iconToken, setIconToken] = useState(0)
  const dragFrame = useRef(0)
  const menuRef = useRef(null)
  const boardRef = useRef(null)
  const renameInputRef = useRef(null)
  const renameDoneRef = useRef(false)
  const folderClickTimerRef = useRef(0)
  /** 以下 ref 与拖拽 state 同步：原生 dragover/drop/dragend 高频触发时可同步读取最新值，不受闭包滞后影响 */
  const dragKeyRef = useRef('')
  const previewOrderRef = useRef(null)
  const mergeTargetRef = useRef('')
  const committedDropRef = useRef(false)
  const lastSwapRef = useRef({ at: 0, x: 0, y: 0 })
  const firstRectsRef = useRef(null)
  const slotAnimationsRef = useRef(new Map())
  const layoutSwitchRef = useRef('')
  const layoutSwitchTimerRef = useRef(0)

  /** 栅格单元 = 小组件 + 当前分组的单个图标（key 前缀 bi:），统一参与拖拽排序 */
  const cells = useMemo(() => {
    const widgetCells = WIDGETS.filter((item) => NODES[item.key]).map((item) => ({ kind: 'widget', ...item }))
    const iconCells = boardIcons.map((data) => {
      const folder = isFolder(data)
      return {
        kind: 'icon',
        folder,
        key: `bi:${data.id}`,
        name: data.name || (folder ? DEFAULT_FOLDER_NAME : '图标'),
        data,
        className: 'w-board-icon',
        layout: '1x1',
        size: { cols: 1, height: iconSize + rowGap },
      }
    })
    const known = [...widgetCells, ...iconCells]
    const saved = (groupLayout?.order || []).filter((key) => known.some((item) => item.key === key))
    const rest = known.filter((item) => !saved.includes(item.key))
    return [...saved.map((key) => known.find((item) => item.key === key)), ...rest]
  }, [groupLayout, boardIcons, iconSize, rowGap])

  const visible = cells.filter((item) => item.kind === 'icon' || groupWidgets[item.key] !== false)
  const menuItem = menu ? cells.find((item) => item.key === menu.key) : null
  const menuSize = menuItem && menuItem.kind === 'widget' ? resolveSize(menuItem, groupLayout?.sizes, iconSize, rowGap) : null
  const openFolder = openFolderId ? boardIcons.find((item) => item.id === openFolderId && isFolder(item)) : null

  /** 切换分组时收起残留的右键菜单、文件夹面板、重命名与拖拽态 */
  useEffect(() => {
    setMenu(null)
    cancelAnimationFrame(dragFrame.current)
    window.clearTimeout(folderClickTimerRef.current)
    dragKeyRef.current = ''
    previewOrderRef.current = null
    mergeTargetRef.current = ''
    committedDropRef.current = false
    setDragKey('')
    setOverKey('')
    setMergeTargetKey('')
    setPreviewOrder(null)
    setRenamingKey('')
    setOpenFolderId('')
    setPopFolderKey('')
  }, [groupId])

  useEffect(() => () => {
    cancelAnimationFrame(dragFrame.current)
    window.clearTimeout(folderClickTimerRef.current)
    window.clearTimeout(layoutSwitchTimerRef.current)
    slotAnimationsRef.current.forEach((animation) => animation.cancel())
    slotAnimationsRef.current.clear()
  }, [])

  /** 进入重命名：聚焦并全选名称，方便直接输入新名称 */
  useEffect(() => {
    if (!renamingKey) return
    const input = renameInputRef.current
    if (input) {
      input.focus()
      input.select()
    }
  }, [renamingKey])

  /** 合并生成文件夹后的弹出动效定时清除 */
  useEffect(() => {
    if (!popFolderKey) return undefined
    const timer = window.setTimeout(() => setPopFolderKey(''), 560)
    return () => window.clearTimeout(timer)
  }, [popFolderKey])

  /** 防重叠兜底：按槽位与内部卡片的实际较高者同步 grid-row 跨度（向上对齐到 180px 网格整数倍），内容意外撑高也不压下方元素 */
  useEffect(() => {
    const board = boardRef.current
    if (!board || typeof ResizeObserver !== 'function') return undefined
    const syncSpan = (node) => {
      // 布局切换动画期间槽位宽高由 WAAPI 过渡，跳过自动跨度同步避免把网格行跨度写回中间态
      if (node.classList.contains('is-layout-switching') || slotAnimationsRef.current.has(node.dataset.key)) return
      const card = node.querySelector(':scope > .widget')
      const contentHeight = Math.max(node.offsetHeight, card ? card.offsetHeight : 0)
      const span = resolveCardRowSpan(contentHeight, rowUnit, rowGap)
      const next = `span ${span}`
      if (node.style.gridRow !== next) node.style.gridRow = next
    }
    const targets = board.querySelectorAll('[data-auto-span="true"]')
    targets.forEach((node) => syncSpan(node))
    const observer = new ResizeObserver((entries) => entries.forEach((entry) => syncSpan(entry.target)))
    targets.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [groupId, visible.length, groupLayout?.sizes, rowUnit, rowGap])

  /** 窄屏（≤760px）下显式列轨道数有限，4x2 等宽卡改用整行跨度，避免 span 4/8 撑出隐式列造成横向裁切 */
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

  /** 指针追光：悬停卡片的描边高光跟随指针，只写槽位 CSS 变量（触屏与减少动画环境自动跳过） */
  useSpotlight(boardRef, '.widget-slot')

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
      rects.set(node.dataset.key, { left: rect.left, top: rect.top, width: rect.width, height: rect.height })
    })
    firstRectsRef.current = rects
  }

  /** FLIP 播放：DOM 提交后、浏览器绘制前完成旧动画取消与新动画启动，连续换位衔接顺滑无跳帧 */
  useLayoutEffect(() => {
    const firstRects = firstRectsRef.current
    firstRectsRef.current = null
    const board = boardRef.current
    if (!firstRects || !board) return

    const switchingKey = layoutSwitchRef.current
    layoutSwitchRef.current = ''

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
      const moved = Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5
      const widthChanged = Math.abs(first.width - last.width) >= 0.5
      const heightChanged = Math.abs(first.height - last.height) >= 0.5

      /** 切换布局的槽位：同时过渡宽高与位移，形成从旧尺寸到新尺寸的形变；其余槽位只做位移 FLIP */
      if (key === switchingKey && (widthChanged || heightChanged)) {
        const from = { transform: `translate3d(${dx}px, ${dy}px, 0)` }
        const to = { transform: 'translate3d(0, 0, 0)' }
        if (widthChanged) {
          // 缩小布局时旧宽度会超出新网格区域，需临时放开 max-width 才能完整过渡
          from.maxWidth = 'none'
          to.maxWidth = 'none'
          from.width = `${first.width}px`
          to.width = `${last.width}px`
        }
        if (heightChanged) {
          from.height = `${first.height}px`
          to.height = `${last.height}px`
        }
        const animation = node.animate([from, to], {
          duration: LAYOUT_SWITCH_DURATION,
          easing: LAYOUT_SWITCH_EASING,
        })
        slotAnimationsRef.current.set(key, animation)
        const cleanup = () => {
          if (slotAnimationsRef.current.get(key) === animation) slotAnimationsRef.current.delete(key)
        }
        animation.onfinish = cleanup
        animation.oncancel = cleanup
        return
      }

      if (!moved) return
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
    iconStyle.showName ? '' : 'is-hide-icon-names',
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

  /** 清空所有拖拽过程态（拖拽结束 / 合并完成 / 取消共用） */
  const clearDragState = () => {
    dragKeyRef.current = ''
    previewOrderRef.current = null
    mergeTargetRef.current = ''
    setPreviewOrder(null)
    setDragKey('')
    setOverKey('')
    setMergeTargetKey('')
  }

  /** 把 source 拖到 target 上：两个图标合并为文件夹，图标拖到文件夹则追加进去 */
  const commitMerge = (sourceKey, targetKey) => {
    const group = getActiveGroup(config)
    if (!group) return
    const result = mergeBoardIcons(group.boardIcons || [], targetKey.slice(3), sourceKey.slice(3))
    if (!result) return
    const order = (group.layout?.order || []).filter((key) => key !== sourceKey)
    const sizes = { ...(group.layout?.sizes || {}) }
    delete sizes[sourceKey]
    const targetKeyAfter = `bi:${result.folder.id}`
    update((current) => patchGroup(current, group.id, {
      boardIcons: result.boardIcons,
      layout: { order, sizes },
    }))
    setPopFolderKey(targetKeyAfter)
    message.success(result.added ? `已添加到「${result.folder.name}」` : `已合并为文件夹「${result.folder.name}」`)
  }

  const handleDragStart = (event, key) => {
    /** 只响应当前看板卡片自身发起的拖拽：组件内弹窗（React Portal）冒泡上来的拖拽事件直接忽略，避免误拖看板卡片 */
    if (event.target instanceof Element && !event.currentTarget.contains(event.target)) return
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
    mergeTargetRef.current = ''
    committedDropRef.current = false
    setMergeTargetKey('')
    lastSwapRef.current = { at: 0, x: 0, y: 0 }
    // 拖拽一开始即锁定所有可见卡片的已入场状态，杜绝换位与松手时重播 widgetIn 造成先隐藏再显示
    markEntered(visible.map((item) => item.key))
    cancelAnimationFrame(dragFrame.current)
    dragFrame.current = requestAnimationFrame(() => setDragKey(key))
  }

  const handleBoardDragOver = (event) => {
    const sourceKey = dragKeyRef.current
    if (!sourceKey) return
    /** 只处理指针位于看板内部的拖拽：组件内弹窗（Portal）里的拖拽事件不参与看板换位预览 */
    if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
    // Chrome 偶发派发 (0,0) 的合成 dragover，忽略以免把卡片瞬移到首位
    if (!event.clientX && !event.clientY) return

    const hoveredKey = event.target.closest?.('.widget-slot')?.dataset.key || ''
    const sourceIsIcon = sourceKey.startsWith('bi:')
    const hoveredIsIcon = hoveredKey.startsWith('bi:')
    if (sourceIsIcon) {
      /** 图标拖到另一个图标 / 文件夹正上方：进入合并态，不参与换位预览 */
      if (hoveredIsIcon && hoveredKey !== sourceKey) {
        if (mergeTargetRef.current !== hoveredKey) {
          mergeTargetRef.current = hoveredKey
          setMergeTargetKey(hoveredKey)
          setOverKey('')
          // 若此前已产生换位预览，先滑回原位，避免合并松手时其他卡片停在错位状态
          if (previewOrderRef.current) {
            prepareSlotFlip()
            previewOrderRef.current = null
            setPreviewOrder(null)
          }
        }
        return
      }
      if (mergeTargetRef.current) {
        mergeTargetRef.current = ''
        setMergeTargetKey('')
      }
      /** 图标经过间隙 / 自身槽位时不做实时换位预览：否则目标图标会被提前换走，指针到达时无法命中合并；
       *  间隙松手仍会按落点计算新顺序，悬停到小组件上时照常实时预览换位 */
      if (!hoveredKey || hoveredKey === sourceKey) {
        if (previewOrderRef.current) {
          prepareSlotFlip()
          previewOrderRef.current = null
          setPreviewOrder(null)
        }
        setOverKey('')
        return
      }
    } else if (mergeTargetRef.current) {
      mergeTargetRef.current = ''
      setMergeTargetKey('')
    }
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
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOverKey('')
      if (mergeTargetRef.current) {
        mergeTargetRef.current = ''
        setMergeTargetKey('')
      }
    }
  }

  const handleBoardDrop = (event) => {
    const sourceKey = dragKeyRef.current || event.dataTransfer?.getData('text/plain')
    // 只处理看板内组件 / 图标换位；外部拖入文本或链接（含弹窗侧栏平台）时交给浏览器默认行为，不改动布局
    if (!sourceKey || !cells.some((item) => item.key === sourceKey)) return
    /** 松手位置不在看板内部（如拖到了看板内组件弹出的弹窗上）时不提交换位，交由 dragend 还原 */
    if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return
    event.preventDefault()

    const dropSlotKey = event.target.closest?.('.widget-slot')?.dataset.key || ''
    /** 松手时指针落在另一个图标 / 文件夹上：合并为文件夹（或追加进文件夹） */
    const mergeTarget = mergeTargetRef.current
      || (sourceKey.startsWith('bi:') && dropSlotKey.startsWith('bi:') && dropSlotKey !== sourceKey ? dropSlotKey : '')
    if (mergeTarget && mergeTarget !== sourceKey) {
      committedDropRef.current = true
      commitMerge(sourceKey, mergeTarget)
      clearDragState()
      return
    }
    /** 松手时仍停在自身槽位：不产生任何换位 */
    if (dropSlotKey === sourceKey) {
      committedDropRef.current = true
      clearDragState()
      return
    }

    const board = boardRef.current
    const dropPreview = board ? resolvePreviewOrder(board, sourceKey, event.clientX, event.clientY) : null
    const nextOrder = dropPreview || previewOrderRef.current || cells.map((item) => item.key)
    committedDropRef.current = true

    prepareSlotFlip()
    if (!arraysEqual(nextOrder, cells.map((item) => item.key))) {
      patchActiveGroup({ layout: { order: nextOrder } })
    }
    clearDragState()
  }

  const handleDragEnd = () => {
    cancelAnimationFrame(dragFrame.current)
    // 未触发有效 drop（如按 Esc 取消或拖到看板外）：不写配置，其余卡片平滑滑回原位
    if (!committedDropRef.current && previewOrderRef.current) prepareSlotFlip()
    committedDropRef.current = false
    clearDragState()
  }

  /** 重命名文件夹：应用新名称并返回最终名称（空名回退「文件夹」，超长截断） */
  const applyFolderName = (folderId, rawName) => {
    const group = getActiveGroup(config)
    if (!group) return ''
    const nextName = String(rawName || '').trim().slice(0, FOLDER_NAME_MAX) || DEFAULT_FOLDER_NAME
    const nextIcons = renameFolderInIcons(group.boardIcons || [], folderId, nextName)
    if (nextIcons !== group.boardIcons) patchActiveGroup({ boardIcons: nextIcons })
    return nextName
  }

  /** 开始行内重命名（双击文件夹或右键菜单「重命名」） */
  const startRenameFolder = (cell) => {
    if (!cell?.folder) return
    window.clearTimeout(folderClickTimerRef.current)
    setMenu(null)
    renameDoneRef.current = false
    setRenamingKey(cell.key)
    setRenameDraft(cell.data.name || DEFAULT_FOLDER_NAME)
  }

  /** 结束行内重命名：commit=true 保存，false 取消；防 Enter/Esc 与 blur 重复触发 */
  const finishRenameFolder = (commit) => {
    if (renameDoneRef.current) return
    const key = renamingKey
    if (!key) return
    renameDoneRef.current = true
    setRenamingKey('')
    if (!commit) return
    const cell = cells.find((item) => item.key === key)
    if (!cell?.folder) return
    const nextName = String(renameDraft || '').trim().slice(0, FOLDER_NAME_MAX) || DEFAULT_FOLDER_NAME
    if (nextName === cell.data.name) return
    applyFolderName(cell.data.id, nextName)
    message.success(`已重命名为「${nextName}」`)
  }

  /** 解散文件夹：子图标按原顺序平铺回面板，恢复它们在看板排序中的位置 */
  const ungroupFolder = (cell) => {
    const group = getActiveGroup(config)
    if (!group || !cell?.folder) return
    const nextIcons = ungroupFolderInIcons(group.boardIcons || [], cell.data.id)
    if (!nextIcons) return
    const childKeys = (cell.data.children || []).map((child) => `bi:${child.id}`)
    const rawOrder = group.layout?.order || []
    const nextOrder = rawOrder.length
      ? rawOrder.flatMap((key) => {
          if (key === cell.key) return childKeys
          return childKeys.includes(key) ? [] : [key]
        })
      : []
    patchActiveGroup({ boardIcons: nextIcons, layout: { order: nextOrder } })
    if (openFolderId === cell.data.id) setOpenFolderId('')
    message.success(`已解散文件夹「${cell.name}」`)
  }

  /** 单击文件夹：延迟 220ms 打开面板，期间若触发双击则改为重命名 */
  const handleFolderClick = (event, cell) => {
    if (renamingKey === cell.key) return
    if (event.target.closest?.('.folder-rename-input')) return
    window.clearTimeout(folderClickTimerRef.current)
    folderClickTimerRef.current = window.setTimeout(() => {
      setOpenFolderId(cell.data.id)
    }, 220)
  }

  const handleFolderDoubleClick = (event, cell) => {
    event.preventDefault()
    event.stopPropagation()
    window.clearTimeout(folderClickTimerRef.current)
    startRenameFolder(cell)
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
    const cell = cells.find((item) => item.key === widgetKey)
    if (cell && resolveSize(cell, groupLayout?.sizes, iconSize, rowGap).key === sizeKey) return
    prepareSlotFlip()
    layoutSwitchRef.current = widgetKey
    window.clearTimeout(layoutSwitchTimerRef.current)
    setLayoutSwitchKey(widgetKey)
    layoutSwitchTimerRef.current = window.setTimeout(() => setLayoutSwitchKey(''), LAYOUT_SWITCH_DURATION + 80)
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
    message.success(`已删除「${item.name}」，可在「添加图标 → 小组件」中恢复`)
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

  useEffect(() => on('open-add-icon', () => openIconModal()), [])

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
    if (openFolderId === cell.data.id) setOpenFolderId('')
    message.success(`已移除${cell.folder ? '文件夹' : '图标'}「${cell.name}」`)
  }

  /** 两个弹窗（小组件角标 / 单个图标）在空面板分支也要挂载，抽成公共节点 */
  const modals = (
    <>
      {/* 小组件角标弹窗固定浅色，避免深色页面主题影响 antd 表单控件 */}
      {iconEditorMounted && (
        <Suspense fallback={null}>
          <WidgetIconEditor
            item={iconEditor}
            value={iconDraft}
            onChange={setIconDraft}
            onCancel={() => setIconEditor(null)}
            onSave={saveIcon}
          />
        </Suspense>
      )}

      {/* 添加图标弹窗：小组件 / 网址导航 / 自定义图标三页，主题跟随应用 */}
      {iconModalMounted && (
        <Suspense fallback={null}>
          <AddIconDialog
            open={Boolean(iconModal)}
            editing={iconModal?.item || null}
            resetToken={iconToken}
            onClose={() => setIconModal(null)}
          />
        </Suspense>
      )}

      {/* 文件夹展开面板：点击看板文件夹后打开，可重命名、点击图标直达 */}
      {openFolder && (
        <Suspense fallback={null}>
          <FolderPanel
            folder={openFolder}
            iconRadius={iconRadius}
            iconSize={iconSize}
            onClose={() => setOpenFolderId('')}
            onRename={(name) => {
              const nextName = applyFolderName(openFolder.id, name)
              if (nextName) message.success(`已重命名为「${nextName}」`)
            }}
          />
        </Suspense>
      )}
    </>
  )

  if (!visible.length) {
    return (
      <div key={groupId} className={boardClass} style={boardStyle} onAnimationEnd={handleBoardAnimEnd} onWheel={handleBoardWheel}>
        <p>
          {activeGroup?.name ? `「${activeGroup.name}」` : ''}还没有小组件或图标，可点击「添加图标」从「小组件」页重新开启。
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
      style={boardStyle}
      onAnimationEnd={handleBoardAnimEnd}
      onWheel={handleBoardWheel}
      onDragOver={handleBoardDragOver}
      onDragLeave={handleBoardDragLeave}
      onDrop={handleBoardDrop}
    >
      {visible.map((cell, index) => {
        const Component = cell.kind === 'widget' ? NODES[cell.key] : null
        const badge = cell.kind === 'widget' ? groupLayout?.icons?.[cell.key] : null
        /** 面板图标格宽度对齐图标图形本身，顶部与相邻卡片对齐 */
        const size = cell.kind === 'icon'
          ? { key: '', width: iconSize, height: cell.size.height, cols: cell.size.cols }
          : resolveSize(cell, groupLayout?.sizes, iconSize, rowGap)
        const dragState = [
          enteredKeys?.has(cell.key) ? 'is-entered' : '',
          dragKey === cell.key ? 'is-dragging' : '',
          overKey === cell.key && dragKey !== cell.key ? 'is-over' : '',
          mergeTargetKey === cell.key && dragKey !== cell.key ? 'is-merge-target' : '',
        ]
          .filter(Boolean)
          .join(' ')
        const slotClass = [
          'widget-slot',
          cell.className,
          cell.kind === 'widget' ? 'is-widget-cell' : '',
          cell.kind === 'widget' && (size.cols ?? 1) <= 1 ? 'is-narrow-cell' : '',
          layoutSwitchKey === cell.key ? 'is-layout-switching' : '',
          dragState,
        ]
          .filter(Boolean)
          .join(' ')
        /** 网格跨度：1 图标列轨道 = 56px（与图标等大），卡片按图标单元跨列（1x1 占 1 列、2x1 占 2 列、1x2 占 1 列、2x2 占 2 列、4x2 占 4 列）；
         *  行跨度统一按 86px（56px 图标/1x1/2x1 卡 + 30px 标题间距）对齐：1x1/2x1 与图标同为 span 43（86px）、1x2/2x2/4x2 为 span 86（172px）。 */
        const isWidget = cell.kind === 'widget'
        const cardHeight = size.height
        const cols = Math.max(1, size.cols ?? 1)
        const gridColumn = !isWidget
          ? 'span 1'
          : isNarrowBoard && cols >= 4
            ? '1 / -1'
            : `span ${cols}`
        const gridRow = isWidget ? `span ${resolveCardRowSpan(cardHeight, rowUnit, rowGap)}` : `span ${rowUnit}`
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
              height: isWidget
                ? (typeof cardHeight === 'number' ? `${cardHeight}px` : 'auto')
                : `${rowUnit * ROW_TRACK_HEIGHT}px`,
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
            ) : cell.folder ? (
              <div
                className={`board-icon-card board-folder-card${popFolderKey === cell.key ? ' is-just-merged' : ''}`}
                role="button"
                tabIndex={0}
                draggable={false}
                aria-label={`打开文件夹「${cell.name}」`}
                style={{ '--bm-size': `${iconSize}px`, '--bm-radius': iconRadius, '--bm-opacity': iconStyle.opacity }}
                onClick={(event) => handleFolderClick(event, cell)}
                onDoubleClick={(event) => handleFolderDoubleClick(event, cell)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setOpenFolderId(cell.data.id)
                  }
                }}
              >
                <span className="board-folder-tile">
                  {(cell.data.children || []).slice(0, 4).map((child) => (
                    <span className="board-folder-mini" key={child.id}>
                      <BookmarkIcon key={iconSignature(child.icon, child.url)} item={child} />
                    </span>
                  ))}
                </span>
                {renamingKey === cell.key ? (
                  <input
                    ref={renameInputRef}
                    className="folder-rename-input"
                    value={renameDraft}
                    maxLength={FOLDER_NAME_MAX}
                    aria-label="文件夹名称"
                    onChange={(event) => setRenameDraft(event.target.value)}
                    onBlur={() => finishRenameFolder(true)}
                    onClick={(event) => event.stopPropagation()}
                    onDoubleClick={(event) => event.stopPropagation()}
                    onPointerDown={(event) => event.stopPropagation()}
                    onDragStart={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                    }}
                    onKeyDown={(event) => {
                      event.stopPropagation()
                      if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                        event.preventDefault()
                        finishRenameFolder(true)
                      } else if (event.key === 'Escape') {
                        event.preventDefault()
                        finishRenameFolder(false)
                      }
                    }}
                  />
                ) : (
                  <span className="bm-name board-folder-name">{cell.name}</span>
                )}
              </div>
            ) : (
              <a
                className="board-icon-card"
                href={cell.data.url}
                target="_self"
                rel="noreferrer"
                draggable={false}
                style={{ '--bm-size': `${iconSize}px`, '--bm-radius': iconRadius, '--bm-opacity': iconStyle.opacity }}
              >
                <BookmarkIcon key={iconSignature(cell.data.icon, cell.data.url)} item={cell.data} />
                <span className="bm-name">{cell.data.name}</span>
              </a>
            )}
            {mergeTargetKey === cell.key && dragKey !== cell.key && <span className="merge-hint">合并</span>}
          </div>
        )
      })}

      <button
        type="button"
        className="widget-add-slot"
        style={{ gridRow: `span ${rowUnit}`, width: `${iconSize}px`, height: `${iconSize + rowGap}px` }}
        onClick={() => openIconModal()}
      >
        <PlusOutlined />
        <span>添加图标</span>
      </button>

      {menu && menuItem &&
        createPortal(
          <div ref={menuRef} className="widget-context-menu" style={{ left: menu.x, top: menu.y }} role="menu">
            <div className="wcm-head">
              <AppstoreOutlined />
              <span>{menuItem.folder ? '文件夹' : menuItem.kind === 'icon' ? '图标' : '布局'}</span>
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
            {menuItem.kind === 'icon' && !menuItem.folder && (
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
            {menuItem.kind === 'icon' && menuItem.folder && (
              <>
                <button
                  type="button"
                  className="wcm-item"
                  role="menuitem"
                  onClick={() => {
                    const cell = menuItem
                    setMenu(null)
                    setOpenFolderId(cell.data.id)
                  }}
                >
                  <FolderOpenOutlined />
                  <span>打开文件夹</span>
                </button>
                <button
                  type="button"
                  className="wcm-item"
                  role="menuitem"
                  onClick={() => startRenameFolder(menuItem)}
                >
                  <EditOutlined />
                  <span>重命名</span>
                </button>
                <button
                  type="button"
                  className="wcm-item"
                  role="menuitem"
                  onClick={() => {
                    const cell = menuItem
                    setMenu(null)
                    ungroupFolder(cell)
                  }}
                >
                  <UngroupOutlined />
                  <span>解散文件夹</span>
                </button>
              </>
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
              <span>{menuItem.folder ? '删除文件夹' : '删除'}</span>
            </button>
          </div>,
          document.body,
        )}

      {modals}
    </div>
  )
}
