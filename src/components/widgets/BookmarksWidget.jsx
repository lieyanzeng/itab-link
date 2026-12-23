import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { App, AutoComplete, Form, Popconfirm } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import Widget from '../Widget'
import BookmarkIcon, { iconSignature } from '../BookmarkIcon'
import IconFormDialog from '../IconFormDialog'
import { useConfig } from '../../store/ConfigContext'
import { resolveBookmarkIconSize, resolveBookmarkRadius } from '../../config/defaults'
import { on } from '../../utils/events'

/** 布局 → 内容计划：按卡片可容纳的行列数决定标题、分类、图标列数与条目上限 */
function bookmarkPlan(size) {
  const cols = size?.cols ?? 4
  const rows = size?.rows ?? 3
  const base = { title: true, count: true, add: true, chips: true, columns: 4, items: 8, names: true, iconSize: null, chipLimit: 99 }
  /** 旧配置的「通栏一行」（cols 12 / rows 1）实际高度仅够一行，横向铺开 8 个图标 */
  if (rows <= 1 && cols >= 5) return { ...base, columns: 8, items: 8 }
  if (cols <= 1 && rows <= 1) {
    return { ...base, title: false, count: false, add: false, chips: false, columns: 1, items: 1, names: false, iconSize: 34 }
  }
  if (cols <= 1) {
    return { ...base, title: false, count: false, add: false, chips: false, columns: 1, items: 3, names: false, iconSize: 34 }
  }
  if (rows <= 1) {
    return { ...base, title: false, count: false, add: false, chips: false, columns: 3, items: 3, names: false, iconSize: 36 }
  }
  if (cols <= 2 && rows <= 2) {
    return { ...base, count: false, chips: false, columns: 3, items: 6, names: false, iconSize: 32 }
  }
  if (cols <= 2) {
    return { ...base, count: false, chips: false, columns: 2, items: 6, names: true, iconSize: 36 }
  }
  if (rows <= 2) {
    return { ...base, columns: 4, items: 4, names: true, iconSize: 36, chipLimit: 5 }
  }
  if (cols <= 4) return { ...base, columns: 4, items: 8 }
  return { ...base, columns: 6, items: 12 }
}

