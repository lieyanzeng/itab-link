import { useMemo, useState } from 'react'
import { App, Checkbox, Modal, Popover } from 'antd'
import { CloudFilled, PlusOutlined, StarFilled } from '@ant-design/icons'
import Widget from '../Widget'
import BookmarkIcon from '../BookmarkIcon'
import { useConfig } from '../../store/ConfigContext'
import { emit } from '../../utils/events'
import { getActiveGroup } from '../../utils/groups'

/**
 * 布局 → 内容计划（1x1 = 56×56 图标大小迷你卡，2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 迷你卡只显示一个文件夹图标；2x2 方卡仿参考「文件夹」展示 2×2 宫格（文件夹 + 固定站点 + 添加入口）；
 * 4x2 宽卡展示两行紧凑无名称图标；更大尺寸保留完整 Dock。
 */
function dockPlan(size) {
  const key = size?.visual || size?.key || ''
  const base = { names: true, manage: true, folders: 99, cloud: true, pinned: 99, addFirst: false, add: true, mini: false }
  if (key === 'mini') return { names: false, manage: false, folders: 1, cloud: false, pinned: 0, addFirst: false, add: false, mini: true }
  if (key === '1x1') return { names: true, manage: false, folders: 1, cloud: false, pinned: 2, addFirst: false }
  if (key === '2x1') return { names: false, manage: false, folders: 2, cloud: false, pinned: 4, addFirst: false }
  if (key === '1x2') return { ...base, names: false, folders: 2, cloud: false, pinned: 1 }
  if (key === '2x2') return { ...base, manage: false, folders: 2, cloud: false, pinned: 2 }
  if (key === '4x2') return { ...base, folders: 4, pinned: 8 }
  return base
}

export default function DockWidget({ delay, size, onOpenSettings }) {
  const { config, patchConfig } = useConfig()
  const { message } = App.useApp()
  const [manageOpen, setManageOpen] = useState(false)
  const plan = useMemo(() => dockPlan(size), [size])

  const bookmarks = config.bookmarks || []
  const pinnedIds = config.dock?.pinned || []
  const pinned = pinnedIds.map((id) => bookmarks.find((item) => item.id === id)).filter(Boolean)

  /** 书签分类 → Dock 文件夹 */
  const folders = useMemo(() => {
    const map = new Map()
    bookmarks.forEach((item) => {
      const name = item.category || '常用'
      if (!map.has(name)) map.set(name, [])
      map.get(name).push(item)
    })
    return Array.from(map, ([name, items]) => ({ name, items }))
  }, [bookmarks])

  const togglePin = (id, checked) => {
    const next = checked ? [...pinnedIds, id] : pinnedIds.filter((item) => item !== id)
    patchConfig({ dock: { pinned: next } })
  }

  const handleAdd = () => {
    if (getActiveGroup(config)?.widgets?.bookmarks === false) {
      message.info('网页收藏已隐藏，请先在设置中开启')
      onOpenSettings?.('widgets')
      return
    }
    emit('bookmark-create')
  }

  /** 「添加图标」按钮：紧凑布局下提到首位，保证折行后仍可见 */
  const addButton = (
    <button type="button" className="dock-item" onClick={handleAdd}>
      <span className="dock-icon is-add">
        <PlusOutlined />
      </span>
      {plan.names && <span className="dock-name">添加图标</span>}
    </button>
  )

  return (
    <Widget className={`dock-widget${plan.names ? '' : ' is-narrow'}`} delay={delay} size={size}>
      <div className="dock-row">
        {plan.addFirst && plan.add !== false && addButton}

        {plan.manage && (
          <button type="button" className="dock-item" onClick={() => setManageOpen(true)}>
            <span className="dock-icon is-star">
              <StarFilled />
            </span>
            {plan.names && <span className="dock-name">书签管理</span>}
          </button>
        )}

        {folders.slice(0, plan.folders).map((folder) => (
          <Popover
            key={folder.name}
            trigger="click"
            placement="top"
            title={folder.name}
            content={
              <div className="dock-folder-list">
                {folder.items.map((item) => (
                  <a key={item.id} className="dock-folder-link" href={item.url} target="_self" rel="noreferrer">
                    <BookmarkIcon item={item} />
                    <span>{item.name}</span>
                  </a>
                ))}
              </div>
            }
          >
            <button type="button" className="dock-item">
              <span className="dock-icon is-folder">
                {folder.items.slice(0, 4).map((item) => (
                  <span className="dock-mini" key={item.id}>
                    <BookmarkIcon item={item} />
                  </span>
                ))}
              </span>
              {plan.names && <span className="dock-name">{folder.name}</span>}
            </button>
          </Popover>
        ))}

        {plan.cloud && (
          <button type="button" className="dock-item" onClick={() => onOpenSettings?.('data')}>
            <span className="dock-icon is-cloud">
              <CloudFilled />
            </span>
            {plan.names && <span className="dock-name">云端</span>}
          </button>
        )}

        {pinned.slice(0, plan.pinned).map((item) => (
          <a key={item.id} className="dock-item" href={item.url} target="_self" rel="noreferrer">
            <span className="dock-site">
              <BookmarkIcon item={item} />
            </span>
            {plan.names && <span className="dock-name">{item.name}</span>}
          </a>
        ))}

        {!plan.addFirst && plan.add !== false && addButton}
      </div>

      <Modal title="书签管理" open={manageOpen} onCancel={() => setManageOpen(false)} footer={null} width={420}>
        <p className="modal-tip">勾选要固定到 Dock 的站点，取消勾选即可从 Dock 移除。</p>
        <div className="dock-manage-list">
          {bookmarks.map((item) => (
            <label className="dock-manage-row" key={item.id}>
              <Checkbox
                checked={pinnedIds.includes(item.id)}
                onChange={(event) => togglePin(item.id, event.target.checked)}
              />
              <BookmarkIcon item={item} />
              <span>{item.name}</span>
              <small>{item.category}</small>
            </label>
          ))}
        </div>
      </Modal>
    </Widget>
  )
}
