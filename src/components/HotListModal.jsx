import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Modal } from 'antd'
import {
  AppstoreOutlined,
  CheckOutlined,
  CloseOutlined,
  CompressOutlined,
  ExpandOutlined,
  MinusOutlined,
  PlusOutlined,
  ReloadOutlined,
  RightOutlined,
  SearchOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import HotPlatformIcon from './HotPlatformIcon'
import { HOT_CATEGORIES, HOT_CATEGORY_PLATFORMS, HOT_LISTS, HOT_PLATFORMS } from '../config/defaults'
import '@/styles/HotListModal.css'

/** 全部平台：先按 HOT_PLATFORMS 排，再追加其余平台（与热搜卡片胶囊顺序一致） */
const ALL_KEYS = [...HOT_PLATFORMS, ...Object.keys(HOT_LISTS).filter((key) => !HOT_PLATFORMS.includes(key))].filter(
  (key) => HOT_LISTS[key],
)

/** 过滤非法 / 重复的订阅 key，保证侧栏只展示有数据的平台 */
function sanitizeSubscriptions(list) {
  const seen = new Set()
  const result = []
  ;(Array.isArray(list) ? list : []).forEach((key) => {
    if (!HOT_LISTS[key] || seen.has(key)) return
    seen.add(key)
    result.push(key)
  })
  return result
}

/** 弹窗标题左侧红色图标（白色对话框 + 榜单线条） */
function HotLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11.4 4.2a7 7 0 1 1-5.5 11.3L3.8 17l1.1-2.6a7 7 0 0 1 6.5-10.2z" />
      <path d="M8.2 9.2h6.2M8.2 12.2h4.4" />
      <path d="M16.9 16.6l2.9 2.9" />
    </svg>
  )
}

/** 侧栏拖动手柄（两列三行圆点） */
function GripDots() {
  return (
    <svg viewBox="0 0 10 14" width="10" height="14" fill="currentColor" aria-hidden="true">
      <circle cx="2.4" cy="2" r="1.3" />
      <circle cx="7.6" cy="2" r="1.3" />
      <circle cx="2.4" cy="7" r="1.3" />
      <circle cx="7.6" cy="7" r="1.3" />
      <circle cx="2.4" cy="12" r="1.3" />
      <circle cx="7.6" cy="12" r="1.3" />
    </svg>
  )
}

/**
 * 热搜榜弹窗（固定浅色界面，不随页面深浅主题变化）：
 * 顶部标题 + 工具栏（刷新 / 管理订阅 / 宫格切换 / 最大化 / 关闭），
 * 标签栏（搜索 + 我的订阅 / 全部 / 各分类），左侧可拖拽排序的平台列表，
 * 右侧带排名徽章、标题与热度值的榜单（支持列表 / 宫格两种视图与收起）。
 */
