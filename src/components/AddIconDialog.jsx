import { useEffect, useMemo, useRef, useState } from 'react'
import { App, Dropdown, Modal } from 'antd'
import {
  LayoutGrid,
  CircleCheck,
  Check,
  CircleX,
  X,
  ChevronDown,
  SquarePen,
  ExternalLink,
  Minimize2,
  Maximize2,
  Globe,
  Link,
  Plus,
  RefreshCw,
  Search,
  Upload,
} from 'lucide-react'
import BookmarkIcon, { EMPTY_ICON, iconSignature } from './BookmarkIcon'
import IconColorsRow from './IconColorsRow'
import WidgetGlyph from './WidgetGlyph'
import { useConfig } from '../store/ConfigContext'
import { WIDGETS, WIDGET_CATEGORIES } from '../config/widgets'
import { EMOJI_PRESETS } from '../config/icons'
import { SITE_CATEGORIES, SITE_DIRECTORY } from '../config/sites'
import { faviconUrl, letterGradient, normalizeUrl, siteLetter } from '../utils/format'
import { saveImageAssetFromFile } from '../utils/assets'
import { useAssetUrl } from '../utils/useAssetUrl'
import { getActiveGroup, normalizeGroupIcon, patchGroup } from '../utils/groups'
import { boardHasSiteUrl } from '../utils/folders'
import '@/styles/AddIconDialog.css'

/**
 * 面板「添加图标」弹窗（仿 iTab 添加中心）：
 * - 小组件：浏览内置小组件，把隐藏的小组件重新添加到目标分组；
 * - 网址导航：按分类浏览推荐站点，一键添加为面板图标（写入目标分组的 boardIcons）；
 * - 自定义图标：网址 + 名称 + 文字 / 表情 / 上传图标 + 图标颜色，支持「保存并继续」。
 * 新增与编辑（右键面板图标 → 编辑图标）复用同一个弹窗，编辑时直接落在「自定义图标」页。
 * 顶部「添加到」可切换目标分组，默认写入当前分组（config.activeGroupId）。
 */

const TABS = [
  { key: 'widget', label: '小组件', icon: <LayoutGrid /> },
  { key: 'site', label: '网址导航', icon: <Globe /> },
  { key: 'custom', label: '自定义图标', icon: <SquarePen /> },
]

const WIDGET_FILTERS = ['全部', '已添加', '未添加']

/** 新增自定义图标时的初始草稿：与参考图一致，默认选中「文字图标」并自动取首字母 */
const EMPTY_DRAFT = { type: 'letter', value: '', color: '' }

