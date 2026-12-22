import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { App, Button, ConfigProvider as AntConfigProvider, Form, Input, Modal, Popconfirm, Segmented, theme } from 'antd'
import { AppstoreOutlined, DeleteOutlined, EditOutlined, HomeOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'
import { LEGACY_WIDGET_SIZES, WIDGETS, WIDGET_SIZES } from '../config/widgets'
import { EMOJI_PRESETS, ICON_MODES } from '../config/icons'
import BookmarkIcon, { EMPTY_ICON, iconSignature } from './BookmarkIcon'
import IconColorsRow from './IconColorsRow'
import { letterGradient, normalizeUrl, siteLetter } from '../utils/format'
import { readImageAsDataUrl } from '../utils/image'
import BookmarksWidget from './widgets/BookmarksWidget'
import HotListWidget from './widgets/HotListWidget'
import CalendarWidget from './widgets/CalendarWidget'
import WeatherWidget from './widgets/WeatherWidget'
import CountdownWidget from './widgets/CountdownWidget'
import WorldClockWidget from './widgets/WorldClockWidget'
import QuickActionsWidget from './widgets/QuickActionsWidget'
import AlmanacWidget from './widgets/AlmanacWidget'
import DockWidget from './widgets/DockWidget'

/** 注册表 key → 组件，新增组件在此挂载即可 */
const NODES = {
  weather: WeatherWidget,
  hot: HotListWidget,
  countdown: CountdownWidget,
  almanac: AlmanacWidget,
  dock: DockWidget,
  bookmarks: BookmarksWidget,
  calendar: CalendarWidget,
  quick: QuickActionsWidget,
  world: WorldClockWidget,
}

const WIDGET_ICON_PRESETS = ['⭐', '🌤️', '🔥', '📅', '⏰', '📚', '🧩', '🚀', '🎨', '💼', '🎵', '⚡']
const MENU_WIDTH = 232
const MENU_HEIGHT = 340

/** 图标编辑弹窗固定浅色，避免深色页面主题影响 antd 表单控件 */
const LIGHT_MODAL_THEME = {
  algorithm: theme.defaultAlgorithm,
  token: { colorPrimary: '#1677ff', borderRadius: 10 },
}

/** 当前尺寸：优先右键选择的像素预设，否则用注册表默认布局；兼容旧配置的 2 / 4 */
function resolveSize(item, sizes) {
  const raw = sizes?.[item.key] || item.layout
  const preset = WIDGET_SIZES.find((size) => size.key === raw)
  if (preset) return { key: preset.key, width: preset.width, height: preset.height, cols: null }
  const legacy = LEGACY_WIDGET_SIZES[raw]
  if (legacy) return { key: legacy.key, width: legacy.width, height: legacy.height, cols: legacy.cols }
  return { key: '', width: null, height: item.size.height, cols: item.size.cols }
}

export default function WidgetBoard({ onOpenSettings }) {
  const { config, update, patchConfig } = useConfig()
  const { message } = App.useApp()
  const [dragKey, setDragKey] = useState('')
  const [overKey, setOverKey] = useState('')
  const [menu, setMenu] = useState(null)
  const [iconEditor, setIconEditor] = useState(null)
  const [iconDraft, setIconDraft] = useState('')
  /** 单个图标：null 关闭弹窗；{ item: null } 新增；{ item } 编辑 */
  const [iconModal, setIconModal] = useState(null)
  const [iconCfg, setIconCfg] = useState(EMPTY_ICON)
  const [iconFormSeed, setIconFormSeed] = useState(0)
  const [iconForm] = Form.useForm()
  const iconFileRef = useRef(null)
  const dragFrame = useRef(0)
  const menuRef = useRef(null)

  const iconNameValue = Form.useWatch('name', iconForm) || ''
  const iconUrlValue = Form.useWatch('url', iconForm) || ''

  /** 栅格单元 = 小组件 + 用户添加的单个图标（key 前缀 bi:），统一参与拖拽排序 */
  const cells = useMemo(() => {
    const widgetCells = WIDGETS.filter((item) => NODES[item.key]).map((item) => ({ kind: 'widget', ...item }))
    const iconCells = (config.boardIcons || []).map((data) => ({
      kind: 'icon',
      key: `bi:${data.id}`,
      name: data.name || '图标',
      data,
      className: 'w-board-icon',
      layout: '1x1',
      size: { cols: 1, height: 80 },
    }))
    const known = [...widgetCells, ...iconCells]
    const saved = (config.layout?.order || []).filter((key) => known.some((item) => item.key === key))
    const rest = known.filter((item) => !saved.includes(item.key))
    return [...saved.map((key) => known.find((item) => item.key === key)), ...rest]
  }, [config.layout, config.boardIcons])

  const visible = cells.filter((item) => item.kind === 'icon' || config.widgets?.[item.key] !== false)
  const menuItem = menu ? cells.find((item) => item.key === menu.key) : null
  const menuSize = menuItem && menuItem.kind === 'widget' ? resolveSize(menuItem, config.layout?.sizes) : null

  useEffect(() => {
    if (!menu) return undefined
    const handlePointerDown = (event) => {
      if (menuRef.current && menuRef.current.contains(event.target)) return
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

  /** 把被拖拽的卡片（小组件或单个图标）插入到目标卡片所在位置 */
  const moveWidget = (fromKey, toKey) => {
    const keys = cells.map((item) => item.key)
    const from = keys.indexOf(fromKey)
    const to = keys.indexOf(toKey)
    if (from < 0 || to < 0 || from === to) return
    keys.splice(to, 0, keys.splice(from, 1)[0])
    patchConfig({ layout: { order: keys } })
  }

  const handleDragStart = (event, key) => {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', key)
    // 延后一帧再标记拖拽态，避免部分浏览器在 dragstart 期间重绘导致拖拽中断
    dragFrame.current = requestAnimationFrame(() => setDragKey(key))
  }

  const handleDragOver = (event, key) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (overKey !== key) setOverKey(key)
  }

  const handleDragLeave = (event, key) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOverKey((current) => (current === key ? '' : current))
    }
  }

  const handleDragEnd = () => {
    cancelAnimationFrame(dragFrame.current)
    setDragKey('')
    setOverKey('')
  }

  const handleDrop = (event, key) => {
    event.preventDefault()
    moveWidget(dragKey || event.dataTransfer.getData('text/plain'), key)
    handleDragEnd()
  }

  const openContextMenu = (event, item) => {
    event.preventDefault()
    event.stopPropagation()
    const maxX = Math.max(8, window.innerWidth - MENU_WIDTH - 8)
    const maxY = Math.max(8, window.innerHeight - MENU_HEIGHT - 8)
    setMenu({
      key: item.key,
      x: Math.min(Math.max(8, event.clientX), maxX),
      y: Math.min(Math.max(8, event.clientY), maxY),
    })
  }

  const applySize = (widgetKey, sizeKey) => {
    patchConfig({ layout: { sizes: { [widgetKey]: sizeKey } } })
  }

  const removeWidget = (item) => {
    patchConfig({ widgets: { [item.key]: false } })
    message.success(`已删除「${item.name}」，可在设置 → 小组件中恢复`)
  }

  const openIconEditor = (item) => {
    setIconEditor(item)
    setIconDraft(config.layout?.icons?.[item.key] || '')
  }

  const saveIcon = () => {
    if (!iconEditor) return
    const value = iconDraft.trim()
    update((current) => {
      const icons = { ...(current.layout?.icons || {}) }
      if (value) icons[iconEditor.key] = value
      else delete icons[iconEditor.key]
      return { layout: { ...current.layout, icons } }
    })
    message.success(value ? `已更新「${iconEditor.name}」图标` : `已清除「${iconEditor.name}」图标`)
    setIconEditor(null)
  }

  /** 打开单个图标的新增 / 编辑弹窗 */
  const openIconModal = (cell = null) => {
    setIconModal({ item: cell ? cell.data : null })
    setIconCfg(cell?.data?.icon ? { ...EMPTY_ICON, ...cell.data.icon } : EMPTY_ICON)
    setIconFormSeed((seed) => seed + 1)
  }

  const changeBoardIconType = (type) => {
    setIconCfg((prev) => ({
      type,
      value: type === 'letter' ? (prev.type === 'letter' && prev.value) || siteLetter(iconNameValue, iconUrlValue) : '',
      color: type === 'emoji' || type === 'letter' ? prev.color : '',
    }))
  }

  const handleBoardIconUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      message.error('请选择图片文件')
      return
    }
    try {
      const dataUrl = await readImageAsDataUrl(file, { maxWidth: 128, quality: 0.92 })
      setIconCfg({ type: 'image', value: dataUrl, color: '' })
      message.success('图标已上传')
    } catch (error) {
      message.error(error.message || '图片处理失败')
    }
  }

  const submitBoardIcon = async () => {
    let values
    try {
      values = await iconForm.validateFields()
    } catch (error) {
      return
    }

    if (iconCfg.type !== 'auto' && !String(iconCfg.value || '').trim()) {
      const tip = { image: '请先上传图标图片', emoji: '请选择或输入一个表情', letter: '请输入图标文字' }
      message.warning(tip[iconCfg.type])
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
    const nextIcon =
      iconCfg.type === 'auto' ? null : { type: iconCfg.type, value: String(iconCfg.value).trim(), color: iconCfg.color || '' }
    const editing = iconModal?.item

    update((current) => {
      const list = current.boardIcons || []
      const next = editing
        ? list.map((item) => {
            if (item.id !== editing.id) return item
            const merged = { ...item, name, url }
            if (nextIcon) merged.icon = nextIcon
            else delete merged.icon
            return merged
          })
        : [...list, { id: `bi-${Date.now().toString(36)}`, name, url, ...(nextIcon ? { icon: nextIcon } : {}) }]
      return { boardIcons: next }
    })
    message.success(editing ? `已更新「${name}」` : `已在面板添加「${name}」图标`)
    setIconModal(null)
  }

  /** 删除单个图标：同时清掉排序与布局里遗留的 bi: 键 */
  const removeBoardIcon = (cell) => {
    update((current) => {
      const order = (current.layout?.order || []).filter((key) => key !== cell.key)
      const sizes = { ...(current.layout?.sizes || {}) }
      delete sizes[cell.key]
      return {
        boardIcons: (current.boardIcons || []).filter((item) => item.id !== cell.data.id),
        layout: { ...current.layout, order, sizes },
      }
    })
    message.success(`已移除「${cell.name}」图标`)
  }

  /** 两个弹窗（小组件角标 / 单个图标）在空面板分支也要挂载，抽成公共节点 */
  const modals = (
    <AntConfigProvider theme={LIGHT_MODAL_THEME}>
      <Modal
        title={iconEditor ? `编辑图标 · ${iconEditor.name}` : '编辑图标'}
        open={Boolean(iconEditor)}
        onCancel={() => setIconEditor(null)}
        footer={null}
        width={380}
        centered
        rootClassName="widget-icon-modal"
      >
        {iconEditor && (
          <div className="wi-editor">
            <div className="wi-preview">
              <span className="wi-preview-badge">{iconDraft || <AppstoreOutlined />}</span>
              <div className="wi-preview-text">
                <strong>{iconEditor.name}</strong>
                <small>选择或输入图标，将显示在卡片左上角</small>
              </div>
            </div>
            <div className="wi-presets">
              {WIDGET_ICON_PRESETS.map((icon) => (
                <Button
                  key={icon}
                  className={`wi-preset ${iconDraft === icon ? 'is-active' : ''}`}
                  onClick={() => setIconDraft(icon)}
                >
                  {icon}
                </Button>
              ))}
            </div>
            <Input
              className="wi-input"
              value={iconDraft}
              maxLength={4}
              onChange={(event) => setIconDraft(event.target.value)}
              placeholder="输入 Emoji 或 1-2 个字符"
            />
            <div className="wi-actions">
              <Button className="wi-btn" onClick={() => setIconDraft('')}>
                清除
              </Button>
              <span className="wi-spacer" />
              <Button className="wi-btn" onClick={() => setIconEditor(null)}>
                取消
              </Button>
              <Button type="primary" className="wi-btn is-primary" onClick={saveIcon}>
                保存
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title={iconModal?.item ? '编辑图标' : '添加图标'}
        open={Boolean(iconModal)}
        onCancel={() => setIconModal(null)}
        onOk={submitBoardIcon}
        okText="保存"
        cancelText="取消"
        width={460}
        destroyOnHidden
      >
        <div className="bm-preview-row" style={{ '--bm-size': '46px' }}>
          <BookmarkIcon key={iconSignature(iconCfg, iconUrlValue)} item={{ name: iconNameValue, url: iconUrlValue, icon: iconCfg }} />
          <div className="bm-preview-text">
            <strong>{iconNameValue || '未命名图标'}</strong>
            <small>{iconUrlValue || '点击图标后跳转到对应网址'}</small>
          </div>
        </div>

        <Form
          key={`${iconModal?.item?.id || 'new'}-${iconFormSeed}`}
          form={iconForm}
          layout="vertical"
          preserve={false}
          requiredMark={false}
          className="bm-form"
          initialValues={iconModal?.item ? { name: iconModal.item.name, url: iconModal.item.url } : { name: '', url: '' }}
        >
          <Form.Item name="name" label="名称">
            <Input placeholder="例如：掘金（留空自动取域名）" maxLength={20} />
          </Form.Item>
          <Form.Item name="url" label="网址" rules={[{ required: true, message: '请输入网址' }]}>
            <Input placeholder="https://juejin.cn" autoFocus />
          </Form.Item>

          <div className="bm-icon-editor">
            <div className="bm-editor-label">
              <span>图标样式</span>
              <small>留空自动抓取站点图标</small>
            </div>
            <Segmented block value={iconCfg.type} onChange={changeBoardIconType} options={ICON_MODES} />

            {iconCfg.type === 'image' && (
              <div className="bm-editor-panel">
                <button type="button" className="setting-btn" onClick={() => iconFileRef.current?.click()}>
                  <UploadOutlined /> {iconCfg.value ? '重新上传图标' : '上传图标图片'}
                </button>
                {iconCfg.value && (
                  <button type="button" className="link-btn" onClick={() => setIconCfg(EMPTY_ICON)}>
                    清除自定义图片
                  </button>
                )}
                <small className="setting-tip">建议使用正方形图片，会自动压缩后保存在本机。</small>
                <input ref={iconFileRef} type="file" accept="image/*" hidden onChange={handleBoardIconUpload} />
              </div>
            )}

            {iconCfg.type === 'emoji' && (
              <div className="bm-editor-panel">
                <Input
                  value={iconCfg.value}
                  maxLength={4}
                  placeholder="输入或粘贴一个 Emoji"
                  onChange={(event) => setIconCfg((prev) => ({ ...prev, type: 'emoji', value: event.target.value }))}
                />
                <div className="bm-emoji-row">
                  {EMOJI_PRESETS.map((emoji) => (
                    <button
                      type="button"
                      key={emoji}
                      className="bm-emoji-btn"
                      aria-label={`使用 ${emoji}`}
                      onClick={() => setIconCfg((prev) => ({ ...prev, type: 'emoji', value: emoji }))}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <IconColorsRow
                  value={iconCfg.color}
                  autoStyle="rgba(255, 255, 255, 0.92)"
                  autoLabel="默认底色"
                  onChange={(color) => setIconCfg((prev) => ({ ...prev, color }))}
                />
              </div>
            )}

            {iconCfg.type === 'letter' && (
              <div className="bm-editor-panel">
                <Input
                  value={iconCfg.value}
                  maxLength={2}
                  placeholder="图标文字，例如「掘」"
                  onChange={(event) => setIconCfg((prev) => ({ ...prev, type: 'letter', value: event.target.value }))}
                />
                <IconColorsRow
                  value={iconCfg.color}
                  autoStyle={letterGradient(iconNameValue || iconUrlValue)}
                  autoLabel="自动配色"
                  onChange={(color) => setIconCfg((prev) => ({ ...prev, color }))}
                />
              </div>
            )}
          </div>
        </Form>
      </Modal>
    </AntConfigProvider>
  )

  if (!visible.length) {
    return (
      <div className="widget-board is-empty">
        <p>还没有小组件或图标，可先添加一个图标，或到「设置 → 小组件」重新开启。</p>
        <button type="button" className="widget-add-slot" onClick={() => openIconModal()}>
          <PlusOutlined />
          <span>添加图标</span>
        </button>
        {modals}
      </div>
    )
  }

  return (
    <div className="widget-board">
      {visible.map((cell, index) => {
        const Component = cell.kind === 'widget' ? NODES[cell.key] : null
        const badge = cell.kind === 'widget' ? config.layout?.icons?.[cell.key] : null
        const size = resolveSize(cell, config.layout?.sizes)
        const dragState = [
          dragKey === cell.key ? 'is-dragging' : '',
          overKey === cell.key && dragKey !== cell.key ? 'is-over' : '',
        ]
          .filter(Boolean)
          .join(' ')
        return (
          <div
            key={cell.key}
            className={`widget-slot ${cell.className} ${dragState}`.trim()}
            style={{
              width: size.width ? `${size.width}px` : undefined,
              ...(size.width
                ? { height: typeof size.height === 'number' ? `${size.height}px` : size.height }
                : { '--w-height': typeof size.height === 'number' ? `${size.height}px` : size.height }),
              '--w-cols': size.cols ?? undefined,
            }}
            draggable
            onContextMenu={(event) => openContextMenu(event, cell)}
            onDragStart={(event) => handleDragStart(event, cell.key)}
            onDragOver={(event) => handleDragOver(event, cell.key)}
            onDragLeave={(event) => handleDragLeave(event, cell.key)}
            onDrop={(event) => handleDrop(event, cell.key)}
            onDragEnd={handleDragEnd}
          >
            {badge && <span className="widget-icon-badge">{badge}</span>}
            {cell.kind === 'widget' ? (
              <Component delay={index * 60} onOpenSettings={onOpenSettings} />
            ) : (
              <a className="board-icon-card" href={cell.data.url} target="_self" rel="noreferrer" draggable={false}>
                <BookmarkIcon key={iconSignature(cell.data.icon, cell.data.url)} item={cell.data} />
                <span className="bm-name">{cell.data.name}</span>
                <button
                  type="button"
                  className="bm-act is-edit"
                  aria-label={`编辑「${cell.data.name}」`}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    setMenu(null)
                    openIconModal(cell)
                  }}
                >
                  <EditOutlined />
                </button>
                <Popconfirm
                  title={`移除「${cell.data.name}」？`}
                  okText="移除"
                  cancelText="取消"
                  onConfirm={() => removeBoardIcon(cell)}
                >
                  <button
                    type="button"
                    className="bm-act is-del"
                    aria-label="移除图标"
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                    }}
                  >
                    <DeleteOutlined />
                  </button>
                </Popconfirm>
              </a>
            )}
          </div>
        )
      })}

      <button type="button" className="widget-add-slot" onClick={() => openIconModal()}>
        <PlusOutlined />
        <span>添加图标</span>
      </button>

      {menu && menuItem &&
        createPortal(
          <div ref={menuRef} className="widget-context-menu" style={{ left: menu.x, top: menu.y }} role="menu">
            <div className="wcm-head">
              <AppstoreOutlined />
              <span>{menuItem.kind === 'icon' ? '图标' : '布局'}</span>
            </div>
            {menuItem.kind === 'widget' && menuSize && (
              <>
                <div className="wcm-layout-grid">
                  {WIDGET_SIZES.map((sizeItem) => (
                    <button
                      type="button"
                      key={sizeItem.key}
                      className={`wcm-size ${menuSize.key === sizeItem.key ? 'is-active' : ''}`}
                      onClick={() => {
                        applySize(menuItem.key, sizeItem.key)
                        setMenu(null)
                      }}
                    >
                      {sizeItem.label}
                    </button>
                  ))}
                </div>
                <div className="wcm-divider" />
                <button
                  type="button"
                  className="wcm-item"
                  role="menuitem"
                  onClick={() => {
                    const item = menuItem
                    setMenu(null)
                    openIconEditor(item)
                  }}
                >
                  <EditOutlined />
                  <span>编辑图标</span>
                </button>
                <button
                  type="button"
                  className="wcm-item"
                  role="menuitem"
                  onClick={() => {
                    setMenu(null)
                    onOpenSettings?.('wallpaper')
                  }}
                >
                  <HomeOutlined />
                  <span>编辑主页</span>
                </button>
              </>
            )}
            {menuItem.kind === 'icon' && (
              <button
                type="button"
                className="wcm-item"
                role="menuitem"
                onClick={() => {
                  const cell = menuItem
                  setMenu(null)
                  openIconModal(cell)
                }}
              >
                <EditOutlined />
                <span>编辑图标</span>
              </button>
            )}
            <button
              type="button"
              className="wcm-item is-danger"
              role="menuitem"
              onClick={() => {
                const cell = menuItem
                setMenu(null)
                if (cell.kind === 'icon') removeBoardIcon(cell)
                else removeWidget(cell)
              }}
            >
              <DeleteOutlined />
              <span>删除</span>
            </button>
          </div>,
          document.body,
        )}

      {modals}
    </div>
  )
}
