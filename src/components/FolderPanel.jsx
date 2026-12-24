import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckOutlined, CloseOutlined, EditOutlined, FolderOpenOutlined } from '@ant-design/icons'
import BookmarkIcon, { iconSignature } from './BookmarkIcon'
import { FOLDER_NAME_MAX } from '../utils/folders'
import '@/styles/FolderPanel.css'

/**
 * 文件夹展开面板：点击看板上的文件夹后弹出，展示文件夹内图标（点击直接打开），
 * 标题支持点击铅笔按钮或双击重命名，点击遮罩 / 按 Esc / 右上角关闭。
 */
export default function FolderPanel({ folder, iconRadius, onClose, onRename }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(folder.name)
  const inputRef = useRef(null)
  const doneRef = useRef(false)

  useEffect(() => {
    setEditing(false)
    setDraft(folder.name)
  }, [folder.id, folder.name])

  useEffect(() => {
    if (!editing) return
    const input = inputRef.current
    if (input) {
      input.focus()
      input.select()
    }
  }, [editing])

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape' && !editing) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [editing, onClose])

  const startEdit = () => {
    doneRef.current = false
    setDraft(folder.name)
    setEditing(true)
  }

  const finishEdit = (commit) => {
    if (doneRef.current) return
    doneRef.current = true
    setEditing(false)
    if (!commit) return
    const nextName = draft.trim()
    if (!nextName || nextName === folder.name) return
    onRename?.(nextName)
  }

  const children = folder.children || []

  return createPortal(
    <div
      className="folder-panel-mask"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="folder-panel" role="dialog" aria-modal="true" aria-label={folder.name}>
        <div className="folder-panel-head">
          <span className="folder-panel-badge">
            <FolderOpenOutlined />
          </span>
          {editing ? (
            <div className="folder-panel-edit">
              <input
                ref={inputRef}
                className="folder-panel-input"
                value={draft}
                maxLength={FOLDER_NAME_MAX}
                aria-label="文件夹名称"
                onChange={(event) => setDraft(event.target.value)}
                onBlur={() => finishEdit(true)}
                onKeyDown={(event) => {
                  event.stopPropagation()
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    finishEdit(true)
                  } else if (event.key === 'Escape') {
                    event.preventDefault()
                    finishEdit(false)
                  }
                }}
              />
              <button
                type="button"
                className="folder-panel-iconbtn is-confirm"
                aria-label="保存名称"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => finishEdit(true)}
              >
                <CheckOutlined />
              </button>
            </div>
          ) : (
            <div className="folder-panel-title">
              <h3 title="双击重命名" onDoubleClick={startEdit}>
                {folder.name}
              </h3>
              <button type="button" className="folder-panel-iconbtn" aria-label="重命名文件夹" onClick={startEdit}>
                <EditOutlined />
              </button>
              <span className="folder-panel-count">{children.length} 个图标</span>
            </div>
          )}
          <button type="button" className="folder-panel-iconbtn folder-panel-close" aria-label="关闭" onClick={onClose}>
            <CloseOutlined />
          </button>
        </div>

        <div className="folder-panel-grid">
          {children.map((child) => (
            <a
              key={child.id}
              className="folder-panel-item"
              href={child.url}
              target="_self"
              rel="noreferrer"
              title={child.name}
              onClick={onClose}
            >
              <span
                className="folder-panel-icon"
                style={{ '--bm-size': '48px', '--bm-radius': iconRadius || '12px' }}
              >
                <BookmarkIcon key={iconSignature(child.icon, child.url)} item={child} />
              </span>
              <span className="folder-panel-name">{child.name}</span>
            </a>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}
