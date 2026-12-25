import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import BookmarkIcon, { iconSignature } from './BookmarkIcon'
import { FOLDER_NAME_MAX } from '../utils/folders'
import '@/styles/FolderPanel.css'

/**
 * 文件夹展开面板（参考 iTab 文件夹面板）：
 * 标题在面板外上方居中，重命名时标题原地变为输入框；下方为宽幅浅色毛玻璃面板，
 * 内部图标按网格排列，点击直接打开。点击遮罩 / 按 Esc 关闭。
 */
export default function FolderPanel({ folder, iconRadius, iconSize = 56, onClose, onRename }) {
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
      <div className="folder-panel-stage" role="dialog" aria-modal="true" aria-label={folder.name}>
        <div className="folder-panel-head">
          {editing ? (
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
          ) : (
            <div className="folder-panel-title">
              <h3 title="点击重命名" onClick={startEdit}>
                {folder.name}
              </h3>
            </div>
          )}
        </div>

        <div className="folder-panel">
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
                  style={{ '--bm-size': `${iconSize}px`, '--bm-radius': iconRadius || '10px' }}
                >
                  <BookmarkIcon key={iconSignature(child.icon, child.url)} item={child} />
                </span>
                <span className="folder-panel-name">{child.name}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
