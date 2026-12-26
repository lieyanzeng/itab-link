import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Flame } from 'lucide-react'
import Widget from '../Widget'
import { useLazyMounted } from '../../utils/lazy'
import { HOT_BRAND_STYLES, HOT_DEFAULT_SUBSCRIPTIONS } from '../../config/hotCatalog'
import { getCatalogSync, getHotSnapshot, loadCatalog, loadHotList, normalizeSubscriptions } from '../../services/hotList'
import { useConfig } from '../../store/ConfigContext'
import '@/styles/HotListWidget.css'

const HotListModal = lazy(() => import('../HotListModal'))

/**
 * 布局 → 内容计划（1x1 = 56×56 图标大小迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 仅显示火焰图标，2x1 横条放 2 条榜单，1x2 竖条放 5 条榜单，
 * 2x2 方卡放前 3 个平台胶囊 + 4 条单行标题，4x2 宽卡展示平台胶囊 + 4 条带热度单行榜单。
 */
function hotPlan(size) {
  const key = size?.visual || size?.key || ''
  const base = { title: false, chips: true, chipLimit: 5, hint: false, items: 4, value: true, rank: true, mini: false, bar: false, column: false }
  if (key === 'mini') return { ...base, chips: false, items: 0, value: false, rank: false, mini: true }
  if (key === 'bar') return { ...base, chips: false, items: 2, value: false, rank: true, bar: true }
  if (key === 'column') return { ...base, chips: false, items: 5, value: false, rank: false, column: true }
  if (key === '1x1') return { ...base, chipLimit: 3, items: 4, value: false }
  if (key === '2x1') return { ...base, chipLimit: 5, items: 4, value: true }
  return { ...base, chipLimit: 5, items: 8, value: true }
}

export default function HotListWidget({ delay, size }) {
  const { config, patchConfig } = useConfig()
  const [catalog, setCatalog] = useState(() => getCatalogSync())
  const [platform, setPlatform] = useState(HOT_DEFAULT_SUBSCRIPTIONS[0])
  const [modalOpen, setModalOpen] = useState(false)
  const modalMounted = useLazyMounted(modalOpen)
  const [listState, setListState] = useState(() => {
    const snapshot = getHotSnapshot(HOT_DEFAULT_SUBSCRIPTIONS[0])
    return { id: HOT_DEFAULT_SUBSCRIPTIONS[0], items: snapshot?.items || [], loading: true }
  })
  const plan = useMemo(() => hotPlan(size), [size])
  const catalogMap = useMemo(() => new Map(catalog.map((item) => [item.id, item])), [catalog])

  const subscriptions = Array.isArray(config.hotList?.subscriptions)
    ? config.hotList.subscriptions
    : HOT_DEFAULT_SUBSCRIPTIONS
  const subs = useMemo(() => normalizeSubscriptions(subscriptions, catalog), [subscriptions, catalog])
  /** 卡片胶囊展示订阅平台；全部取消订阅时临时回退到默认平台，保证卡片仍有内容 */
  const displayKeys = subs.length ? subs : HOT_DEFAULT_SUBSCRIPTIONS
  const activeKey = displayKeys.includes(platform) ? platform : displayKeys[0]
  const current = catalogMap.get(activeKey)
  const currentStyle = HOT_BRAND_STYLES[activeKey]

  /** 拉取最新平台目录（失败时保持内置离线快照） */
  useEffect(() => {
    let alive = true
    loadCatalog().then((items) => {
      if (alive && Array.isArray(items) && items.length) setCatalog(items)
    })
    return () => {
      alive = false
    }
  }, [])

  /** 拉取当前平台榜单：先展示缓存 / 离线示例，再替换为实时数据 */
  useEffect(() => {
    let alive = true
    const snapshot = getHotSnapshot(activeKey)
    setListState({ id: activeKey, items: snapshot?.items || [], loading: true })
    loadHotList(activeKey).then((result) => {
      if (!alive) return
      setListState({ id: activeKey, items: result.items || [], loading: false })
    })
    return () => {
      alive = false
    }
  }, [activeKey])

  const items = listState.id === activeKey ? listState.items : []
  const chips = displayKeys.slice(0, plan.chipLimit ?? displayKeys.length)

  return (
    <>
      <Widget
        className="hot-widget is-clickable"
        delay={delay}
        size={size}
        onClick={() => setModalOpen(true)}
        extra={!plan.chips && plan.hint ? <span className="widget-hint">{current?.name || ''}</span> : null}
      >
        {plan.mini ? (
          <div className="hot-mini" aria-hidden="true">
            <Flame />
          </div>
        ) : (
          <>
            {plan.chips && (
              <div className="chips">
                {chips.map((key) => {
                  const data = catalogMap.get(key)
                  if (!data) return null
                  return (
                    <button
                      type="button"
                      key={key}
                      className={`chip ${activeKey === key ? 'is-active' : ''}`}
                      onClick={(event) => {
                        event.stopPropagation()
                        setPlatform(key)
                      }}
                    >
                      {data.name}
                    </button>
                  )
                })}
              </div>
            )}

            {items.length > 0 ? (
              <ol className="hot-list" key={activeKey}>
                {items.slice(0, plan.items).map((item, index) => (
                  <li key={`${item.title}-${index}`} className="hot-item">
                    <a
                      href={item.url || undefined}
                      target="_self"
                      rel="noreferrer"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {plan.rank && <span className={`hot-rank rank-${index + 1}`}>{index + 1}</span>}
                      <span className="hot-title">{item.title}</span>
                      {plan.value && item.hot && (
                        <span className="hot-value" style={{ color: index === 0 ? currentStyle?.color : undefined }}>
                          {item.hot}
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="hot-empty">{listState.loading ? '加载中…' : '暂无热搜'}</div>
            )}
          </>
        )}
      </Widget>

      {modalMounted && (
        <Suspense fallback={null}>
          <HotListModal
            open={modalOpen}
            initialPlatform={activeKey}
            subscriptions={subscriptions}
            onChangeSubscriptions={(next) => patchConfig({ hotList: { subscriptions: next } })}
            onClose={() => setModalOpen(false)}
          />
        </Suspense>
      )}
    </>
  )
}
