import { useMemo, useState } from 'react'
import Widget from '../Widget'
import { HOT_LISTS, HOT_PLATFORMS } from '../../config/defaults'

/** 标签顺序：先按 HOT_PLATFORMS 排，再追加其余平台；新增平台只需补充数据 */
const PLATFORMS = [...HOT_PLATFORMS, ...Object.keys(HOT_LISTS).filter((key) => !HOT_PLATFORMS.includes(key))]
  .filter((key) => HOT_LISTS[key])
  .map((key) => ({ key, label: HOT_LISTS[key].name }))

/**
 * 布局 → 内容计划（参考布局尺寸：1x1 = 150×150 方卡，2x1 = 330×150 宽卡）：
 * 1x1 方卡放前 3 个平台胶囊 + 4 条单行标题（不带热度值给标题让位）；
 * 2x1 宽卡对齐参考「热搜榜」：平台胶囊在首行 + 4 条带热度的单行榜单。
 */
function hotPlan(size) {
  const key = size?.key || ''
  const cols = size?.cols ?? 2
  const rows = size?.rows ?? 1
  const base = { title: false, chips: true, chipLimit: 5, hint: false, items: 4, value: true, rank: true }
  /** 旧配置的「通栏一行」（无预设 key 且 cols >= 5）保持四行榜单 */
  if (key === "full" || (!key && rows <= 1 && cols >= 5)) return { ...base, items: 3 }
  if (key === '1x1' || (cols <= 1 && rows <= 1)) return { ...base, chipLimit: 3, items: 4, value: false }
  if (key === '2x1' || (rows <= 1 && cols <= 2)) return { ...base, chipLimit: 5, items: 4, value: true }
  if (cols <= 1) return { ...base, chips: false, hint: true, items: 8, value: false }
  if (key === '2x2') return { ...base, chipLimit: 3, items: 9, value: true }
  return { ...base, chipLimit: 5, items: 10, value: true }
}

export default function HotListWidget({ delay, size }) {
  const [platform, setPlatform] = useState(PLATFORMS[0].key)
  const current = HOT_LISTS[platform] || HOT_LISTS[PLATFORMS[0].key]
  const plan = useMemo(() => hotPlan(size), [size])

  return (
    <Widget
      className="hot-widget"
      delay={delay}
      size={size}
      extra={!plan.chips && plan.hint ? <span className="widget-hint">{current.name}</span> : null}
    >
      {plan.chips && (
        <div className="chips">
          {PLATFORMS.slice(0, plan.chipLimit ?? PLATFORMS.length).map((item) => (
            <button
              type="button"
              key={item.key}
              className={`chip ${platform === item.key ? 'is-active' : ''}`}
              onClick={() => setPlatform(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <ol className="hot-list">
        {current.items.slice(0, plan.items).map((item, index) => (
          <li key={item.title} className="hot-item">
            <a href={item.url} target="_self" rel="noreferrer">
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
    </Widget>
  )
}
