import { useMemo, useState } from 'react'
import { App, Checkbox, Modal, Popover } from 'antd'
import { CloudFilled, PlusOutlined, StarFilled } from '@ant-design/icons'
import Widget from '../Widget'
import BookmarkIcon from '../BookmarkIcon'
import { useConfig } from '../../store/ConfigContext'
import { emit } from '../../utils/events'

export default function DockWidget({ delay, size, onOpenSettings }) {
  const { config, patchConfig } = useConfig()
  const { message } = App.useApp()
  const [manageOpen, setManageOpen] = useState(false)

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
    if (config.widgets?.bookmarks === false) {
      message.info('网页收藏已隐藏，请先在设置中开启')
      onOpenSettings?.('widgets')
      return
    }
    emit('bookmark-create')
  }

  return (
    <Widget className="dock-widget" delay={delay} size={size}>
      <div className="dock-row">
        <button type="button" className="dock-item" onClick={() => setManageOpen(true)}>
          <span className="dock-icon is-star">
            <StarFilled />
          </span>
          <span className="dock-name">书签管理</span>
        </button>

        {folders.map((folder) => (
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
              <span className="dock-name">{folder.name}</span>
            </button>
          </Popover>
        ))}

        <button type="button" className="dock-item" onClick={() => onOpenSettings?.('data')}>
          <span className="dock-icon is-cloud">
            <CloudFilled />
          </span>
          <span className="dock-name">云端</span>
        </button>

        {pinned.map((item) => (
          <a key={item.id} className="dock-item" href={item.url} target="_self" rel="noreferrer">
            <span className="dock-site">
              <BookmarkIcon item={item} />
            </span>
            <span className="dock-name">{item.name}</span>
          </a>
        ))}

        <button type="button" className="dock-item" onClick={handleAdd}>
          <span className="dock-icon is-add">
            <PlusOutlined />
          </span>
          <span className="dock-name">添加图标</span>
        </button>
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
