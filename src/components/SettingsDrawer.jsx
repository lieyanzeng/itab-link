import { useEffect, useMemo, useRef, useState } from 'react'
import { App, Button, Drawer, Input, Popconfirm, Segmented, Select, Slider, Switch, Tag } from 'antd'
import {
  ApiOutlined,
  AppstoreAddOutlined,
  AppstoreOutlined,
  BgColorsOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  CloudDownloadOutlined,
  CloudSyncOutlined,
  CloudUploadOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  InfoCircleOutlined,
  LayoutOutlined,
  PictureOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import pkg from '../../package.json'
import {
  BOOKMARK_SHAPES,
  CLOCK_COLORS,
  CLOCK_FONTS,
  CLOCK_SIZE,
  ICON_NAME_COLORS,
  ICON_STYLE_DEFAULTS,
  ICON_STYLE_RANGES,
  SEARCH_BAR_HEIGHT,
  SEARCH_BAR_OPACITY,
  SEARCH_BAR_RADIUS,
  SEARCH_ENGINES,
  SOLID_COLORS,
  THEME_COLORS,
  WALLPAPERS,
  resolveIconStyle,
  resolveSearchBar,
} from '../config/defaults'
import { DYNAMIC_WALLPAPERS } from '../config/wallpapers'
import { WIDGETS } from '../config/widgets'
import { useConfig } from '../store/ConfigContext'
import {
  backupToWebdav,
  copyText,
  downloadConfig,
  makeSyncCode,
  parseSyncCode,
  probeWebdav,
  readConfigFile,
  restoreFromWebdav,
  storageUsage,
} from '../utils/sync'
import { readImageAsDataUrl, resolveWallpaperImageUrl } from '../utils/image'
import AboutSection from './AboutSection'
import GroupSidebarSettings from './GroupSidebarSettings'
import { normalizeThemeColor, resolveIsDark, useSystemDark } from '../utils/theme'
import { getActiveGroup, patchGroup } from '../utils/groups'
import {
  ENGINE_COLORS,
  createEngineKey,
  isBuiltinEngine,
  normalizeCustomEngines,
  resolveEngine,
  sanitizeEngine,
  validateEngineDraft,
} from '../utils/searchEngines'

/** 外观卡片里的迷你预览：时间 + 搜索条 + 两排收藏图标，纯装饰不参与交互 */
function AppearancePreview({ variant }) {
  return (
    <span className={`appearance-preview is-${variant}`} aria-hidden="true">
      <span className="appearance-clock">11:32</span>
      <span className="appearance-bar" />
      <span className="appearance-grid">
        {Array.from({ length: 12 }).map((_, index) => (
          <i key={index} />
        ))}
      </span>
    </span>
  )
}

export default function SettingsDrawer({ open, tab, onTabChange, onClose, onOpenWallpaperLibrary }) {
  const { config, patchConfig, update, replaceConfig, resetConfig, storageError } = useConfig()
  const { message } = App.useApp()
  const systemDark = useSystemDark()
  const isDark = resolveIsDark(config.theme, config.followSystem, systemDark)
  const themeColor = normalizeThemeColor(config.themeColor)
  const activeTheme = isDark ? 'dark' : 'light'
  const isPresetColor = THEME_COLORS.includes(themeColor)
  const imageRef = useRef(null)
  const fileRef = useRef(null)
  const [imageUrlDraft, setImageUrlDraft] = useState('')
  const [syncCode, setSyncCode] = useState('')
  const [importCode, setImportCode] = useState('')
  const [usage, setUsage] = useState('—')
  const [webdavBusy, setWebdavBusy] = useState('')
  const [engineDraft, setEngineDraft] = useState(null)

  useEffect(() => {
    if (open) setUsage(storageUsage())
  }, [open, config])

  const wallpaper = config.wallpaper || {}
  const bookmarkStyle = config.bookmarkStyle || {}
  const clock = config.clock || {}
  const iconStyle = resolveIconStyle(config.iconStyle)
  const searchBar = resolveSearchBar(config.search)
  const webdav = config.webdav || {}
  const activeGroup = getActiveGroup(config)
  const customEngines = useMemo(() => normalizeCustomEngines(config.search.customEngines), [config.search.customEngines])
  const engines = useMemo(() => [...SEARCH_ENGINES, ...customEngines], [customEngines])
  const activeEngine = resolveEngine(engines, config.search.engine)
  const previewStyle = useMemo(() => {
    if ((wallpaper.type === 'image' || wallpaper.type === 'bing') && wallpaper.image) {
      return { backgroundImage: `url("${resolveWallpaperImageUrl(wallpaper.image)}")` }
    }
    if (wallpaper.type === 'color') return { backgroundColor: wallpaper.color || '#0b0d12' }
    if (wallpaper.type === 'dynamic') {
      const preset = DYNAMIC_WALLPAPERS.find((item) => item.key === wallpaper.presetKey) || DYNAMIC_WALLPAPERS[0]
      return { backgroundImage: preset.css }
    }
    const preset = WALLPAPERS.find((item) => item.key === wallpaper.presetKey) || WALLPAPERS[0]
    return { backgroundImage: preset.css }
  }, [wallpaper])

  const wallpaperSummary = useMemo(() => {
    if (wallpaper.type === 'image') return wallpaper.image?.startsWith('data:') ? '本地上传图片' : '在线图片'
    if (wallpaper.type === 'bing') return '必应每日壁纸'
    if (wallpaper.type === 'dynamic') {
      const preset = DYNAMIC_WALLPAPERS.find((item) => item.key === wallpaper.presetKey) || DYNAMIC_WALLPAPERS[0]
      return `动态壁纸 · ${preset.name}`
    }
    if (wallpaper.type === 'color') return '纯色'
    return '内置渐变'
  }, [wallpaper])

  const handleUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      message.error('请选择图片文件')
      return
    }
    try {
      const dataUrl = await readImageAsDataUrl(file)
      patchConfig({ wallpaper: { type: 'image', image: dataUrl } })
      message.success('壁纸已更新')
    } catch (error) {
      message.error(error.message || '图片处理失败')
    }
  }

  const handleImageUrl = () => {
    const rawUrl = imageUrlDraft.trim()
    if (!/^https?:\/\//i.test(rawUrl)) {
      message.warning('请输入完整的图片地址（以 http 开头）')
      return
    }
    const url = resolveWallpaperImageUrl(rawUrl)
    patchConfig({ wallpaper: { type: 'image', image: url } })
    setImageUrlDraft('')
    message.success(url !== rawUrl ? '壁纸已更新（已自动改用高清图）' : '壁纸已更新')
  }

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const data = await readConfigFile(file)
      replaceConfig(data)
      message.success('配置已导入')
    } catch (error) {
      message.error(error.message || '导入失败')
    }
  }

  const handleGenerateCode = async () => {
    const code = makeSyncCode(config)
    setSyncCode(code)
    try {
      await copyText(code)
      message.success('同步码已生成并复制')
    } catch (error) {
      message.info('同步码已生成，请手动复制')
    }
  }

  const handleApplyCode = () => {
    if (!importCode.trim()) {
      message.warning('请先粘贴同步码')
      return
    }
    try {
      const data = parseSyncCode(importCode)
      replaceConfig(data)
      setImportCode('')
      message.success('同步完成，配置已应用')
    } catch (error) {
      message.error(error.message || '同步码无效')
    }
  }

  const formatBackupTime = (value) => {
    if (!value) return '从未备份'
    return new Date(value).toLocaleString('zh-CN', { hour12: false })
  }

  const webdavReady = Boolean(webdav.url?.trim() && webdav.username?.trim() && webdav.password)

  const guardWebdav = () => {
    if (!webdavReady) {
      message.warning('请先填写 WebDAV 服务器地址、账号与授权码')
      return false
    }
    return true
  }

  const handleWebdavProbe = async () => {
    if (!guardWebdav()) return
    setWebdavBusy('probe')
    const result = await probeWebdav(webdav)
    setWebdavBusy('')
    if (result.ok) message.success(result.detail)
    else message.error(result.detail)
  }

  const handleWebdavBackup = async () => {
    if (!guardWebdav()) return
    setWebdavBusy('backup')
    try {
      const savedAt = await backupToWebdav(config)
      patchConfig({ webdav: { lastBackupAt: savedAt } })
      message.success('配置已备份到 WebDAV')
    } catch (error) {
      message.error(error.message || '备份失败')
    } finally {
      setWebdavBusy('')
    }
  }

  const handleWebdavRestore = async () => {
    if (!guardWebdav()) return
    setWebdavBusy('restore')
    try {
      const data = await restoreFromWebdav(webdav)
      const cloudHasCredentials = Boolean(data.webdav?.password)
      replaceConfig(data)
      // 云端备份早于 WebDAV 功能时不带授权码，保留本机已填写的账号信息
      if (!cloudHasCredentials && webdavReady) patchConfig({ webdav })
      message.success('已从 WebDAV 恢复配置')
    } catch (error) {
      message.error(error.message || '恢复失败')
    } finally {
      setWebdavBusy('')
    }
  }

  const openEngineAdd = () => {
    setEngineDraft({
      key: '',
      name: '',
      short: '',
      color: ENGINE_COLORS[customEngines.length % ENGINE_COLORS.length],
      url: '',
    })
  }

  const openEngineEdit = (engine) => {
    setEngineDraft({ key: engine.key, name: engine.name, short: engine.short, color: engine.color, url: engine.url })
  }

  const saveEngine = () => {
    if (!engineDraft) return
    const error = validateEngineDraft(engineDraft, engines, engineDraft.key)
    if (error) {
      message.warning(error)
      return
    }
    const editing = Boolean(engineDraft.key)
    const nextEngine = sanitizeEngine({ ...engineDraft, key: engineDraft.key || createEngineKey() })
    update((current) => {
      const list = normalizeCustomEngines(current.search.customEngines)
      const nextList = editing
        ? list.map((item) => (item.key === nextEngine.key ? nextEngine : item))
        : [...list, nextEngine]
      return { ...current, search: { ...current.search, customEngines: nextList } }
    })
    setEngineDraft(null)
    message.success(editing ? `已更新「${nextEngine.name}」` : `已添加「${nextEngine.name}」`)
  }

  const removeEngine = (engine) => {
    const wasActive = config.search.engine === engine.key
    update((current) => {
      const nextList = normalizeCustomEngines(current.search.customEngines).filter((item) => item.key !== engine.key)
      const nextSearch = { ...current.search, customEngines: nextList }
      // 删除正在使用的引擎时回退到默认内置引擎，避免搜索条找不到引擎
      if (current.search.engine === engine.key) nextSearch.engine = SEARCH_ENGINES[0].key
      return { ...current, search: nextSearch }
    })
    if (engineDraft?.key === engine.key) setEngineDraft(null)
    message.success(wasActive ? `已删除「${engine.name}」，默认引擎已切回${SEARCH_ENGINES[0].name}` : `已删除「${engine.name}」`)
  }

  const appearance = (
    <div className="settings-section">
      <div className="setting-block appearance-block">
        <div className="setting-head">
          <span>深浅色</span>
        </div>
        <div className="appearance-options" role="group" aria-label="外观深浅色">
          {[
            { value: 'light', label: '浅色' },
            { value: 'dark', label: '深色' },
          ].map((item) => (
            <button
              type="button"
              key={item.value}
              className={`appearance-option ${activeTheme === item.value ? 'is-active' : ''}`}
              aria-pressed={activeTheme === item.value}
              // 手动点选卡片即指定深浅色，同时关闭「跟随系统」
              onClick={() => patchConfig({ theme: item.value, followSystem: false })}
            >
              <AppearancePreview variant={item.value} />
              <span className="appearance-label">{item.label}</span>
            </button>
          ))}
        </div>
        <div className="appearance-follow">
          <span>跟随系统</span>
          <Switch
            size="small"
            checked={Boolean(config.followSystem)}
            onChange={(checked) => patchConfig({ followSystem: checked })}
          />
        </div>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>主题色</span>
          <small>{themeColor.toUpperCase()}</small>
        </div>
        <div className="theme-colors" role="group" aria-label="主题色">
          {THEME_COLORS.map((color) => {
            const active = themeColor === color
            return (
              <button
                type="button"
                key={color}
                className={`theme-color-dot ${active ? 'is-active' : ''}`}
                style={{ '--dot-color': color }}
                aria-label={`主题色 ${color}`}
                aria-pressed={active}
                onClick={() => patchConfig({ themeColor: color })}
              />
            )
          })}
          <label
            className={`theme-color-custom ${isPresetColor ? '' : 'is-active'}`}
            style={{ '--dot-color': themeColor }}
            title="自定义主题色"
          >
            <span className="theme-color-ring" aria-hidden="true" />
            <input
              type="color"
              value={themeColor}
              aria-label="自定义主题色"
              onChange={(event) => patchConfig({ themeColor: event.target.value })}
            />
          </label>
        </div>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>壁纸预览</span>
          <small>{wallpaperSummary}</small>
        </div>
        <div className="wallpaper-preview" style={previewStyle} />
        <Button
          type="primary"
          block
          icon={<PictureOutlined />}
          className="wallpaper-change-btn"
          onClick={onOpenWallpaperLibrary}
        >
          更换壁纸
        </Button>
        <small className="setting-tip">打开壁纸库：必应每日壁纸、动态壁纸、Wallhaven、Deepin、纯色与我的收藏。</small>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>壁纸来源</span>
        </div>
        <Segmented
          block
          value={wallpaper.type}
          onChange={(value) => patchConfig({ wallpaper: { type: value } })}
          options={[
            { label: '渐变', value: 'preset' },
            { label: '纯色', value: 'color' },
            { label: '图片', value: 'image' },
          ]}
        />

        {wallpaper.type === 'preset' && (
          <div className="wallpaper-grid">
            {WALLPAPERS.map((item) => (
              <button
                type="button"
                key={item.key}
                className={`wallpaper-thumb ${wallpaper.presetKey === item.key ? 'is-active' : ''}`}
                style={{ backgroundImage: item.css }}
                onClick={() => patchConfig({ wallpaper: { type: 'preset', presetKey: item.key } })}
              >
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        )}

        {wallpaper.type === 'color' && (
          <div className="color-row">
            {SOLID_COLORS.map((color) => (
              <button
                type="button"
                key={color}
                className={`color-dot ${wallpaper.color === color ? 'is-active' : ''}`}
                style={{ background: color }}
                aria-label={color}
                onClick={() => patchConfig({ wallpaper: { type: 'color', color } })}
              />
            ))}
            <label className="color-custom">
              自定义
              <input
                type="color"
                value={wallpaper.color || '#0b0d12'}
                onChange={(event) => patchConfig({ wallpaper: { type: 'color', color: event.target.value } })}
              />
            </label>
          </div>
        )}

        {wallpaper.type === 'image' && (
          <div className="image-source">
            <button type="button" className="setting-btn" onClick={() => imageRef.current?.click()}>
              <PictureOutlined /> 上传本地图片
            </button>
            <div className="image-url">
              <Input
                placeholder="或粘贴在线图片地址"
                value={imageUrlDraft}
                onChange={(event) => setImageUrlDraft(event.target.value)}
                onPressEnter={handleImageUrl}
              />
              <Button onClick={handleImageUrl}>应用</Button>
            </div>
            <small className="setting-tip">图片会压缩后保存在本地，建议尺寸 1920×1080；粘贴 Bing 壁纸链接会自动切换为高清图。</small>
            <input ref={imageRef} type="file" accept="image/*" hidden onChange={handleUpload} />
          </div>
        )}
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>壁纸遮罩</span>
          <small>{wallpaper.dim ?? 30}%</small>
        </div>
        <Slider
          min={0}
          max={90}
          value={wallpaper.dim ?? 30}
          onChange={(value) => patchConfig({ wallpaper: { dim: value } })}
          tooltip={{ open: false }}
        />
        <div className="setting-head">
          <span>壁纸模糊</span>
          <small>{wallpaper.blur ?? 0}px</small>
        </div>
        <Slider
          min={0}
          max={24}
          value={wallpaper.blur ?? 0}
          onChange={(value) => patchConfig({ wallpaper: { blur: value } })}
          tooltip={{ open: false }}
        />
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>收藏图标</span>
          <small>作用于网页收藏</small>
        </div>
        <Segmented
          block
          value={bookmarkStyle.shape || 'soft'}
          onChange={(value) => patchConfig({ bookmarkStyle: { shape: value } })}
          options={BOOKMARK_SHAPES}
        />
        <small className="setting-tip">每个收藏还能单独设置图标：自动抓取、上传图片、Emoji 或文字。</small>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>页脚信息</span>
          <small>底部版权与数据提示</small>
        </div>
        <div className="switch-list">
          <div className="switch-row">
            <div>
              <strong>显示页脚</strong>
              <small>关闭后页面更简洁</small>
            </div>
            <Switch
              size="small"
              checked={config.showFooter !== false}
              onChange={(checked) => patchConfig({ showFooter: checked })}
            />
          </div>
        </div>
      </div>
    </div>
  )

  const resetIconLayout = () => {
    update((current) => {
      const group = getActiveGroup(current)
      if (!group) return current
      return patchGroup(current, group.id, {
        layout: {
          order: [],
          sizes: Object.fromEntries(WIDGETS.map((item) => [item.key, item.layout])),
          icons: group.layout?.icons || {},
        },
      })
    })
    message.success('已重置图标布局')
  }

  const iconMaxWidthRange = iconStyle.maxWidthUnit === '%' ? ICON_STYLE_RANGES.maxWidthPercent : ICON_STYLE_RANGES.maxWidthPx
  const iconMaxWidthValue = iconStyle.maxWidthUnit === '%' ? iconStyle.maxWidthPercent : iconStyle.maxWidthPx

  const iconSection = (
    <div className="settings-section">
      <div className="setting-block">
        <div className="setting-head">
          <span>图标形状</span>
          <small>作用于面板图标</small>
        </div>
        <div className="icon-shape-options" role="group" aria-label="图标形状">
          {[
            { value: 'default', label: '默认' },
            { value: 'circle', label: '圆形' },
          ].map((item) => {
            const active = iconStyle.shape === item.value
            return (
              <button
                type="button"
                key={item.value}
                className={`icon-shape-option ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onClick={() => patchConfig({ iconStyle: { shape: item.value } })}
              >
                <span className={`icon-shape-tile is-${item.value}`}>
                  <i />
                </span>
                <span className="appearance-label">{item.label}</span>
              </button>
            )
          })}
        </div>
        <div className="setting-head">
          <span>图标大小</span>
          <small>{iconStyle.size} px</small>
        </div>
        <Slider
          min={ICON_STYLE_RANGES.size.min}
          max={ICON_STYLE_RANGES.size.max}
          step={ICON_STYLE_RANGES.size.step}
          value={iconStyle.size}
          onChange={(value) => patchConfig({ iconStyle: { size: value } })}
          tooltip={{ open: false }}
        />
        <div className="setting-head">
          <span>图标圆角</span>
          <small>{iconStyle.shape === 'circle' ? '圆形' : `${iconStyle.radius} px`}</small>
        </div>
        <Slider
          min={ICON_STYLE_RANGES.radius.min}
          max={ICON_STYLE_RANGES.radius.max}
          step={ICON_STYLE_RANGES.radius.step}
          value={iconStyle.radius}
          disabled={iconStyle.shape === 'circle'}
          onChange={(value) => patchConfig({ iconStyle: { radius: value } })}
          tooltip={{ open: false }}
        />
        <div className="setting-head">
          <span>不透明度</span>
          <small>{iconStyle.opacity.toFixed(2)}</small>
        </div>
        <Slider
          min={ICON_STYLE_RANGES.opacity.min}
          max={ICON_STYLE_RANGES.opacity.max}
          step={ICON_STYLE_RANGES.opacity.step}
          value={iconStyle.opacity}
          onChange={(value) => patchConfig({ iconStyle: { opacity: value } })}
          tooltip={{ open: false }}
        />
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>间距</span>
          <span className="setting-head-toggle">
            <small>同步</small>
            <Switch
              size="small"
              checked={iconStyle.gapSync}
              onChange={(checked) => patchConfig({ iconStyle: { gapSync: checked } })}
            />
          </span>
        </div>
        <div className="setting-head">
          <span>图标间距</span>
          <small>{iconStyle.gap} px</small>
        </div>
        <Slider
          min={ICON_STYLE_RANGES.gap.min}
          max={ICON_STYLE_RANGES.gap.max}
          step={ICON_STYLE_RANGES.gap.step}
          value={iconStyle.gap}
          onChange={(value) => patchConfig({ iconStyle: { gap: value } })}
          tooltip={{ open: false }}
        />
        <small className="setting-tip">同步开启时横向与纵向间距保持一致；关闭后纵向沿用默认间距。</small>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>名称</span>
          <small>图标下方文字</small>
        </div>
        <div className="switch-list">
          <div className="switch-row">
            <div>
              <strong>图标名称</strong>
              <small>关闭后仅显示图标</small>
            </div>
            <Switch
              size="small"
              checked={iconStyle.showName}
              onChange={(checked) => patchConfig({ iconStyle: { showName: checked } })}
            />
          </div>
        </div>
        <div className="setting-head">
          <span>文字大小</span>
          <small>{iconStyle.nameSize} px</small>
        </div>
        <Slider
          min={ICON_STYLE_RANGES.nameSize.min}
          max={ICON_STYLE_RANGES.nameSize.max}
          step={ICON_STYLE_RANGES.nameSize.step}
          value={iconStyle.nameSize}
          disabled={!iconStyle.showName}
          onChange={(value) => patchConfig({ iconStyle: { nameSize: value } })}
          tooltip={{ open: false }}
        />
        <div className="setting-head">
          <span>名称颜色</span>
          <small>{iconStyle.nameColor ? iconStyle.nameColor.toUpperCase() : '跟随主题'}</small>
        </div>
        <div className="color-row">
          {ICON_NAME_COLORS.map((color) => (
            <button
              type="button"
              key={color}
              className={`color-dot ${iconStyle.nameColor === color ? 'is-active' : ''}`}
              style={{ background: color }}
              aria-label={`名称颜色 ${color}`}
              onClick={() => patchConfig({ iconStyle: { nameColor: color } })}
            />
          ))}
          <label className={`color-custom ${iconStyle.nameColor && !ICON_NAME_COLORS.includes(iconStyle.nameColor) ? 'is-active' : ''}`}>
            自定义
            <input
              type="color"
              value={iconStyle.nameColor || '#ffffff'}
              onChange={(event) => patchConfig({ iconStyle: { nameColor: event.target.value } })}
            />
          </label>
        </div>
        {iconStyle.nameColor && (
          <Button size="small" onClick={() => patchConfig({ iconStyle: { nameColor: '' } })}>
            恢复跟随主题
          </Button>
        )}
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>图标最大宽度</span>
          <small>
            {iconMaxWidthValue} {iconStyle.maxWidthUnit}
          </small>
        </div>
        <div className="setting-inline">
          <span>单位</span>
          <span className="setting-inline-toggle">
            <small className={iconStyle.maxWidthUnit === 'px' ? 'is-active' : ''}>px</small>
            <Switch
              size="small"
              checked={iconStyle.maxWidthUnit === 'px'}
              onChange={(checked) => patchConfig({ iconStyle: { maxWidthUnit: checked ? 'px' : '%' } })}
            />
            <small className={iconStyle.maxWidthUnit === '%' ? 'is-active' : ''}>%</small>
          </span>
        </div>
        <Slider
          min={iconMaxWidthRange.min}
          max={iconMaxWidthRange.max}
          step={iconMaxWidthRange.step}
          value={iconMaxWidthValue}
          onChange={(value) =>
            patchConfig({
              iconStyle: iconStyle.maxWidthUnit === '%' ? { maxWidthPercent: value } : { maxWidthPx: value },
            })
          }
          tooltip={{ open: false }}
        />
      </div>

      <Popconfirm
        title="重置图标布局？"
        description="恢复当前分组的默认排列与卡片尺寸，已添加的图标会保留"
        okText="重置"
        cancelText="取消"
        onConfirm={resetIconLayout}
      >
        <Button danger block>
          重置图标布局
        </Button>
      </Popconfirm>
    </div>
  )

  const searchSection = (
    <div className="settings-section">
      <div className="setting-block">
        <div className="setting-head">
          <span>搜索栏外观</span>
          <small>显示 · 高度 · 圆角 · 透明度</small>
        </div>
        <div className="switch-list">
          <div className="switch-row">
            <div>
              <strong>显示搜索栏</strong>
              <small>关闭后隐藏首页搜索栏</small>
            </div>
            <Switch
              size="small"
              checked={searchBar.show}
              onChange={(checked) => patchConfig({ search: { showBar: checked } })}
            />
          </div>
        </div>
        <div className="setting-head">
          <span>搜索栏高度</span>
          <small>{searchBar.height} px</small>
        </div>
        <Slider
          min={SEARCH_BAR_HEIGHT.min}
          max={SEARCH_BAR_HEIGHT.max}
          step={SEARCH_BAR_HEIGHT.step}
          value={searchBar.height}
          onChange={(value) => patchConfig({ search: { barHeight: value } })}
          tooltip={{ open: false }}
        />
        <div className="setting-head">
          <span>搜索栏圆角</span>
          <small>{searchBar.radius} px</small>
        </div>
        <Slider
          min={SEARCH_BAR_RADIUS.min}
          max={SEARCH_BAR_RADIUS.max}
          step={SEARCH_BAR_RADIUS.step}
          value={searchBar.radius}
          onChange={(value) => patchConfig({ search: { barRadius: value } })}
          tooltip={{ open: false }}
        />
        <div className="setting-head">
          <span>搜索栏透明</span>
          <small>{searchBar.opacity.toFixed(2)}</small>
        </div>
        <Slider
          min={SEARCH_BAR_OPACITY.min}
          max={SEARCH_BAR_OPACITY.max}
          step={SEARCH_BAR_OPACITY.step}
          value={searchBar.opacity}
          onChange={(value) => patchConfig({ search: { barOpacity: value } })}
          tooltip={{ open: false }}
        />
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>默认搜索引擎</span>
          <small>回车即用</small>
        </div>
        <Select
          style={{ width: '100%' }}
          value={activeEngine.key}
          onChange={(value) => patchConfig({ search: { engine: value } })}
          options={engines.map((item) => ({
            value: item.key,
            label: isBuiltinEngine(item.key) ? item.name : `${item.name}（自定义）`,
          }))}
        />
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>搜索引擎管理</span>
          <small>
            内置 {SEARCH_ENGINES.length} 个 · 自定义 {customEngines.length} 个
          </small>
        </div>
        {customEngines.length ? (
          <div className="engine-list">
            {customEngines.map((item) => (
              <div className="engine-row" key={item.key}>
                <span className="engine-badge" style={{ background: item.color }}>
                  {item.short}
                </span>
                <span className="engine-info">
                  <strong>
                    {item.name}
                    {activeEngine.key === item.key && <em className="engine-tag is-current">当前</em>}
                  </strong>
                  <small title={item.url}>{item.url}</small>
                </span>
                <span className="engine-actions">
                  <Button
                    size="small"
                    type="text"
                    icon={<EditOutlined />}
                    onClick={() => openEngineEdit(item)}
                    aria-label={`编辑 ${item.name}`}
                  />
                  <Popconfirm
                    title={`删除「${item.name}」？`}
                    description="删除后将从搜索条下拉列表中移除"
                    okText="删除"
                    cancelText="取消"
                    onConfirm={() => removeEngine(item)}
                  >
                    <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={`删除 ${item.name}`} />
                  </Popconfirm>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="setting-tip">还没有自定义搜索引擎，添加后可在搜索条左侧下拉菜单中随时切换。</p>
        )}

        {engineDraft ? (
          <div className="engine-form">
            <div className="engine-form-title">{engineDraft.key ? '编辑搜索引擎' : '添加搜索引擎'}</div>
            <div className="engine-form-row">
              <label>
                名称
                <Input
                  maxLength={12}
                  placeholder="例如 小红书"
                  value={engineDraft.name}
                  onChange={(event) => setEngineDraft((draft) => ({ ...draft, name: event.target.value }))}
                />
              </label>
              <label>
                图标文字
                <Input
                  maxLength={2}
                  placeholder="默认取首字"
                  value={engineDraft.short}
                  onChange={(event) => setEngineDraft((draft) => ({ ...draft, short: event.target.value }))}
                />
              </label>
            </div>
            <label className="engine-form-url">
              搜索地址
              <Input
                placeholder="https://example.com/search?q=%s"
                value={engineDraft.url}
                onChange={(event) => setEngineDraft((draft) => ({ ...draft, url: event.target.value }))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') saveEngine()
                }}
              />
            </label>
            <div className="engine-form-colors">
              {ENGINE_COLORS.map((color) => (
                <button
                  type="button"
                  key={color}
                  className={`color-dot ${engineDraft.color === color ? 'is-active' : ''}`}
                  style={{ background: color }}
                  aria-label={`图标颜色 ${color}`}
                  onClick={() => setEngineDraft((draft) => ({ ...draft, color }))}
                />
              ))}
              <label className="color-custom">
                自定义
                <input
                  type="color"
                  value={engineDraft.color}
                  onChange={(event) => setEngineDraft((draft) => ({ ...draft, color: event.target.value }))}
                />
              </label>
            </div>
            <p className="setting-tip">用 %s 代替搜索关键词，例如 https://www.bing.com/search?q=%s</p>
            <div className="sync-actions">
              <Button type="primary" size="small" icon={<CheckOutlined />} onClick={saveEngine}>
                保存
              </Button>
              <Button size="small" onClick={() => setEngineDraft(null)}>
                取消
              </Button>
            </div>
          </div>
        ) : (
          <Button icon={<PlusOutlined />} onClick={openEngineAdd}>
            添加搜索引擎
          </Button>
        )}
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>搜索历史</span>
          <small>{config.search.history?.length || 0} 条</small>
        </div>
        <div className="switch-list">
          <div className="switch-row">
            <div>
              <strong>记录搜索历史</strong>
              <small>关闭后不再记录和显示历史词</small>
            </div>
            <Switch
              size="small"
              checked={searchBar.showHistory}
              onChange={(checked) => patchConfig({ search: { showHistory: checked } })}
            />
          </div>
        </div>
        {config.search.history?.length ? (
          <div className="history-tags">
            {config.search.history.map((item) => (
              <Tag key={item} bordered={false}>
                {item}
              </Tag>
            ))}
          </div>
        ) : (
          <p className="setting-tip">暂无搜索历史。</p>
        )}
        <Button
          size="small"
          icon={<ReloadOutlined />}
          onClick={() => patchConfig({ search: { history: [] } })}
          disabled={!config.search.history?.length}
        >
          清空历史
        </Button>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>搜索提示</span>
        </div>
        <p className="setting-tip">
          输入关键词后回车，将跳转到对应引擎的搜索结果页；直接输入网址（如 github.com）会直达目标站点。
        </p>
      </div>
    </div>
  )

  const clockSection = (
    <div className="settings-section">
      <div className="setting-block clock-block">
        <div className="clock-panel-head">
          <span>显示时间</span>
          <Switch
            checked={clock.show !== false}
            onChange={(checked) => patchConfig({ clock: { show: checked } })}
          />
        </div>
        <div className={`clock-panel-body ${clock.show === false ? 'is-disabled' : ''}`}>
          <div className="clock-toggles" role="group" aria-label="时间显示内容">
            {[
              { key: 'showDate', label: '月日' },
              { key: 'showWeek', label: '周' },
              { key: 'showLunar', label: '农历' },
              { key: 'hour24', label: '24' },
              { key: 'showSeconds', label: '秒' },
              { key: 'bold', label: '粗体' },
            ].map((item) => {
              const active = item.key === 'bold' ? Boolean(clock.bold) : clock[item.key] !== false
              return (
                <button
                  type="button"
                  key={item.key}
                  className={`clock-toggle ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => patchConfig({ clock: { [item.key]: !active } })}
                >
                  {item.label}
                </button>
              )
            })}
          </div>

          <div className="clock-divider" />

          <div className="clock-row">
            <span className="clock-row-label">大小</span>
            <Slider
              className="clock-size-slider"
              min={CLOCK_SIZE.min}
              max={CLOCK_SIZE.max}
              step={CLOCK_SIZE.step}
              value={clock.size ?? CLOCK_SIZE.default}
              onChange={(value) => patchConfig({ clock: { size: value } })}
              tooltip={{ open: false }}
            />
            <span className="clock-row-value">{clock.size ?? CLOCK_SIZE.default} px</span>
          </div>

          <div className="clock-row">
            <span className="clock-row-label">字体</span>
            <Select
              className="clock-font-select"
              value={clock.font || 'system'}
              onChange={(value) => patchConfig({ clock: { font: value } })}
              options={CLOCK_FONTS.map((item) => ({ value: item.value, label: item.label }))}
            />
          </div>

          <div className="clock-color-field">
            <span className="clock-row-label">颜色</span>
            <div className="clock-colors" role="group" aria-label="时间颜色">
              <button
                type="button"
                className={`clock-color-dot clock-color-default ${!clock.color ? 'is-active' : ''}`}
                aria-label="跟随主题"
                aria-pressed={!clock.color}
                title="跟随主题"
                onClick={() => patchConfig({ clock: { color: '' } })}
              />
              {CLOCK_COLORS.map((color) => {
                const active = clock.color === color
                return (
                  <button
                    type="button"
                    key={color}
                    className={`clock-color-dot ${active ? 'is-active' : ''}`}
                    style={{ '--dot-color': color }}
                    aria-label={color}
                    aria-pressed={active}
                    title={color}
                    onClick={() => patchConfig({ clock: { color } })}
                  />
                )
              })}
              <label
                className={`clock-color-custom ${clock.color && !CLOCK_COLORS.includes(clock.color) ? 'is-active' : ''}`}
                title="自定义颜色"
              >
                <span className="clock-color-wheel" aria-hidden="true" />
                <input
                  type="color"
                  value={clock.color || '#f7f9fc'}
                  aria-label="自定义时间颜色"
                  onChange={(event) => patchConfig({ clock: { color: event.target.value } })}
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const widgetsSection = (
    <div className="settings-section">
      <div className="setting-block">
        <div className="setting-head">
          <span>小组件显隐</span>
          <small>
            {activeGroup ? `当前分组「${activeGroup.icon || '📁'} ${activeGroup.name}」 · ` : ''}
            关闭后立即生效 · 拖拽排序 · 右键改布局/图标/删除
          </small>
        </div>
        <div className="switch-list">
          {WIDGETS.map((item) => (
            <div className="switch-row" key={item.key}>
              <div>
                <strong>{item.name}</strong>
                <small>{item.desc}</small>
              </div>
              <Switch
                size="small"
                checked={activeGroup?.widgets?.[item.key] !== false}
                onChange={(checked) =>
                  update((current) => {
                    const group = getActiveGroup(current)
                    if (!group) return current
                    return patchGroup(current, group.id, { widgets: { [item.key]: checked } })
                  })
                }
              />
            </div>
          ))}
        </div>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>工作时段</span>
          <small>用于下班倒计时</small>
        </div>
        <div className="time-row">
          <label>
            上班
            <input
              type="time"
              value={config.work?.startTime || '09:00'}
              onChange={(event) => patchConfig({ work: { startTime: event.target.value } })}
            />
          </label>
          <label>
            下班
            <input
              type="time"
              value={config.work?.offTime || '18:00'}
              onChange={(event) => patchConfig({ work: { offTime: event.target.value } })}
            />
          </label>
        </div>
        <div className="time-row">
          <label>
            月薪
            <input
              type="number"
              min="0"
              step="500"
              value={config.work?.monthlySalary ?? 0}
              onChange={(event) => patchConfig({ work: { monthlySalary: Math.max(0, Number(event.target.value) || 0) } })}
            />
          </label>
          <label>
            发薪日
            <input
              type="number"
              min="1"
              max="31"
              value={config.work?.payday ?? 10}
              onChange={(event) =>
                patchConfig({ work: { payday: Math.min(31, Math.max(1, Math.round(Number(event.target.value) || 1))) } })
              }
            />
          </label>
        </div>
        <small className="setting-tip">月薪用于计算「今天赚了」（按当月工作日与每日工时折算），填 0 则不显示收入；发薪日用于计算发薪倒计时。</small>
      </div>
    </div>
  )

  const sidebarSection = (
    <div className="settings-section">
      <div className="setting-block">
        <div className="setting-head">
          <span>分组侧边栏配置</span>
          <small>位置 · 显隐 · 透明度 · 宽度</small>
        </div>
        <GroupSidebarSettings />
      </div>
    </div>
  )

  const dataSection = (
    <div className="settings-section">
      <div className="setting-block">
        <div className="setting-head">
          <span>跨平台数据同步</span>
          <small>设备 {config.meta?.deviceId || '—'}</small>
        </div>
        <p className="setting-tip">
          所有配置默认保存在本机浏览器。通过「导出文件」或「同步码」即可在另一台设备 / 浏览器中恢复同一套布局、壁纸与收藏。
        </p>
        <div className="sync-actions">
          <Button icon={<DownloadOutlined />} onClick={() => { downloadConfig(config); message.success('配置文件已导出') }}>
            导出配置文件
          </Button>
          <Button icon={<UploadOutlined />} onClick={() => fileRef.current?.click()}>
            导入配置文件
          </Button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={handleImportFile} />
        </div>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>生成同步码</span>
          <small>其他设备粘贴即可还原</small>
        </div>
        <Button type="primary" icon={<CloudSyncOutlined />} block onClick={handleGenerateCode}>
          生成并复制同步码
        </Button>
        {syncCode && (
          <div className="code-box">
            <Input.TextArea value={syncCode} readOnly autoSize={{ minRows: 2, maxRows: 4 }} />
            <div className="code-actions">
              <Button size="small" icon={<CopyOutlined />} onClick={async () => { await copyText(syncCode); message.success('已复制') }}>
                复制
              </Button>
              <Button size="small" onClick={() => setSyncCode('')}>收起</Button>
            </div>
          </div>
        )}
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>应用同步码</span>
        </div>
        <Input.TextArea
          value={importCode}
          onChange={(event) => setImportCode(event.target.value)}
          placeholder="粘贴 ITAB1- 开头的同步码"
          autoSize={{ minRows: 2, maxRows: 4 }}
        />
        <Button type="primary" ghost block style={{ marginTop: 10 }} onClick={handleApplyCode}>
          应用同步码
        </Button>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>WebDAV 云端备份</span>
          <small>上次备份：{formatBackupTime(webdav.lastBackupAt)}</small>
        </div>
        <p className="setting-tip">
          把配置备份到自己的 WebDAV 网盘，换设备一键恢复；授权码只保存在本机，导出文件与同步码不含它。
        </p>
        <div className="webdav-fields">
          <label>
            服务器地址
            <Input
              placeholder="https://your-dav-server.com/dav/"
              value={webdav.url || ''}
              onChange={(event) => patchConfig({ webdav: { url: event.target.value } })}
            />
          </label>
          <label>
            账号
            <Input
              placeholder="网盘登录账号"
              autoComplete="off"
              value={webdav.username || ''}
              onChange={(event) => patchConfig({ webdav: { username: event.target.value } })}
            />
          </label>
          <label>
            授权码 / 应用密码
            <Input.Password
              placeholder="在网盘安全设置里生成"
              autoComplete="new-password"
              value={webdav.password || ''}
              onChange={(event) => patchConfig({ webdav: { password: event.target.value } })}
            />
          </label>
        </div>
        <div className="sync-actions">
          <Button
            icon={<CloudUploadOutlined />}
            loading={webdavBusy === 'backup'}
            disabled={webdavBusy === 'restore' || webdavBusy === 'probe'}
            onClick={handleWebdavBackup}
          >
            上传备份
          </Button>
          <Popconfirm
            title="从 WebDAV 恢复？"
            description="云端备份会覆盖当前全部配置"
            okText="恢复"
            cancelText="取消"
            onConfirm={handleWebdavRestore}
          >
            <Button
              icon={<CloudDownloadOutlined />}
              loading={webdavBusy === 'restore'}
              disabled={webdavBusy === 'backup' || webdavBusy === 'probe'}
            >
              恢复配置
            </Button>
          </Popconfirm>
          <Button
            icon={<ApiOutlined />}
            loading={webdavBusy === 'probe'}
            disabled={webdavBusy === 'backup' || webdavBusy === 'restore'}
            onClick={handleWebdavProbe}
          >
            测试连接
          </Button>
        </div>
        <small className="setting-tip">坚果云等网盘不允许浏览器跨域直连（CORS），会提示无法连接；可改用 Alist 等支持跨域的 WebDAV，填好后先用「测试连接」验证。</small>
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <span>本机存储</span>
          <small>{usage}</small>
        </div>
        <p className="setting-tip">
          配置写入浏览器 localStorage，清除浏览器数据会同时清除这些设置，建议定期导出备份。
        </p>
        {storageError && <p className="setting-error">{storageError}</p>}
        <Popconfirm
          title="恢复默认设置？"
          description="收藏、壁纸与搜索历史都会被重置"
          okText="重置"
          cancelText="取消"
          onConfirm={() => { resetConfig(); message.success('已恢复默认设置') }}
        >
          <Button danger block>
            恢复默认设置
          </Button>
        </Popconfirm>
      </div>
    </div>
  )

  const tabs = [
    { key: 'wallpaper', label: '外观', desc: '深浅色、主题色、壁纸与收藏图标', icon: <BgColorsOutlined />, children: appearance },
    { key: 'icon', label: '图标', desc: '图标形状、大小、间距、名称与最大宽度', icon: <AppstoreAddOutlined />, children: iconSection },
    { key: 'clock', label: '时间', desc: '日期组成、时间制式与字体颜色', icon: <ClockCircleOutlined />, children: clockSection },
    { key: 'search', label: '搜索栏', desc: '搜索栏外观、默认引擎与搜索历史', icon: <SearchOutlined />, children: searchSection },
    { key: 'widgets', label: '小组件', desc: '当前分组的组件显隐与工作时段', icon: <AppstoreOutlined />, children: widgetsSection },
    { key: 'sidebar', label: '侧边栏', desc: '分组侧边栏的位置、显隐与外观', icon: <LayoutOutlined />, children: sidebarSection },
    { key: 'data', label: '同步', desc: '导入导出、同步码与 WebDAV 备份', icon: <CloudSyncOutlined />, children: dataSection },
    { key: 'about', label: '关于', desc: `版本: ${pkg.version}`, icon: <InfoCircleOutlined />, children: <AboutSection /> },
  ]
  const activeTab = tabs.find((item) => item.key === tab) || tabs[0]

  return (
    <Drawer
      placement="right"
      width="min(580px, 100vw)"
      open={open}
      onClose={onClose}
      closable={false}
      rootClassName={`settings-drawer ${isDark ? 'sd-dark' : 'sd-light'}`}
    >
      <div className="sd-shell">
        <aside className="sd-side">
          <div className="sd-brand">
            <span className="sd-brand-logo" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="sd-brand-text">
              <strong>iTab</strong>
              <small>个性化设置</small>
            </span>
          </div>
          <nav className="sd-nav" aria-label="设置分类">
            {tabs.map((item) => {
              const active = item.key === activeTab.key
              return (
                <button
                  type="button"
                  key={item.key}
                  className={`sd-nav-item ${active ? 'is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onTabChange(item.key)}
                >
                  <span className="sd-nav-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="sd-nav-label">{item.label}</span>
                </button>
              )
            })}
          </nav>
          <div className="sd-side-foot">更改即时生效</div>
        </aside>
        <section className="sd-main">
          <header className="sd-main-head">
            <div className="sd-main-title">
              <h2>{activeTab.label}</h2>
              <p>{activeTab.desc}</p>
            </div>
            <button type="button" className="sd-close" onClick={onClose} aria-label="关闭设置">
              <CloseOutlined />
            </button>
          </header>
          <div className="sd-content">{activeTab.children}</div>
        </section>
      </div>
    </Drawer>
  )
}
