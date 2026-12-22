import { useState } from 'react'
import { Tooltip } from 'antd'
import Widget from '../Widget'
import { HOT_LISTS, HOT_PLATFORMS } from '../../config/defaults'

/** 标签顺序：先按 HOT_PLATFORMS 排，再追加其余平台；新增平台只需补充数据 */
const PLATFORMS = [...HOT_PLATFORMS, ...Object.keys(HOT_LISTS).filter((key) => !HOT_PLATFORMS.includes(key))]
  .filter((key) => HOT_LISTS[key])
  .map((key) => ({ key, label: HOT_LISTS[key].name }))

export default function HotListWidget({ delay }) {
  const [platform, setPlatform] = useState(PLATFORMS[0].key)
  const current = HOT_LISTS[platform] || HOT_LISTS[PLATFORMS[0].key]

  return (
    <Widget
      className="hot-widget"
      title="热搜榜"
      delay={delay}
      extra={
        <Tooltip title="当前为内置示例数据，接入后端接口后可展示实时榜单">
          <span className="widget-hint">示例数据</span>
        </Tooltip>
      }
    >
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

      <ol className="hot-list">
        {current.items.map((item, index) => (
          <li key={item.title} className="hot-item">
            <a href={item.url} target="_self" rel="noreferrer">
              <span className={`hot-rank rank-${index + 1}`}>{index + 1}</span>
              <span className="hot-title">{item.title}</span>
              <span className="hot-value" style={{ color: index === 0 ? current.color : undefined }}>
                {item.hot}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </Widget>
  )
}