export default function AddIconDialog({ open, editing = null, resetToken = 0, initialTab = 'site', onClose }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const [tab, setTab] = useState(initialTab)
  const [query, setQuery] = useState('')
  const [wide, setWide] = useState(false)
  const [widgetCat, setWidgetCat] = useState('全部')
  const [widgetFilter, setWidgetFilter] = useState('全部')
  const [widgetKeys, setWidgetKeys] = useState(null)
  const [siteCat, setSiteCat] = useState('热门')
  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const [icon, setIcon] = useState(EMPTY_DRAFT)
  const iconPreviewUrl = useAssetUrl(icon.type === 'image' ? icon.value : '')
  const [fetching, setFetching] = useState(false)
  const [saving, setSaving] = useState(false)
  const [focusTick, setFocusTick] = useState(0)
  const [targetId, setTargetId] = useState('')
  const fileRef = useRef(null)
  const urlInputRef = useRef(null)

  const groups = config.groups || []
  const activeGroup = getActiveGroup(config)
  const targetGroup = groups.find((group) => group.id === targetId) || activeGroup
  const targetGroupId = targetGroup?.id || ''

  /** 每次打开按 props 重置：编辑走自定义页并回填，新增清空表单与筛选，目标分组回到当前分组 */
  useEffect(() => {
    if (!open) return
    setTab(editing ? 'custom' : initialTab)
    setQuery('')
    setWide(false)
    setWidgetCat('全部')
    setWidgetFilter('全部')
    setWidgetKeys(null)
    setSiteCat('热门')
    setFetching(false)
    setSaving(false)
    setFocusTick(0)
    setTargetId(activeGroup?.id || groups[0]?.id || '')
    setUrl(editing?.url || '')
    setName(editing?.name || '')
    setIcon(editing ? { ...EMPTY_ICON, ...(editing.icon || {}) } : { ...EMPTY_DRAFT })
  }, [open, resetToken])

  /** 「提交网址」/空搜索跳转后，等自定义面板挂载再聚焦网址输入框 */
  useEffect(() => {
    if (tab === 'custom' && focusTick) urlInputRef.current?.focus()
  }, [tab, focusTick])

  const boardIcons = targetGroup?.boardIcons || []
  const isWidgetAdded = (key) => targetGroup?.widgets?.[key] !== false
  const isSiteAdded = (site) => boardHasSiteUrl(boardIcons, site.url)

  const widgetList = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    const list = WIDGETS.filter((item) => {
      if (keyword && !`${item.name}${item.desc}${item.category}`.toLowerCase().includes(keyword)) return false
      if (widgetCat !== '全部' && item.category !== widgetCat) return false
      const enabled = targetGroup?.widgets?.[item.key] !== false
      if (widgetFilter === '已添加' && !enabled) return false
      if (widgetFilter === '未添加' && enabled) return false
      return true
    })
    if (!widgetKeys) return list
    const rank = (key) => {
      const index = widgetKeys.indexOf(key)
      return index < 0 ? Number.MAX_SAFE_INTEGER : index
    }
    return [...list].sort((a, b) => rank(a.key) - rank(b.key))
  }, [query, widgetCat, widgetFilter, widgetKeys, targetGroup])

  const siteList = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (keyword) {
      return SITE_DIRECTORY.filter((item) => `${item.name}${item.desc}${item.category}`.toLowerCase().includes(keyword))
    }
    return SITE_DIRECTORY.filter((item) => item.category === siteCat)
  }, [query, siteCat])

  const handleQueryChange = (event) => {
    const value = event.target.value
    setQuery(value)
    // 在自定义页直接输入搜索词时，自动切回网址导航展示搜索结果
    if (value.trim() && tab === 'custom') setTab('site')
  }

  const focusCustom = () => {
    setTab('custom')
    setFocusTick((tick) => tick + 1)
  }

  /** 换一批：打乱小组件展示顺序（仅影响当前弹窗内的排序，不改布局） */
  const shuffleWidgets = () => {
    const keys = WIDGETS.map((item) => item.key)
    for (let i = keys.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      const temp = keys[i]
      keys[i] = keys[j]
      keys[j] = temp
    }
    setWidgetKeys(keys)
  }

  const addWidget = (widget) => {
    if (isWidgetAdded(widget.key)) return
    update((current) => patchGroup(current, targetGroupId, { widgets: { [widget.key]: true } }))
    message.success(`已添加「${widget.name}」到「${targetGroup?.name || '当前分组'}」`)
  }

  const addSite = (site) => {
    if (isSiteAdded(site)) return
    update((current) => {
      const group = (current.groups || []).find((item) => item.id === targetGroupId)
      if (!group || boardHasSiteUrl(group.boardIcons, site.url)) return current
      return patchGroup(current, targetGroupId, {
        boardIcons: [
          ...(group.boardIcons || []),
          { id: `bi-${Date.now().toString(36)}`, name: site.name, url: site.url },
        ],
      })
    })
    message.success(`已添加「${site.name}」到「${targetGroup?.name || '当前分组'}」`)
  }

  const changeIconType = (type) => {
    setIcon((prev) => ({
      type,
      value: prev.type === type ? prev.value : '',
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
      const ref = await saveImageAssetFromFile(file, {
        maxWidth: 128,
        maxHeight: 128,
        quality: 0.92,
        maxBytes: 60 * 1024,
        allowAlpha: true,
      })
      setIcon({ type: 'image', value: ref, color: '' })
      message.success('图标已上传')
    } catch (error) {
      message.error(error.message || '图片处理失败')
    }
  }

  /** 获取图标：探测站点 favicon 是否可加载，成功则切到「站点图标」模式 */
  const handleFetchIcon = () => {
    const raw = url.trim()
    if (!raw) {
      message.warning('请先输入网址')
      urlInputRef.current?.focus()
      return
    }
    let nextUrl
    try {
      nextUrl = normalizeUrl(raw)
      new URL(nextUrl)
    } catch (error) {
      message.error('网址格式不正确')
      return
    }
    const source = faviconUrl(nextUrl)
    if (!source) {
      message.warning('未识别到站点域名，无法获取图标')
      return
    }
    setFetching(true)
    const image = new Image()
    const timer = window.setTimeout(() => {
      image.onload = null
      image.onerror = null
      setFetching(false)
      message.warning('获取图标超时，请检查网络或手动上传图标')
    }, 6000)
    image.onload = () => {
      window.clearTimeout(timer)
      setFetching(false)
      setIcon({ ...EMPTY_ICON })
      message.success('已获取站点图标')
    }
    image.onerror = () => {
      window.clearTimeout(timer)
      setFetching(false)
      message.warning('未获取到站点图标，可使用文字或上传图标')
    }
    image.src = source
  }

  /** 保存自定义图标：keepOpen=true 对应「保存并继续」，落库后清空表单留在当前页 */
  const handleSaveCustom = async (keepOpen) => {
    if (saving) return
    const rawUrl = url.trim()
    if (!rawUrl) {
      message.warning('请输入网址')
      urlInputRef.current?.focus()
      return
    }
    let nextUrl
    try {
      nextUrl = normalizeUrl(rawUrl)
      new URL(nextUrl)
    } catch (error) {
      message.error('网址格式不正确')
      return
    }
    const nextName = name.trim() || new URL(nextUrl).hostname.replace(/^www\./, '')
    let nextIcon = null
    if (icon.type !== 'auto') {
      const rawValue = String(icon.value || '').trim()
      if (icon.type === 'image' && !rawValue) {
        message.warning('请先上传图标图片')
        return
      }
      if (icon.type === 'emoji' && !rawValue) {
        message.warning('请选择或输入一个表情')
        return
      }
      const value = icon.type === 'letter' ? rawValue || siteLetter(nextName, nextUrl) : rawValue
      nextIcon = { type: icon.type, value, color: icon.color || '' }
    }
    setSaving(true)
    try {
      if (editing) {
        update((current) => {
          const group = (current.groups || []).find((item) => item.id === targetGroupId)
          if (!group) return current
          return patchGroup(current, targetGroupId, {
            boardIcons: (group.boardIcons || []).map((item) => {
              if (item.id !== editing.id) return item
              const merged = { ...item, name: nextName, url: nextUrl }
              if (nextIcon) merged.icon = nextIcon
              else delete merged.icon
              return merged
            }),
          })
        })
        message.success(`已更新「${nextName}」`)
      } else {
        update((current) => {
          const group = (current.groups || []).find((item) => item.id === targetGroupId)
          if (!group) return current
          return patchGroup(current, targetGroupId, {
            boardIcons: [
              ...(group.boardIcons || []),
              { id: `bi-${Date.now().toString(36)}`, name: nextName, url: nextUrl, ...(nextIcon ? { icon: nextIcon } : {}) },
            ],
          })
        })
        message.success(`已添加「${nextName}」到「${targetGroup?.name || '当前分组'}」`)
      }
    } finally {
      setSaving(false)
    }
    if (keepOpen) {
      setUrl('')
      setName('')
      setIcon({ ...EMPTY_DRAFT })
      urlInputRef.current?.focus()
    } else {
      onClose?.()
    }
  }

  /** 弹窗内任意位置滚动都只滚当前面板内容；分类/侧栏/顶部不响应时转发给内容区 */
  const handleDialogWheel = (event) => {
    if (event.ctrlKey || !event.deltaY) return
    const selector = tab === 'widget' ? '.ad-w-grid' : tab === 'site' ? '.ad-s-grid' : '.ad-c-panel'
    const scroller = event.currentTarget.querySelector(selector)
    if (!scroller || scroller.contains(event.target)) return
    if (scroller.scrollHeight <= scroller.clientHeight + 1) return
    scroller.scrollTop += event.deltaY
  }

  const derivedLetter = name.trim() || url.trim() ? siteLetter(name.trim(), url.trim()) : 'A'
  const letterPreview = String(icon.value || '').trim() || derivedLetter
  const autoGradient = letterGradient(name.trim() || url.trim() || derivedLetter)
  const searchKeyword = query.trim()
  const customTitle = editing ? '编辑图标' : '自定义图标'

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      width={wide ? 1240 : 1000}
      centered
      destroyOnHidden
      rootClassName="add-dialog-modal"
    >
      <div className="ad-dialog" onWheel={handleDialogWheel}>
        <aside className="ad-side">
          <nav className="ad-nav-list" aria-label="添加类别">
            {TABS.map((item) => (
              <button
                type="button"
                key={item.key}
                className={`ad-nav ${tab === item.key ? 'is-active' : ''}`}
                onClick={() => setTab(item.key)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <button type="button" className="ad-submit" onClick={focusCustom}>
            <CircleCheck />
            <span>提交网址</span>
          </button>
        </aside>

        <div className="ad-main">
          <header className="ad-top">
            <div className="ad-search">
              <Search />
              <input
                value={query}
                onChange={handleQueryChange}
                placeholder="输入并搜索"
                aria-label="搜索小组件或网址"
              />
              {query && (
                <button type="button" className="ad-search-clear" aria-label="清空搜索" onClick={() => setQuery('')}>
                  <CircleX fill="currentColor" />
                </button>
              )}
            </div>
            <div className="ad-target">
              <span>添加到：</span>
              <Dropdown
                trigger={['click']}
                disabled={Boolean(editing) || groups.length <= 1}
                menu={{
                  items: groups.map((group) => ({
                    key: group.id,
                    label: `${normalizeGroupIcon(group.icon)} ${group.name}`,
                  })),
                  selectable: true,
                  selectedKeys: [targetGroupId],
                  onClick: ({ key }) => setTargetId(key),
                }}
              >
                <button
                  type="button"
                  className="ad-target-value"
                  disabled={Boolean(editing) || groups.length <= 1}
                  title={editing ? '编辑图标时不可切换分组' : '选择要添加到的分组'}
                >
                  <span>
                    {normalizeGroupIcon(targetGroup?.icon)} {targetGroup?.name || '主页'}
                  </span>
                  <ChevronDown />
                </button>
              </Dropdown>
            </div>
            <div className="ad-win">
              <button
                type="button"
                className="ad-win-btn"
                aria-label={wide ? '还原窗口' : '放大窗口'}
                title={wide ? '还原窗口' : '放大窗口'}
                onClick={() => setWide((value) => !value)}
              >
                {wide ? <Minimize2 /> : <Maximize2 />}
              </button>
              <button type="button" className="ad-win-btn" aria-label="关闭弹窗" title="关闭" onClick={onClose}>
                <X />
              </button>
            </div>
          </header>

          {tab === 'widget' && (
            <div className="ad-panel">
              <div className="ad-chips">
                {WIDGET_CATEGORIES.map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={`ad-chip ${widgetCat === item ? 'is-active' : ''}`}
                    onClick={() => setWidgetCat(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="ad-subrow">
                {WIDGET_FILTERS.map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={`ad-subtab ${widgetFilter === item ? 'is-active' : ''}`}
                    onClick={() => setWidgetFilter(item)}
                  >
                    {item}
                  </button>
                ))}
                <span className="ad-spacer" />
                <button type="button" className="ad-refresh" onClick={shuffleWidgets}>
                  <RefreshCw />
                  <span>换一批</span>
                </button>
              </div>
              <div className="ad-w-grid">
                {widgetList.map((item) => {
                  const added = isWidgetAdded(item.key)
                  return (
                    <article className="ad-w-card" key={item.key}>
                      <h4 className="ad-w-name">{item.name}</h4>
                      <p className="ad-w-desc">{item.desc}</p>
                      <div className="ad-w-preview">
                        <span className="ad-w-preview-tile" style={{ '--tile-hue': item.hue ?? 220 }}>
                          <WidgetGlyph widgetKey={item.key} hue={item.hue} size={38} />
                          <span className="ad-w-preview-line" />
                          <span className="ad-w-preview-line is-short" />
                        </span>
                      </div>
                      <div className="ad-w-foot">
                        <span className="ad-w-tag">{item.category}</span>
                        <button
                          type="button"
                          className={`ad-add-btn ${added ? 'is-added' : ''}`}
                          disabled={added}
                          onClick={() => addWidget(item)}
                        >
                          {added ? '已添加' : '添加'}
                        </button>
                      </div>
                    </article>
                  )
                })}
                {!widgetList.length && (
                  <div className="ad-empty">
                    <p>没有找到匹配的小组件</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'site' && (
            <div className="ad-panel">
              {!searchKeyword && (
                <div className="ad-chips">
                  {SITE_CATEGORIES.map((item) => (
                    <button
                      type="button"
                      key={item}
                      className={`ad-chip ${siteCat === item ? 'is-active' : ''}`}
                      onClick={() => setSiteCat(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
              {searchKeyword && <div className="ad-result-tip">搜索「{searchKeyword}」的结果</div>}
              <div className="ad-s-grid">
                {siteList.map((site) => {
                  const added = isSiteAdded(site)
                  return (
                    <article className="ad-s-card" key={`${site.category}-${site.name}`}>
                      <BookmarkIcon key={iconSignature(EMPTY_ICON, site.url)} item={{ name: site.name, url: site.url }} />
                      <div className="ad-s-info">
                        <strong className="ad-s-name">{site.name}</strong>
                        <span className="ad-s-desc">{site.desc}</span>
                      </div>
                      <a
                        className="ad-s-link"
                        href={site.url}
                        target="_blank"
                        rel="noreferrer"
                        title={`打开 ${site.name}`}
                        aria-label={`打开 ${site.name}`}
                      >
                        <ExternalLink />
                      </a>
                      <button
                        type="button"
                        className={`ad-add-btn ad-s-add ${added ? 'is-added' : ''}`}
                        disabled={added}
                        onClick={() => addSite(site)}
                      >
                        {added ? '已添加' : '添加'}
                      </button>
                    </article>
                  )
                })}
                {!siteList.length && (
                  <div className="ad-empty">
                    <p>没有找到相关网址</p>
                    <button type="button" className="ad-empty-btn" onClick={focusCustom}>
                      去自定义图标添加
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'custom' && (
            <div className="ad-panel ad-c-panel">
              <div className="ad-c-head">
                <h3>{customTitle}</h3>
                <p>{editing ? '修改面板图标的内容与样式' : '自定义面板图标内容'}</p>
              </div>

              <div className="ad-c-card">
                <label className="ad-field">
                  <span className="ad-field-label">网址</span>
                  <span className="ad-input ad-input-url">
                    <Link />
                    <input
                      ref={urlInputRef}
                      value={url}
                      onChange={(event) => setUrl(event.target.value)}
                      placeholder="https://"
                      spellCheck={false}
                    />
                    <button type="button" className="ad-fetch-btn" onClick={handleFetchIcon} disabled={fetching}>
                      {fetching ? '获取中…' : '获取图标'}
                    </button>
                  </span>
                </label>
                <label className="ad-field">
                  <span className="ad-field-label">名称</span>
                  <span className="ad-input">
                    <span className="ad-t-prefix">T</span>
                    <input
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      maxLength={20}
                      placeholder="网站名称"
                    />
                  </span>
                </label>
              </div>

              <div className="ad-c-card">
                <div className="ad-tiles">
                  <button
                    type="button"
                    className={`ad-tile ${icon.type === 'auto' ? 'is-active' : ''}`}
                    onClick={() => setIcon({ ...EMPTY_ICON })}
                  >
                    <span className="ad-tile-preview">
                      <span className="ad-tile-box ad-tile-auto">
                        {url.trim() ? (
                          <BookmarkIcon
                            key={iconSignature(EMPTY_ICON, url.trim())}
                            item={{ name, url: url.trim(), icon: EMPTY_ICON }}
                          />
                        ) : (
                          <Globe />
                        )}
                      </span>
                      {icon.type === 'auto' && (
                        <span className="ad-tile-check">
                          <Check />
                        </span>
                      )}
                    </span>
                    <span className="ad-tile-label">站点图标</span>
                  </button>
                  <button
                    type="button"
                    className={`ad-tile ${icon.type === 'letter' ? 'is-active' : ''}`}
                    onClick={() => changeIconType('letter')}
                  >
                    <span className="ad-tile-preview">
                      <span
                        className="ad-tile-box ad-tile-letter"
                        style={icon.type === 'letter' ? { background: icon.color || autoGradient } : undefined}
                      >
                        {icon.type === 'letter' ? letterPreview : derivedLetter}
                      </span>
                      {icon.type === 'letter' && (
                        <span className="ad-tile-check">
                          <Check />
                        </span>
                      )}
                    </span>
                    <span className="ad-tile-label">文字图标</span>
                  </button>
                  <button
                    type="button"
                    className={`ad-tile ${icon.type === 'emoji' ? 'is-active' : ''}`}
                    onClick={() => changeIconType('emoji')}
                  >
                    <span className="ad-tile-preview">
                      <span
                        className="ad-tile-box ad-tile-emoji"
                        style={
                          icon.type === 'emoji' && icon.color ? { background: icon.color } : undefined
                        }
                      >
                        {icon.type === 'emoji' && icon.value ? icon.value : '😀'}
                      </span>
                      {icon.type === 'emoji' && (
                        <span className="ad-tile-check">
                          <Check />
                        </span>
                      )}
                    </span>
                    <span className="ad-tile-label">表情图标</span>
                  </button>
                  <button
                    type="button"
                    className={`ad-tile ${icon.type === 'image' ? 'is-active' : ''}`}
                    onClick={() => fileRef.current?.click()}
                  >
                    <span className="ad-tile-preview">
                      <span className="ad-tile-box ad-tile-upload">
                        {icon.type === 'image' && iconPreviewUrl ? <img src={iconPreviewUrl} alt="" /> : <Plus />}
                      </span>
                      {icon.type === 'image' && icon.value && (
                        <span className="ad-tile-check">
                          <Check />
                        </span>
                      )}
                    </span>
                    <span className="ad-tile-label">上传</span>
                  </button>
                </div>

                {icon.type === 'letter' && (
                  <>
                    <label className="ad-field">
                      <span className="ad-field-label">图标文字</span>
                      <span className="ad-input">
                        <span className="ad-t-prefix">T</span>
                        <input
                          value={icon.value}
                          maxLength={2}
                          placeholder={derivedLetter}
                          onChange={(event) =>
                            setIcon((prev) => ({ ...prev, type: 'letter', value: event.target.value }))
                          }
                        />
                      </span>
                    </label>
                    <div className="ad-field">
                      <span className="ad-field-label">图标颜色</span>
                      <IconColorsRow
                        value={icon.color}
                        autoStyle={autoGradient}
                        autoLabel="自动配色"
                        onChange={(color) => setIcon((prev) => ({ ...prev, color }))}
                      />
                    </div>
                  </>
                )}

                {icon.type === 'emoji' && (
                  <>
                    <label className="ad-field">
                      <span className="ad-field-label">表情</span>
                      <span className="ad-input">
                        <input
                          value={icon.value}
                          maxLength={4}
                          placeholder="输入或粘贴一个 Emoji"
                          onChange={(event) =>
                            setIcon((prev) => ({ ...prev, type: 'emoji', value: event.target.value }))
                          }
                        />
                      </span>
                    </label>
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
                    <div className="ad-field">
                      <span className="ad-field-label">图标颜色</span>
                      <IconColorsRow
                        value={icon.color}
                        autoStyle="rgba(255, 255, 255, 0.92)"
                        autoLabel="默认底色"
                        onChange={(color) => setIcon((prev) => ({ ...prev, color }))}
                      />
                    </div>
                  </>
                )}

                {icon.type === 'image' && (
                  <div className="ad-upload-panel">
                    <button type="button" className="setting-btn" onClick={() => fileRef.current?.click()}>
                      <Upload /> {icon.value ? '重新上传图标' : '上传图标图片'}
                    </button>
                    {icon.value && (
                      <button
                        type="button"
                        className="ad-link-btn"
                        onClick={() => setIcon({ type: 'image', value: '', color: '' })}
                      >
                        清除图片
                      </button>
                    )}
                    <small className="ad-upload-tip">建议使用正方形图片，会自动压缩后保存在本机 IndexedDB。</small>
                  </div>
                )}

                {icon.type === 'auto' && (
                  <p className="ad-auto-tip">
                    将使用「{url.trim() || '站点'}」的站点图标，加载失败时自动回退为文字图标。
                  </p>
                )}

                <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleIconUpload} />
              </div>

              <div className="ad-c-actions">
                <button type="button" className="ad-btn-primary" disabled={saving} onClick={() => handleSaveCustom(false)}>
                  保存
                </button>
                {!editing && (
                  <button type="button" className="ad-btn-ghost" disabled={saving} onClick={() => handleSaveCustom(true)}>
                    保存并继续
                  </button>
                )}
                {editing && (
                  <button type="button" className="ad-btn-plain" onClick={onClose}>
                    取消
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}