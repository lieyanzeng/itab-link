import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { App, Modal } from 'antd'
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
import { HOT_CATEGORY_ORDER, HOT_DEFAULT_SUBSCRIPTIONS } from '../config/hotCatalog'
import {
  getCatalogSync,
  getHotSnapshot,
  loadCatalog,
  loadHotList,
  normalizeSubscriptions,
  prefetchHotLists,
} from '../services/hotList'
import '@/styles/HotListModal.css'

/** 标签顺序：我的订阅 / 全部 + 接口目录分类（综合、科技、人工智能 … 安全） */
const TABS = [
  { key: 'sub', label: '我的订阅' },
  { key: 'all', label: '全部' },
  ...HOT_CATEGORY_ORDER.map((name) => ({ key: name, label: name })),
]

const EMPTY_LIST = { id: '', items: [], at: 0, live: false, stale: false, fallback: false, loading: false, error: '' }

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

/** 榜单加载中的骨架屏 */
function ListSkeleton() {
  return (
    <div className="hl-loading" aria-label="正在加载热搜">
      {Array.from({ length: 8 }).map((_, index) => (
        <div className="hl-skeleton-row" key={index}>
          <span className="hl-skeleton-rank" />
          <span className="hl-skeleton-line" style={{ width: `${58 + ((index * 13) % 30)}%` }} />
          <span className="hl-skeleton-hot" />
        </div>
      ))}
    </div>
  )
}

/**
 * 热搜榜弹窗（跟随页面深浅主题）：
 * 数据来自今日热榜公开接口（api.codelife.cc），实时拉取 + 本地缓存 + 离线示例兜底。
 * 顶部标题 + 工具栏（刷新 / 管理订阅 / 宫格切换 / 最大化 / 关闭），
 * 标签栏（搜索 + 我的订阅 / 全部 / 各分类），左侧可拖拽排序的平台列表，
 * 右侧带排名徽章、标题与热度值的榜单（支持列表 / 宫格两种视图与收起）。
 */
