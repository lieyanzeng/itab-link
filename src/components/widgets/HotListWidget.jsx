import { useMemo, useState } from 'react'
import { Tooltip } from 'antd'
import Widget from '../Widget'
import { HOT_LISTS, HOT_PLATFORMS } from '../../config/defaults'

/** 标签顺序：先按 HOT_PLATFORMS 排，再追加其余平台；新增平台只需补充数据 */
const PLATFORMS = [...HOT_PLATFORMS, ...Object.keys(HOT_LISTS).filter((key) => !HOT_PLATFORMS.includes(key))]
  .filter((key) => HOT_LISTS[key])
  .map((key) => ({ key, label: HOT_LISTS[key].name }))

/**
 * 布局 → 内容计划：
 * 极小卡只留标题；窄卡隐藏平台切换胶囊与热度并收紧排名；
 * 矮卡隐藏热度并限制条目数，平台切换胶囊仅在宽卡保留。
 */
function hotPlan(size) {
  const cols = size?.cols ?? 6
  const rows = size?.rows ?? 3
  const base = { title: true, chips: true, hint: true, items: 6, value: true, rank: true }
  /** 旧配置的「通栏一行」（cols 12 / rows 1）高度仅够四行榜单 */
  if (rows <= 1 && cols >= 5) return { ...base, items: 4 }
  if (cols <= 1 && rows <= 1) {
    return { ...base, title: false, chips: false, hint: true, items: 1, value: false, rank: false }
  }
  if (cols <= 1) {
    return { ...base, title: false, chips: false, hint: true, items: 4, value: false, rank: false }
  }
  if (rows <= 1) {
    return { ...base, title: false, chips: false, hint: false, items: 2, value: true, rank: true }
  }
  if (cols <= 2 && rows <= 2) {
    return { ...base, chips: false, hint: true, items: 4, value: false, rank: true }
  }
  if (cols <= 2) return { ...base, chips: false, hint: true, items: 7, value: false, rank: true }
  if (rows <= 2) return { ...base, chips: true, hint: true, items: 3, value: false, rank: true }
  return base
}

export default function HotListWidget({ delay, size }) {
  const [platform, setPlatform] = useState(PLATFORMS[0].key)
  const current = HOT_LISTS[platform] || HOT_LISTS[PLATFORMS[0].key]
  const plan = useMemo(() => hotPlan(size), [size])

  return (
    <Widget
      className="hot-widget"
      title={plan.title ? '热搜榜' : ''}
      delay={delay}
      size={size}
      extra={
        plan.chips ? (
          <Tooltip title="当前为内置示例数据，接入后端接口后可展示实时榜单">
            <span className="widget-hint">示例数据</span>
          </Tooltip>
        ) : plan.hint ? (
          <span className="widget-hint">{current.name}</span>
        ) : null
      }
    >
      {plan.chips && (
        <div className="chips">
          {PLATFORMS.map((item) => (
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