export default function BookmarksWidget({ delay, size }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const [category, setCategory] = useState('全部')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [dialogToken, setDialogToken] = useState(0)
  /** 条目右键菜单：{ item, x, y }；null 关闭 */
  const [menu, setMenu] = useState(null)
  const menuRef = useRef(null)

  const plan = useMemo(() => bookmarkPlan(size), [size])
  const bookmarks = config.bookmarks || []
  const bookmarkStyle = config.bookmarkStyle || {}
  const iconVars = {
    '--bm-radius': resolveBookmarkRadius(bookmarkStyle),
    '--bm-size': `${plan.iconSize ?? resolveBookmarkIconSize(bookmarkStyle)}px`,
  }

  const categories = useMemo(
    () => ['全部', ...Array.from(new Set(bookmarks.map((item) => item.category).filter(Boolean)))],
    [bookmarks],
  )
  const active = categories.includes(category) ? category : '全部'
  const list = active === '全部' ? bookmarks : bookmarks.filter((item) => item.category === active)

  const openCreate = () => {
    setEditing(null)
    setDialogToken((token) => token + 1)
    setOpen(true)
  }

  /** 供其他组件（如 Dock 的「添加图标」）唤起新增弹窗 */
  useEffect(() => on('bookmark-create', openCreate), [active])

  const openEdit = (item) => {
    setEditing(item)
    setDialogToken((token) => token + 1)
    setOpen(true)
  }

  /** 打开条目右键菜单，位置钳制在视口内 */
  const openItemMenu = (event, item) => {
    const MENU_WIDTH = 160
    const MENU_HEIGHT = 120
    setMenu({
      item,
      x: Math.min(Math.max(8, event.clientX), window.innerWidth - MENU_WIDTH - 8),
      y: Math.min(Math.max(8, event.clientY), window.innerHeight - MENU_HEIGHT - 8),
    })
  }

  /** 菜单打开期间：点外部 / Esc / 滚动缩放即关闭；确认气泡内的点击不算外部 */
  useEffect(() => {
    if (!menu) return undefined
    const handlePointerDown = (event) => {
      if (menuRef.current?.contains(event.target)) return
      if (event.target.closest?.('.ant-popover')) return
      setMenu(null)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenu(null)
    }
    const close = () => setMenu(null)
    window.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [menu])

  /** 每次打开弹窗都按当前收藏重建表单，避免 setFieldsValue 早于弹窗内容挂载 */
  const formInitialValues = editing
    ? { name: editing.name, url: editing.url, category: editing.category }
    : { name: '', url: '', category: active === '全部' ? '常用' : active }

  /** 共享弹窗统一完成表单校验与图标规范化，这里只处理收藏自身的落库逻辑 */
  const handleSubmit = async (values, nextIcon) => {
    const { name, url } = values
    const categoryName = (values.category || '常用').trim() || '常用'

    if (editing) {
      update((current) => ({
        ...current,
        bookmarks: current.bookmarks.map((item) => {
          if (item.id !== editing.id) return item
          const next = { ...item, name, url, category: categoryName }
          if (nextIcon) next.icon = nextIcon
          else delete next.icon
          return next
        }),
      }))
      message.success(`已更新「${name}」`)
    } else {
      update((current) => ({
        ...current,
        bookmarks: [
          ...current.bookmarks,
          {
            id: `bm-${Date.now().toString(36)}`,
            name,
            url,
            category: categoryName,
            ...(nextIcon ? { icon: nextIcon } : {}),
          },
        ],
      }))
      message.success(`已添加「${name}」`)
    }
    setOpen(false)
  }

  const handleRemove = (id, name) => {
    update((current) => ({ ...current, bookmarks: current.bookmarks.filter((item) => item.id !== id) }))
    message.success(`已移除「${name}」`)
  }

  return (
    <Widget
      className="bookmarks-widget"
      title={plan.title ? '网页收藏' : ''}
      delay={delay}
      size={size}
      extra={
        plan.count || plan.add ? (
          <>
            {plan.count && (
              <span className="widget-count">
                {list.length} / {bookmarks.length}
              </span>
            )}
            {plan.add && (
              <button type="button" className="widget-add" onClick={openCreate} aria-label="添加收藏">
                <PlusOutlined />
              </button>
            )}
          </>
        ) : null
      }
    >
      {plan.chips && (
        <div className="chips">
          {categories.slice(0, plan.chipLimit ?? categories.length).map((item) => (
            <button
              type="button"
              key={item}
              className={`chip ${active === item ? 'is-active' : ''}`}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      )}

      <div
        className="bm-grid"
        style={{ ...iconVars, gridTemplateColumns: `repeat(${plan.columns}, minmax(0, 1fr))` }}
      >
        {list.slice(0, plan.items).map((item) => (
          <a
            className="bm-item"
            key={item.id}
            href={item.url}
            target="_self"
            rel="noreferrer"
            onContextMenu={(event) => {
              event.preventDefault()
              event.stopPropagation()
              openItemMenu(event, item)
            }}
          >
            <BookmarkIcon key={iconSignature(item.icon, item.url)} item={item} />
            {plan.names && <span className="bm-name">{item.name}</span>}
          </a>
        ))}
        {!list.length && <p className="bm-empty">还没有收藏，点右上角 + 添加常用网站</p>}
      </div>

      {menu &&
        createPortal(
          <div ref={menuRef} className="widget-context-menu" style={{ left: menu.x, top: menu.y }} role="menu">
            <div className="wcm-head">
              <EditOutlined />
              <span>网页收藏</span>
            </div>
            <button
              type="button"
              className="wcm-item"
              role="menuitem"
              onClick={() => {
                const item = menu.item
                setMenu(null)
                openEdit(item)
              }}
            >
              <EditOutlined />
              <span>编辑收藏</span>
            </button>
            <Popconfirm
              zIndex={1300}
              title={`移除「${menu.item.name}」？`}
              okText="移除"
              cancelText="取消"
              onConfirm={() => {
                const item = menu.item
                setMenu(null)
                handleRemove(item.id, item.name)
              }}
            >
              <button type="button" className="wcm-item is-danger" role="menuitem">
                <DeleteOutlined />
                <span>删除</span>
              </button>
            </Popconfirm>
          </div>,
          document.body,
        )}

      <IconFormDialog
        open={open}
        title={editing ? '编辑网页收藏' : '添加网页收藏'}
        resetToken={dialogToken}
        initialValues={formInitialValues}
        initialIcon={editing?.icon || null}
        previewStyle={{ ...iconVars }}
        extraFields={
          <Form.Item name="category" label="分类">
            <AutoComplete
              options={categories.filter((item) => item !== '全部').map((item) => ({ value: item }))}
              placeholder="选择已有分类或直接输入新分类"
            />
          </Form.Item>
        }
        onCancel={() => setOpen(false)}
        onSubmit={handleSubmit}
      />
    </Widget>
  )
}
