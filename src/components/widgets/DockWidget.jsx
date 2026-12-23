import { useMemo, useState } from 'react'
import { App, Checkbox, Modal, Popover } from 'antd'
import { CloudFilled, PlusOutlined, StarFilled } from '@ant-design/icons'
import Widget from '../Widget'
import BookmarkIcon from '../BookmarkIcon'
import { useConfig } from '../../store/ConfigContext'
import { emit } from '../../utils/events'
import { getActiveGroup } from '../../utils/groups'

/**
 * 布局 → 内容计划：
 * 极小卡只留「添加图标」；窄卡隐藏名称并压缩图标，用无名称宫格提高容量；
 * 宽高卡保留名称，按可容纳的行列数裁剪文件夹与固定站点。
 */
function dockPlan(size) {
  const cols = size?.cols ?? 6
  const rows = size?.rows ?? 3
  const base = { names: true, manage: true, folders: 99, cloud: true, pinned: 99, addFirst: false }
  /** 旧配置的「通栏一行」（cols 12 / rows 1）实际高度充足，按宽卡展示全部 */
  if (rows <= 1 && cols >= 5) return base
  if (cols <= 1 && rows <= 1) return { ...base, names: false, manage: false, folders: 0, cloud: false, pinned: 0, addFirst: true }
  if (cols <= 1) return { ...base, names: false, folders: 1, cloud: false, pinned: 0, addFirst: true }
  if (rows <= 1) return { ...base, names: false, folders: 0, cloud: false, pinned: 0, addFirst: true }
  if (cols <= 2 && rows <= 2) return { ...base, names: false, folders: 2, pinned: 1 }
  if (cols <= 2) return { ...base, names: false, folders: 3, pinned: 2 }
  if (rows <= 2) return { ...base, names: false, pinned: 3 }
  if (cols <= 4) return { ...base, folders: 2, pinned: 1 }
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
        {plan.addFirst && addButton}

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

        {!plan.addFirst && addButton}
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
