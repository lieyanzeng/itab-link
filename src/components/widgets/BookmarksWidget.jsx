import { useEffect, useMemo, useState } from 'react'
import { App, AutoComplete, Form, Popconfirm } from 'antd'
import { CloseOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import Widget from '../Widget'
import BookmarkIcon, { iconSignature } from '../BookmarkIcon'
import IconFormDialog from '../IconFormDialog'
import { useConfig } from '../../store/ConfigContext'
import { resolveBookmarkIconSize } from '../../config/defaults'
import { on } from '../../utils/events'

/** 图标形状 → CSS 变量，由 .bm-icon 消费；尺寸走 resolveBookmarkIconSize（30~50px） */
const SHAPE_RADIUS = { soft: '10px', circle: '50%', square: '6px' }

/** 布局 → 内容计划：窄卡减少图标列数并隐藏分类胶囊 */
function bookmarkPlan(size) {
  const cols = size?.cols ?? 4
  const rows = size?.rows ?? 3
  const base = { columns: 4, chips: true, title: true, count: true }
  if (cols <= 1 && rows <= 1) return { ...base, columns: 1, chips: false, title: false, count: false }
  if (cols <= 1) return { ...base, columns: 2, chips: false, title: false, count: false }
  if (rows <= 1) return { ...base, columns: 3, chips: false }
  if (cols <= 2) return { ...base, columns: 3 }
  return base
}

export default function BookmarksWidget({ delay, size }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const [category, setCategory] = useState('全部')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [dialogToken, setDialogToken] = useState(0)

  const plan = useMemo(() => bookmarkPlan(size), [size])
  const bookmarks = config.bookmarks || []
  const bookmarkStyle = config.bookmarkStyle || {}
  const iconVars = {
    '--bm-radius': SHAPE_RADIUS[bookmarkStyle.shape] || SHAPE_RADIUS.soft,
    '--bm-size': `${resolveBookmarkIconSize(bookmarkStyle)}px`,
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
        <>
          {plan.count && (
            <span className="widget-count">
              {list.length} / {bookmarks.length}
            </span>
          )}
          <button type="button" className="widget-add" onClick={openCreate} aria-label="添加收藏">
            <PlusOutlined />
          </button>
        </>
      }
    >
      {plan.chips && (
        <div className="chips">
          {categories.map((item) => (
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
        {list.map((item) => (
          <a className="bm-item" key={item.id} href={item.url} target="_self" rel="noreferrer">
            <BookmarkIcon key={iconSignature(item.icon, item.url)} item={item} />
            <span className="bm-name">{item.name}</span>
            <button
              type="button"
              className="bm-act is-edit"
              aria-label={`编辑「${item.name}」`}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                openEdit(item)
              }}
            >
              <EditOutlined />
            </button>
            <Popconfirm
              title={`移除「${item.name}」？`}
              okText="移除"
              cancelText="取消"
              onConfirm={() => handleRemove(item.id, item.name)}
            >
              <button
                type="button"
                className="bm-act is-del"
                aria-label="移除收藏"
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                }}
              >
                <CloseOutlined />
              </button>
            </Popconfirm>
          </a>
        ))}
        {!list.length && <p className="bm-empty">还没有收藏，点右上角 + 添加常用网站</p>}
      </div>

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