export default function HotListModal({
  open,
  initialPlatform = HOT_DEFAULT_SUBSCRIPTIONS[0],
  subscriptions = HOT_DEFAULT_SUBSCRIPTIONS,
  onChangeSubscriptions,
  onClose,
}) {
  const { message } = App.useApp()
  const [catalog, setCatalog] = useState(() => getCatalogSync())
  const [tab, setTab] = useState('sub')
  const [platform, setPlatform] = useState(initialPlatform)
  const [listState, setListState] = useState(EMPTY_LIST)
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
  const listSeq = useRef(0)
  const aliveRef = useRef(true)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  const catalogMap = useMemo(() => new Map(catalog.map((item) => [item.id, item])), [catalog])

  /** 每次打开弹窗：拉取最新平台目录，并重置界面状态（默认停在「我的订阅」与卡片当前平台） */
  useEffect(() => {
    if (!open) return undefined
    let alive = true
    loadCatalog().then((items) => {
      if (alive && Array.isArray(items) && items.length) setCatalog(items)
    })
    const list = normalizeSubscriptions(subscriptions, getCatalogSync())
    const start = list.includes(initialPlatform) ? initialPlatform : list[0] || HOT_DEFAULT_SUBSCRIPTIONS[0]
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
    setListState(EMPTY_LIST)
    return () => {
      alive = false
    }
    // 仅在打开瞬间重置，不随 subscriptions / catalog 变化重播
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPlatform])

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  /** 当前标签下的平台 id 列表：我的订阅 = 订阅配置；全部 = 目录全部；分类 = 目录中该分类平台 */
  const subs = useMemo(() => normalizeSubscriptions(subscriptions, catalog), [subscriptions, catalog])

  const keys = useMemo(() => {
    if (tab === 'sub') return subs
    if (tab === 'all') return catalog.map((item) => item.id)
    return catalog.filter((item) => item.category === tab).map((item) => item.id)
  }, [tab, subs, catalog])

  const activeKey = keys.includes(platform) ? platform : keys[0] || ''
  const active = activeKey ? catalogMap.get(activeKey) || null : null

  /** 把快照写入榜单状态（切换平台时先展示缓存 / 示例，避免空白闪烁） */
  const applySnapshot = useCallback((id, snapshot, loading) => {
    setListState({
      id,
      items: snapshot?.items || [],
      at: snapshot?.at || 0,
      live: Boolean(snapshot?.live),
      stale: Boolean(snapshot?.stale),
      fallback: Boolean(snapshot?.fallback),
      loading,
      error: '',
    })
  }, [])

  /** 加载指定平台榜单；返回请求结果（含 error / fallback / stale）供刷新按钮提示 */
  const fetchActive = useCallback(
    (id, { force = false } = {}) => {
      if (!id) return Promise.resolve(null)
      const seq = ++listSeq.current
      applySnapshot(id, getHotSnapshot(id), true)
      return loadHotList(id, { force }).then((result) => {
        if (seq !== listSeq.current || !aliveRef.current) return result
        setListState({
          id,
          items: result.items || [],
          at: result.at || 0,
          live: Boolean(result.live),
          stale: Boolean(result.stale),
          fallback: Boolean(result.fallback),
          loading: false,
          error: result.error || '',
        })
        return result
      })
    },
    [applySnapshot],
  )

  /** 切换平台 / 打开弹窗时加载榜单 */
  useEffect(() => {
    if (!open || !activeKey) return
    fetchActive(activeKey)
  }, [open, activeKey, fetchActive])

  /** 后台预取侧栏榜单，切换平台时优先命中缓存 */
  useEffect(() => {
    if (!open || !keys.length) return
    prefetchHotLists(keys)
  }, [open, keys])

  const items = useMemo(() => {
    const source = listState.items || []
    const query = keyword.trim().toLowerCase()
    if (!query) return source
    return source.filter((item) => item.title.toLowerCase().includes(query))
  }, [listState.items, keyword])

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
  }, [open, updateCue, searchOpen, tab, catalog])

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

  /** 刷新当前榜单：跳过 5 分钟缓存强制请求接口，失败时保留缓存 / 示例并提示 */
  const handleRefresh = async () => {
    if (refreshing || !activeKey) return
    setRefreshing(true)
    const result = await fetchActive(activeKey, { force: true })
    if (!aliveRef.current) return
    setRefreshing(false)
    if (!result) return
    if (result.error) {
      if (result.fallback) message.warning('实时热搜加载失败，当前展示离线示例数据')
      else if (result.stale) message.warning('实时热搜刷新失败，当前展示缓存数据')
      else message.warning('实时热搜加载失败，请检查网络后重试')
    } else {
      message.success('热搜已更新')
    }
  }

  const toggleSubscription = (key) => {
    if (!catalogMap.has(key)) return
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
  const loading = listState.loading && listState.items.length === 0
  const showNotice = !loading && Boolean(listState.error)
  const noticeText = listState.fallback
    ? '实时热搜加载失败，当前展示离线示例数据'
    : listState.stale
      ? '网络不可用，当前展示缓存数据'
      : '实时热搜加载失败，请检查网络后重试'
  const linkProps = (item) => (item.url ? { href: item.url, target: '_blank', rel: 'noreferrer' } : {})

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
      <div
        className={`hl${maximized ? ' is-max' : ''}`}
        /* 弹窗通过 Portal 挂到 body，但 React 合成事件仍会沿组件树冒泡到外层的 .widget-slot / .widget-board；
           在弹窗根节点截断拖拽事件，避免拖动侧栏平台时触发看板卡片拖拽与换位 */
        onDragStart={(event) => event.stopPropagation()}
        onDragEnter={(event) => event.stopPropagation()}
        onDragOver={(event) => event.stopPropagation()}
        onDragLeave={(event) => event.stopPropagation()}
        onDrop={(event) => event.stopPropagation()}
        onDragEnd={(event) => event.stopPropagation()}
      >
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
                    已订阅 {subs.length}/{catalog.length}
                  </span>
                </div>
                <div className="hl-manage-list">
                  {catalog.map((item) => {
                    const checked = subs.includes(item.id)
                    return (
                      <button
                        type="button"
                        key={item.id}
                        role="checkbox"
                        aria-checked={checked}
                        className={`hl-manage-item${checked ? ' is-checked' : ''}`}
                        onClick={() => toggleSubscription(item.id)}
                      >
                        <HotPlatformIcon platform={item} size={22} />
                        <span className="hl-manage-name">{item.name}</span>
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
            {TABS.map((item) => (
              <button
                type="button"
                key={item.key}
                role="tab"
                aria-selected={tab === item.key}
                className={`hl-tab${tab === item.key ? ' is-active' : ''}`}
                onClick={() => switchTab(item.key)}
              >
                {item.label}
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
              <span>「{TABS.find((item) => item.key === tab)?.label || '当前分类'}」还没有订阅任何平台</span>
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
                  const data = catalogMap.get(key)
                  if (!data) return null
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
                      <HotPlatformIcon platform={data} size={26} />
                      <span className="hl-platform-name">{data.name}</span>
                    </div>
                  )
                })}
              </aside>

              <section className="hl-panel" aria-label={`${active?.name || ''}榜单`}>
                <div className="hl-panel-head">
                  <div className="hl-panel-title">
                    <HotPlatformIcon platform={active} size={26} />
                    <span>
                      {active?.name} · {active?.type || '热搜榜'}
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
                    {showNotice && (
                      <div className="hl-notice" role="status">
                        <span>{noticeText}</span>
                        <button type="button" onClick={handleRefresh} disabled={refreshing}>
                          重试
                        </button>
                      </div>
                    )}

                    {loading ? (
                      <ListSkeleton />
                    ) : items.length === 0 ? (
                      <div className="hl-empty-inline">
                        {query ? `没有找到与“${query}”相关的热搜` : '暂无热搜数据，点击刷新重试'}
                      </div>
                    ) : grid ? (
                      <div className="hl-grid">
                        {items.map((item, index) => (
                          <a
                            key={`${item.title}-${index}`}
                            className="hl-card"
                            {...linkProps(item)}
                          >
                            <span className="hl-card-top">
                              <span className={`hl-rank${index < 3 ? ` rank-${index + 1}` : ''}`}>{index + 1}</span>
                              {item.hot && <span className="hl-card-hot">{item.hot}</span>}
                            </span>
                            <span className="hl-card-title">{item.title}</span>
                          </a>
                        ))}
                      </div>
                    ) : (
                      <ol className="hl-list">
                        {items.map((item, index) => (
                          <li key={`${item.title}-${index}`}>
                            <a className="hl-row" {...linkProps(item)}>
                              <span className={`hl-rank${index < 3 ? ` rank-${index + 1}` : ''}`}>{index + 1}</span>
                              <span className="hl-title">{item.title}</span>
                              {item.hot && <span className="hl-hot">{item.hot}</span>}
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
