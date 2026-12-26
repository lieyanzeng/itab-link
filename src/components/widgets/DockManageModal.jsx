import { Checkbox, Modal } from 'antd'
import { X } from 'lucide-react'
import BookmarkIcon from '../BookmarkIcon'

/** Dock 书签管理弹窗：按需加载 */
export default function DockManageModal({ open, bookmarks, pinnedIds, onToggle, onClose }) {
  return (
    <Modal title="书签管理" open={open} onCancel={onClose} closeIcon={<X />} footer={null} width={420}>
      <p className="modal-tip">勾选要固定到 Dock 的站点，取消勾选即可从 Dock 移除。</p>
      <div className="dock-manage-list">
        {bookmarks.map((item) => (
          <label className="dock-manage-row" key={item.id}>
            <Checkbox
              checked={pinnedIds.includes(item.id)}
              onChange={(event) => onToggle(item.id, event.target.checked)}
            />
            <BookmarkIcon item={item} />
            <span>{item.name}</span>
            <small>{item.category}</small>
          </label>
        ))}
      </div>
    </Modal>
  )
}
