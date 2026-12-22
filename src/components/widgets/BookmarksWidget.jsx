import { useEffect, useMemo, useRef, useState } from 'react'
import { App, AutoComplete, Form, Input, Modal, Popconfirm, Segmented } from 'antd'
import { CloseOutlined, EditOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons'
import Widget from '../Widget'
import BookmarkIcon, { EMPTY_ICON, iconSignature } from '../BookmarkIcon'
import { useConfig } from '../../store/ConfigContext'
import { letterGradient, normalizeUrl, siteLetter } from '../../utils/format'
import { readImageAsDataUrl } from '../../utils/image'
import { EMOJI_PRESETS, ICON_COLORS, ICON_MODES } from '../../config/icons'
import IconColorsRow from '../IconColorsRow'
import { on } from '../../utils/events'

/** 图标形状 / 尺寸 → CSS 变量，由 .bm-icon 消费 */
const SHAPE_RADIUS = { soft: '10px', circle: '50%', square: '6px' }
const ICON_SIZE = { sm: '28px', md: '34px', lg: '40px' }

export default function BookmarksWidget({ delay }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const [category, setCategory] = useState('全部')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [icon, setIcon] = useState(EMPTY_ICON)
  const [formSeed, setFormSeed] = useState(0)
  const [form] = Form.useForm()
  const iconFileRef = useRef(null)

  const bookmarks = config.bookmarks || []
  const bookmarkStyle = config.bookmarkStyle || {}
  const iconVars = {
    '--bm-radius': SHAPE_RADIUS[bookmarkStyle.shape] || SHAPE_RADIUS.soft,
    '--bm-size': ICON_SIZE[bookmarkStyle.size] || ICON_SIZE.md,
  }

  const nameValue = Form.useWatch('name', form) || ''
  const urlValue = Form.useWatch('url', form) || ''

  const categories = useMemo(
    () => ['全部', ...Array.from(new Set(bookmarks.map((item) => item.category).filter(Boolean)))],
    [bookmarks],
  )
  const active = categories.includes(category) ? category : '全部'
  const list = active === '全部' ? bookmarks : bookmarks.filter((item) => item.category === active)

  const openCreate = () => {
    setEditing(null)
    setIcon(EMPTY_ICON)
    setFormSeed((seed) => seed + 1)
    setOpen(true)
  }

  /** 供其他组件（如 Dock 的「添加图标」）唤起新增弹窗 */
  useEffect(() => on('bookmark-create', openCreate), [active])

  const openEdit = (item) => {
    setEditing(item)
    setIcon(item.icon ? { ...EMPTY_ICON, ...item.icon } : EMPTY_ICON)
    setFormSeed((seed) => seed + 1)
    setOpen(true)
  }

  /** 每次打开弹窗都按当前收藏重建表单，避免 setFieldsValue 早于弹窗内容挂载 */
  const formInitialValues = editing
    ? { name: editing.name, url: editing.url, category: editing.category }
    : { name: '', url: '', category: active === '全部' ? '常用' : active }

  const changeIconType = (type) => {
    setIcon((prev) => ({
      type,
      value: type === 'letter' ? (prev.type === 'letter' && prev.value) || siteLetter(nameValue, urlValue) : '',
      color: type === 'emoji' || type === 'letter' ? prev.color : '',
    }))
  }

  const handleIconUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      message.error('请选择图片文件')
      return
    }
    try {
      const dataUrl = await readImageAsDataUrl(file, { maxWidth: 128, quality: 0.92 })
      setIcon({ type: 'image', value: dataUrl, color: '' })
      message.success('图标已上传')
    } catch (error) {
      message.error(error.message || '图片处理失败')
    }
  }

  const handleSubmit = async () => {
    let values
    try {
      values = await form.validateFields()
    } catch (error) {
      return
    }

    if (icon.type !== 'auto' && !String(icon.value || '').trim()) {
      const tip = { image: '请先上传图标图片', emoji: '请选择或输入一个表情', letter: '请输入图标文字' }
      message.warning(tip[icon.type])
      return
    }

    let url
    try {
      url = normalizeUrl(values.url)
      new URL(url)
    } catch (error) {
      message.error('网址格式不正确')
      return
    }

    const name = (values.name || '').trim() || new URL(url).hostname.replace(/^www\./, '')
    const categoryName = (values.category || '常用').trim() || '常用'
    const nextIcon =
      icon.type === 'auto' ? null : { type: icon.type, value: String(icon.value).trim(), color: icon.color || '' }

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
      title="网页收藏"
      delay={delay}
      extra={
        <>
          <span className="widget-count">
            {list.length} / {bookmarks.length}
          </span>
          <button type="button" className="widget-add" onClick={openCreate} aria-label="添加收藏">
            <PlusOutlined />
          </button>
        </>
      }
    >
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

      <div className="bm-grid" style={iconVars}>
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

      <Modal
        title={editing ? '编辑网页收藏' : '添加网页收藏'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={handleSubmit}
        okText="保存"
        cancelText="取消"
        width={460}
        destroyOnHidden
      >
        <div className="bm-preview-row" style={{ ...iconVars, '--bm-size': '46px' }}>
          <BookmarkIcon key={iconSignature(icon, urlValue)} item={{ name: nameValue, url: urlValue, icon }} />
          <div className="bm-preview-text">
            <strong>{nameValue || '未命名站点'}</strong>
            <small>{urlValue || '填写网址后自动抓取站点图标'}</small>
          </div>
        </div>

        <Form
          key={`${editing?.id || 'new'}-${formSeed}`}
          form={form}
          layout="vertical"
          preserve={false}
          requiredMark={false}
          className="bm-form"
          initialValues={formInitialValues}
        >
          <Form.Item name="name" label="名称">
            <Input placeholder="例如：掘金（留空自动取域名）" maxLength={20} />
          </Form.Item>
          <Form.Item name="url" label="网址" rules={[{ required: true, message: '请输入网址' }]}>
            <Input placeholder="https://juejin.cn" autoFocus />
          </Form.Item>
          <Form.Item name="category" label="分类">
            <AutoComplete
              options={categories.filter((item) => item !== '全部').map((item) => ({ value: item }))}
              placeholder="选择已有分类或直接输入新分类"
            />
          </Form.Item>

          <div className="bm-icon-editor">
            <div className="bm-editor-label">
              <span>图标样式</span>
              <small>仅作用于当前收藏</small>
            </div>
            <Segmented block value={icon.type} onChange={changeIconType} options={ICON_MODES} />

            {icon.type === 'image' && (
              <div className="bm-editor-panel">
                <button type="button" className="setting-btn" onClick={() => iconFileRef.current?.click()}>
                  <UploadOutlined /> {icon.value ? '重新上传图标' : '上传图标图片'}
                </button>
                {icon.value && (
                  <button type="button" className="link-btn" onClick={() => setIcon(EMPTY_ICON)}>
                    清除自定义图片
                  </button>
                )}
                <small className="setting-tip">建议使用正方形图片，会自动压缩后保存在本机。</small>
                <input ref={iconFileRef} type="file" accept="image/*" hidden onChange={handleIconUpload} />
              </div>
            )}

            {icon.type === 'emoji' && (
              <div className="bm-editor-panel">
                <Input
                  value={icon.value}
                  maxLength={4}
                  placeholder="输入或粘贴一个 Emoji"
                  onChange={(event) => setIcon((prev) => ({ ...prev, type: 'emoji', value: event.target.value }))}
                />
                <div className="bm-emoji-row">
                  {EMOJI_PRESETS.map((emoji) => (
                    <button
                      type="button"
                      key={emoji}
                      className="bm-emoji-btn"
                      aria-label={`使用 ${emoji}`}
                      onClick={() => setIcon((prev) => ({ ...prev, type: 'emoji', value: emoji }))}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <IconColorsRow
                  value={icon.color}
                  autoStyle="rgba(255, 255, 255, 0.92)"
                  autoLabel="默认底色"
                  onChange={(color) => setIcon((prev) => ({ ...prev, color }))}
                />
              </div>
            )}

            {icon.type === 'letter' && (
              <div className="bm-editor-panel">
                <Input
                  value={icon.value}
                  maxLength={2}
                  placeholder="图标文字，例如「掘」"
                  onChange={(event) => setIcon((prev) => ({ ...prev, type: 'letter', value: event.target.value }))}
                />
                <IconColorsRow
                  value={icon.color}
                  autoStyle={letterGradient(nameValue || urlValue)}
                  autoLabel="自动配色"
                  onChange={(color) => setIcon((prev) => ({ ...prev, color }))}
                />
              </div>
            )}
          </div>
        </Form>
      </Modal>
    </Widget>
  )
}