export default function HotListModal({
  open,
  initialPlatform = HOT_PLATFORMS[0],
  subscriptions = HOT_PLATFORMS,
  onChangeSubscriptions,
  onClose,
}) {
  const [tab, setTab] = useState('sub')
  const [platform, setPlatform] = useState(initialPlatform)
  const [maximized, setMaximized] = useState(false)
  const [grid, setGrid] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [dragKey, setDragKey] = useState('')
  const [overKey, setOverKey] = useState('')
  const [cue, setCue] = useState({ left: false, right: false })

  const searchRef = useRef(null)
  const tabsRef = useRef(null)
  const refreshTimer = useRef(0)

  const subs = useMemo(() => sanitizeSubscriptions(subscriptions), [subscriptions])

  /** 每次打开弹窗重置界面状态：默认停在「我的订阅」，并定位到卡片当前平台 */
  useEffect(() => {
    if (!open) return
    const list = sanitizeSubscriptions(subscriptions)
    const start = list.includes(initialPlatform) ? initialPlatform : list[0] || HOT_PLATFORMS[0]
    setTab('sub')
    setPlatform(start)
    setMaximized(false)
    setGrid(false)
    setCollapsed(false)
    setManageOpen(false)
    setSearchOpen(false)
    setKeyword('')
    setRefreshing(false)
    setDragKey('')
    setOverKey('')
    // 仅在打开瞬间重置，不随 subscriptions 变化重播
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPlatform])

  /** 刷新动画计时器在关闭 / 卸载时清理 */
  useEffect(
    () => () => {
      if (refreshTimer.current) window.clearTimeout(refreshTimer.current)
    },
    [],
  )

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  /** 当前标签下的平台列表：我的订阅 = 订阅配置；全部 = 全部平台；分类 = 分类映射 */
  const keys = useMemo(() => {
    if (tab === 'sub') return subs
    if (tab === 'all') return ALL_KEYS
    return (HOT_CATEGORY_PLATFORMS[tab] || []).filter((key) => HOT_LISTS[key])
  }, [tab, subs])

  const activeKey = keys.includes(platform) ? platform : keys[0] || ''
  const active = activeKey ? HOT_LISTS[activeKey] : null

  const items = useMemo(() => {
    if (!active) return []
    const query = keyword.trim().toLowerCase()
    if (!query) return active.items
    return active.items.filter((item) => item.title.toLowerCase().includes(query))
  }, [active, keyword])

  /** 标签栏左右滚动箭头是否显示 */
  const updateCue = useCallback(() => {
    const el = tabsRef.current
    if (!el) return
    const left = el.scrollLeft > 4
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setCue((prev) => (prev.left === left && prev.right === right ? prev : { left, right }))
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const frame = window.requestAnimationFrame(updateCue)
    window.addEventListener('resize', updateCue)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', updateCue)
    }
  }, [open, updateCue, searchOpen, tab])

  const scrollTabs = (direction) => {
    const el = tabsRef.current
    if (!el) return
    el.scrollBy({ left: direction * 240, behavior: 'smooth' })
  }

  const switchTab = (key) => {
    if (key === tab) return
    setTab(key)
    setPlatform('')
    setKeyword('')
    setSearchOpen(false)
    setCollapsed(false)
    setDragKey('')
    setOverKey('')
  }

  const selectPlatform = (key) => {
    if (!key || key === activeKey) return
    setPlatform(key)
    setCollapsed(false)
  }

  const toggleSearch = () => {
    setSearchOpen((prev) => {
      if (prev) setKeyword('')
      return !prev
    })
  }

  const handleRefresh = () => {
    if (refreshing) return
    setRefreshing(true)
    if (refreshTimer.current) window.clearTimeout(refreshTimer.current)
    refreshTimer.current = window.setTimeout(() => {
      setRefreshing(false)
      refreshTimer.current = 0
    }, 800)
  }

  const toggleSubscription = (key) => {
    if (!HOT_LISTS[key]) return
    const next = subs.includes(key) ? subs.filter((item) => item !== key) : [...subs, key]
    onChangeSubscriptions?.(next)
  }

  /** 侧栏拖拽排序（仅「我的订阅」可拖拽，顺序写回配置） */
  const handleDragStart = (event, key) => {
    if (tab !== 'sub') {
      event.preventDefault()
      return
    }
    setDragKey(key)
    event.dataTransfer.effectAllowed = 'move'
    try {
      event.dataTransfer.setData('text/plain', key)
    } catch (error) {
      /* 个别浏览器在 dragstart 中限制写入，忽略即可 */
    }
  }

  const handleDragOver = (event, key) => {
    if (tab !== 'sub' || !dragKey || key === dragKey) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setOverKey((prev) => (prev === key ? prev : key))
  }

  const handleDrop = (event, key) => {
    event.preventDefault()
    if (tab !== 'sub' || !dragKey || dragKey === key) {
      setDragKey('')
      setOverKey('')
      return
    }
    const next = [...subs]
    const from = next.indexOf(dragKey)
    const to = next.indexOf(key)
    if (from >= 0 && to >= 0) {
      next.splice(from, 1)
      next.splice(to, 0, dragKey)
      onChangeSubscriptions?.(next)
    }
    setDragKey('')
    setOverKey('')
  }

  const endDrag = () => {
    setDragKey('')
    setOverKey('')
  }

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      setSearchOpen(false)
      setKeyword('')
    }
  }

  const query = keyword.trim()

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={maximized ? 'min(1400px, calc(100vw - 40px))' : 1000}
      rootClassName="hot-list-modal"
      styles={{ body: { padding: 0 } }}
    >
      <div className={`hl${maximized ? ' is-max' : ''}`}>
        <header className="hl-head">
          <div className="hl-brand">
            <span className="hl-logo">
              <HotLogo />
            </span>
            <span className="hl-brand-name">热搜榜</span>
          </div>

          <div className="hl-head-actions">
            <div className="hl-toolbar">
              <button
                type="button"
                className="hl-tool-btn"
                onClick={handleRefresh}
                aria-label="刷新热搜"
                title="刷新热搜"
              >
                <ReloadOutlined spin={refreshing} />
              </button>
              <button
                type="button"
                className={`hl-tool-btn hl-manage-btn${manageOpen ? ' is-open' : ''}`}
                onClick={() => setManageOpen((value) => !value)}
                aria-expanded={manageOpen}
                aria-haspopup="dialog"
                title="管理订阅"
              >
                <SettingOutlined />
                <span>管理订阅</span>
              </button>
              <span className="hl-tool-divider" aria-hidden="true" />
              <button
                type="button"
                className={`hl-tool-btn hl-view-btn${grid ? ' is-active' : ''}`}
                onClick={() => setGrid((value) => !value)}
                aria-pressed={grid}
                aria-label={grid ? '切换为列表视图' : '切换为宫格视图'}
                title={grid ? '列表视图' : '宫格视图'}
              >
                <AppstoreOutlined />
              </button>
            </div>
            <button
              type="button"
              className="hl-win-btn"
              onClick={() => setMaximized((value) => !value)}
              aria-label={maximized ? '还原弹窗' : '最大化弹窗'}
              title={maximized ? '还原' : '最大化'}
            >
              {maximized ? <CompressOutlined /> : <ExpandOutlined />}
            </button>
            <button type="button" className="hl-win-btn is-close" onClick={onClose} aria-label="关闭热搜榜" title="关闭">
              <CloseOutlined />
            </button>
          </div>

          {manageOpen && (
            <>
              <div className="hl-manage-mask" onClick={() => setManageOpen(false)} aria-hidden="true" />
              <div className="hl-manage" role="dialog" aria-label="管理订阅">
                <div className="hl-manage-head">
                  <span className="hl-manage-title">管理订阅</span>
                  <span className="hl-manage-sub">
                    已订阅 {subs.length}/{ALL_KEYS.length}
                  </span>
                </div>
                <div className="hl-manage-list">
                  {ALL_KEYS.map((key) => {
                    const checked = subs.includes(key)
                    return (
                      <button
                        type="button"
                        key={key}
                        role="checkbox"
                        aria-checked={checked}
                        className={`hl-manage-item${checked ? ' is-checked' : ''}`}
                        onClick={() => toggleSubscription(key)}
                      >
                        <HotPlatformIcon platform={key} size={22} />
                        <span className="hl-manage-name">{HOT_LISTS[key].name}</span>
                        <span className="hl-check">{checked && <CheckOutlined />}</span>
                      </button>
                    )
                  })}
                </div>
                <p className="hl-manage-tip">勾选的平台会显示在「我的订阅」中，在侧栏拖动可调整顺序。</p>
              </div>
            </>
          )}
        </header>

        <div className="hl-tabs">
          <button
            type="button"
            className={`hl-search-btn${searchOpen ? ' is-active' : ''}`}
            onClick={toggleSearch}
            aria-label={searchOpen ? '关闭搜索' : '搜索热搜'}
            aria-expanded={searchOpen}
            title="搜索热搜"
          >
            <SearchOutlined />
          </button>
          {searchOpen && (
            <input
              ref={searchRef}
              className="hl-search-input"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="搜索当前榜单"
              aria-label="搜索当前榜单"
              spellCheck={false}
            />
          )}
          <div className="hl-tabs-scroll" ref={tabsRef} onScroll={updateCue} role="tablist" aria-label="热搜分类">
            {HOT_CATEGORIES.map((category) => (
              <button
                type="button"
                key={category.key}
                role="tab"
                aria-selected={tab === category.key}
                className={`hl-tab${tab === category.key ? ' is-active' : ''}`}
                onClick={() => switchTab(category.key)}
              >
                {category.label}
              </button>
            ))}
          </div>
          {cue.left && (
            <button type="button" className="hl-tabs-arrow is-left" onClick={() => scrollTabs(-1)} aria-label="向左滚动标签">
              <RightOutlined />
            </button>
          )}
          {cue.right && (
            <button type="button" className="hl-tabs-arrow" onClick={() => scrollTabs(1)} aria-label="向右滚动标签">
              <RightOutlined />
            </button>
          )}
        </div>

        <div className="hl-body">
          {keys.length === 0 ? (
            <div className="hl-empty">
              <span className="hl-empty-icon">
                <AppstoreOutlined />
              </span>
              <span>「{HOT_CATEGORIES.find((item) => item.key === tab)?.label || '当前分类'}」还没有订阅任何平台</span>
              <button
                type="button"
                className="hl-empty-btn"
                onClick={() => {
                  setTab('all')
                  setPlatform('')
                }}
              >
                去看看全部平台
              </button>
            </div>
          ) : (
            <>
              <aside className="hl-side" aria-label="平台列表">
                {keys.map((key) => {
                  const data = HOT_LISTS[key]
                  const classes = [
                    'hl-platform',
                    key === activeKey ? 'is-active' : '',
                    dragKey === key ? 'is-dragging' : '',
                    overKey === key && dragKey !== key ? 'is-over' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')
                  return (
                    <div
                      key={key}
                      role="button"
                      tabIndex={0}
                      className={classes}
                      draggable={tab === 'sub'}
                      onClick={() => selectPlatform(key)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          selectPlatform(key)
                        }
                      }}
                      onDragStart={(event) => handleDragStart(event, key)}
                      onDragOver={(event) => handleDragOver(event, key)}
                      onDrop={(event) => handleDrop(event, key)}
                      onDragEnd={endDrag}
                      aria-current={key === activeKey ? 'true' : undefined}
                      aria-label={data.name}
                    >
                      <span className="hl-grip" aria-hidden="true">
                        <GripDots />
                      </span>
                      <HotPlatformIcon platform={key} size={26} />
                      <span className="hl-platform-name">{data.name}</span>
                    </div>
                  )
                })}
              </aside>

              <section className="hl-panel" aria-label={`${active?.name || ''}榜单`}>
                <div className="hl-panel-head">
                  <div className="hl-panel-title">
                    <HotPlatformIcon platform={activeKey} size={26} />
                    <span>
                      {active?.name} · {active?.board || '热搜榜'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="hl-collapse-btn"
                    onClick={() => setCollapsed((value) => !value)}
                    aria-label={collapsed ? '展开榜单' : '收起榜单'}
                    aria-expanded={!collapsed}
                    title={collapsed ? '展开榜单' : '收起榜单'}
                  >
                    {collapsed ? <PlusOutlined /> : <MinusOutlined />}
                  </button>
                </div>

                {!collapsed && (
                  <div className="hl-panel-body">
                    {items.length === 0 ? (
                      <div className="hl-empty-inline">
                        {query ? `没有找到与“${query}”相关的热搜` : '暂无热搜数据'}
                      </div>
                    ) : grid ? (
                      <div className="hl-grid">
                        {items.map((item, index) => (
                          <a
                            key={`${item.title}-${index}`}
                            className="hl-card"
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <span className="hl-card-top">
                              <span className={`hl-rank${index < 3 ? ` rank-${index + 1}` : ''}`}>{index + 1}</span>
                              <span className="hl-card-hot">{item.hot}</span>
                            </span>
                            <span className="hl-card-title">{item.title}</span>
                          </a>
                        ))}
                      </div>
                    ) : (
                      <ol className="hl-list">
                        {items.map((item, index) => (
                          <li key={`${item.title}-${index}`}>
                            <a className="hl-row" href={item.url} target="_blank" rel="noreferrer">
                              <span className={`hl-rank${index < 3 ? ` rank-${index + 1}` : ''}`}>{index + 1}</span>
                              <span className="hl-title">{item.title}</span>
                              <span className="hl-hot">{item.hot}</span>
                            </a>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        <footer className="hl-foot">热搜数据来自公开平台，实时聚合展示</footer>
      </div>
    </Modal>
  )
}
