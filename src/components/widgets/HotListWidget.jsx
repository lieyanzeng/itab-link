import { useMemo, useState } from 'react'
import Widget from '../Widget'
import HotListModal from '../HotListModal'
import { HOT_LISTS, HOT_PLATFORMS } from '../../config/defaults'
import { useConfig } from '../../store/ConfigContext'
import '@/styles/HotListWidget.css'

/** 标签顺序：先按 HOT_PLATFORMS 排，再追加其余平台；新增平台只需补充数据 */
const PLATFORMS = [...HOT_PLATFORMS, ...Object.keys(HOT_LISTS).filter((key) => !HOT_PLATFORMS.includes(key))]
  .filter((key) => HOT_LISTS[key])
  .map((key) => ({ key, label: HOT_LISTS[key].name }))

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
  const [platform, setPlatform] = useState(PLATFORMS[0].key)
  const [modalOpen, setModalOpen] = useState(false)
  const current = HOT_LISTS[platform] || HOT_LISTS[PLATFORMS[0].key]
  const plan = useMemo(() => hotPlan(size), [size])
  const subscriptions = Array.isArray(config.hotList?.subscriptions) ? config.hotList.subscriptions : HOT_PLATFORMS

  return (
    <>
      <Widget
        className="hot-widget is-clickable"
        delay={delay}
        size={size}
        onClick={() => setModalOpen(true)}
        extra={!plan.chips && plan.hint ? <span className="widget-hint">{current.name}</span> : null}
      >
        {plan.mini ? (
          <div className="hot-mini" aria-hidden="true">
            🔥
          </div>
        ) : (
          <>
            {plan.chips && (
              <div className="chips">
                {PLATFORMS.slice(0, plan.chipLimit ?? PLATFORMS.length).map((item) => (
                  <button
                    type="button"
                    key={item.key}
                    className={`chip ${platform === item.key ? 'is-active' : ''}`}
                    onClick={(event) => {
                      event.stopPropagation()
                      setPlatform(item.key)
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}

            <ol className="hot-list">
              {current.items.slice(0, plan.items).map((item, index) => (
                <li key={item.title} className="hot-item">
                  <a href={item.url} target="_self" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
                    {plan.rank && <span className={`hot-rank rank-${index + 1}`}>{index + 1}</span>}
                    <span className="hot-title">{item.title}</span>
                    {plan.value && (
                      <span className="hot-value" style={{ color: index === 0 ? current.color : undefined }}>
                        {item.hot}
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ol>
          </>
        )}
      </Widget>

      <HotListModal
        open={modalOpen}
        initialPlatform={platform}
        subscriptions={subscriptions}
        onChangeSubscriptions={(next) => patchConfig({ hotList: { subscriptions: next } })}
        onClose={() => setModalOpen(false)}
      />
    </>
  )
}
