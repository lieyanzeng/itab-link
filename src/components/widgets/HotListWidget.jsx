import { useState } from 'react'
import { Tooltip } from 'antd'
import Widget from '../Widget'
import { HOT_LISTS } from '../../config/defaults'

const PLATFORMS = [
  { key: 'weibo', label: '微博' },
  { key: 'zhihu', label: '知乎' },
  { key: 'baidu', label: '百度' },
  { key: 'douyin', label: '抖音' },
]

export default function HotListWidget({ delay }) {
  const [platform, setPlatform] = useState('weibo')
  const current = HOT_LISTS[platform]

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
