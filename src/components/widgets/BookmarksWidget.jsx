import { useMemo, useRef, useState } from 'react'
import { App, AutoComplete, Form, Input, Modal, Popconfirm, Segmented } from 'antd'
import { CloseOutlined, EditOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import { faviconUrl, letterGradient, normalizeUrl, siteLetter } from '../../utils/format'
import { readImageAsDataUrl } from '../../utils/image'

const EMPTY_ICON = { type: 'auto', value: '', color: '' }

const ICON_MODES = [
  { value: 'auto', label: '站点图标' },
  { value: 'image', label: '图片' },
  { value: 'emoji', label: 'Emoji' },
  { value: 'letter', label: '文字' },
]

/** 图标形状 / 尺寸 → CSS 变量，由 .bm-icon 消费 */
const SHAPE_RADIUS = { soft: '10px', circle: '50%', square: '6px' }
const ICON_SIZE = { sm: '28px', md: '34px', lg: '40px' }

const EMOJI_PRESETS = ['🚀', '📚', '💼', '🎨', '🎵', '🛒', '📮', '🧠', '⚡', '🌙', '🍀', '🔥']
const ICON_COLORS = ['#5b8cff', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#f472b6', '#64748b']

/** 图标指纹：图标或网址变化时重挂载，重置「加载失败」状态 */
const iconSignature = (icon = EMPTY_ICON, url = '') =>
  `${icon.type}-${(icon.value || '').length}-${icon.color || ''}-${url}`

/** 单个收藏图标：自定义图片 / Emoji / 文字，未设置或加载失败时回退站点 favicon 与首字母 */
function BookmarkIcon({ item }) {
  const [broken, setBroken] = useState(false)
  const icon = item.icon || EMPTY_ICON
  const gradient = letterGradient(item.name || item.url || '')

  if (icon.type === 'emoji' && icon.value) {
    return (
      <span className="bm-icon" style={{ background: icon.color || 'rgba(255, 255, 255, 0.92)' }}>
        <span className="bm-emoji">{icon.value}</span>
      </span>
    )
  }

  if (icon.type === 'letter' && icon.value) {
    return (
      <span className="bm-icon" style={{ background: icon.color || gradient }}>
        <span className="bm-letter">{icon.value}</span>
      </span>
    )
  }

  const isCustomImage = icon.type === 'image' && icon.value
  const src = isCustomImage ? icon.value : faviconUrl(item.url)

  if (!broken && src) {
    return (
      <span className="bm-icon">
        <img
          src={src}
          alt=""
          loading="lazy"
          className={isCustomImage ? 'is-cover' : ''}
          onError={() => setBroken(true)}
        />
      </span>
    )
  }

  return (
    <span className="bm-icon" style={{ background: gradient }}>
      <span className="bm-letter">{siteLetter(item.name, item.url)}</span>
    </span>
  )
}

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

  /** 图标底色选择：autoStyle 为「自动」项的底色 */
  const renderColors = (autoStyle, autoLabel) => (
    <div className="color-row">
      <button
        type="button"
        className={`color-dot ${icon.color ? '' : 'is-active'}`}
        style={{ background: autoStyle }}
        aria-label={autoLabel}
        onClick={() => setIcon((prev) => ({ ...prev, color: '' }))}
      />
      {ICON_COLORS.map((color) => (
        <button
          type="button"
          key={color}
          className={`color-dot ${icon.color === color ? 'is-active' : ''}`}
          style={{ background: color }}
          aria-label={color}
          onClick={() => setIcon((prev) => ({ ...prev, color }))}
        />
      ))}
      <label className="color-custom">
        自定义
        <input
          type="color"
          value={icon.color || '#5b8cff'}
          onChange={(event) => setIcon((prev) => ({ ...prev, color: event.target.value }))}
        />
      </label>
    </div>
  )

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
                {renderColors('rgba(255, 255, 255, 0.92)', '默认底色')}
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
                {renderColors(letterGradient(nameValue || urlValue), '自动配色')}
              </div>
            )}
          </div>
        </Form>
      </Modal>
    </Widget>
  )
}
