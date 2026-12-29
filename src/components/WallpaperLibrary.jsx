import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { App, Modal, Slider } from 'antd'
import {
  Palette,
  Check,
  X,
  Minimize2,
  Maximize2,
  Globe,
  Heart,
  ImageIcon,
  RefreshCw,
  Settings,
  Zap,
  Upload,
} from 'lucide-react'
import { SOLID_COLORS, WALLPAPERS } from '../config/defaults'
import { DEEPIN_WALLPAPERS, DYNAMIC_WALLPAPERS } from '../config/wallpapers'
import { useConfig } from '../store/ConfigContext'
import { isAssetRef, saveImageAssetFromFile } from '../utils/assets'
import { resolveWallpaperImageUrl } from '../utils/image'
import { useAssetUrl } from '../utils/useAssetUrl'
import { fetchBingWallpapers, fetchWallhavenWallpapers } from '../services/wallpapers'
import '@/styles/WallpaperLibrary.css'

/** 左侧壁纸分类：图标与参考图（壁纸库）一致 */
const CATEGORIES = [
  { key: 'solid', label: '纯色', icon: <Palette /> },
  { key: 'official', label: '官方壁纸', icon: <ImageIcon /> },
  { key: 'bing', label: '必应壁纸', icon: <Globe /> },
  { key: 'dynamic', label: '动态壁纸', icon: <Zap /> },
  { key: 'wallhaven', label: 'Wallhaven', icon: <span className="wl-glyph">W</span> },
  { key: 'deepin', label: 'Deepin', icon: <span className="wl-glyph is-round">D</span> },
  { key: 'custom', label: '自定义壁纸', icon: <Upload /> },
  { key: 'favorites', label: '我的收藏', icon: <Heart /> },
]

const EMPTY_REMOTE = { items: [], loading: false, loaded: false, error: '', stale: false }

/** 收藏项 id 生成：按来源 + 原始 id，保证同一壁纸只收藏一次 */
const favoriteOfPreset = (item) => ({ id: `preset:${item.key}`, type: 'preset', presetKey: item.key, name: item.name, css: item.css })
const favoriteOfDynamic = (item) => ({ id: `dynamic:${item.key}`, type: 'dynamic', presetKey: item.key, name: item.name, css: item.css })
const favoriteOfBing = (item) => ({
  id: `bing:${item.id}`,
  type: 'bing',
  image: item.full,
  thumb: item.thumb,
  copyright: item.copyright,
  bingDate: item.date,
})
const favoriteOfImage = (item) => ({
  id: `${item.source}:${item.id}`,
  type: 'image',
  image: item.full,
  thumb: item.thumb,
  name: item.name || '',
})

/** 壁纸卡片：主体按钮负责应用，右上角心形负责收藏，选中时右上角显示对勾 */
function WallpaperCard({ active, favorited, onSelect, onFavorite, className = '', title = '', children }) {
  return (
    <div className={`wl-card${active ? ' is-active' : ''}${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className="wl-card-main"
        onClick={onSelect}
        aria-pressed={active}
        aria-label={title || '使用该壁纸'}
        title={title || undefined}
      >
        {children}
        {active && (
          <span className="wl-card-check" aria-hidden="true">
            <Check />
          </span>
        )}
      </button>
      {onFavorite && (
        <button
          type="button"
          className={`wl-card-heart${favorited ? ' is-fav' : ''}`}
          onClick={onFavorite}
          aria-label={favorited ? '取消收藏' : '收藏壁纸'}
          title={favorited ? '取消收藏' : '收藏'}
        >
          {favorited ? <Heart fill="currentColor" /> : <Heart />}
        </button>
      )}
    </div>
  )
}

/** 加载中的骨架卡片 */
function GridSkeleton({ count = 8 }) {
  return (
    <div className="wl-grid" aria-label="正在加载壁纸">
      {Array.from({ length: count }).map((_, index) => (
        <span className="wl-skeleton" key={index} />
      ))}
    </div>
  )
}

/**
 * 壁纸库弹窗（跟随页面深浅主题）：
 * 左侧分类栏（纯色 / 官方壁纸 / 必应壁纸 / 动态壁纸 / Wallhaven / Deepin / 自定义壁纸 / 我的收藏 / 参数设置），
 * 右侧缩略图网格；点击即刻应用壁纸，心形收藏写入 config.wallpaper.favorites。
 */
export default function WallpaperLibrary({ open, onClose }) {
  const { config, patchConfig } = useConfig()
  const { message } = App.useApp()
  const wallpaper = config.wallpaper || {}
  const favorites = useMemo(() => (Array.isArray(wallpaper.favorites) ? wallpaper.favorites : []), [wallpaper.favorites])
  const wallpaperImageUrl = useAssetUrl(
    wallpaper.type === 'image' || wallpaper.type === 'bing' ? wallpaper.image : '',
  )

  const [category, setCategory] = useState('bing')
  const [maximized, setMaximized] = useState(false)
  const [bing, setBing] = useState(EMPTY_REMOTE)
  const [wallhaven, setWallhaven] = useState({ ...EMPTY_REMOTE, page: 1 })
  const [urlDraft, setUrlDraft] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const loadBing = useCallback(async (force = false) => {
    setBing((prev) => ({ ...prev, loading: true, error: '' }))
    const result = await fetchBingWallpapers({ force })
    setBing({ items: result.items, loading: false, loaded: true, error: result.error, stale: result.stale })
  }, [])

  const loadWallhaven = useCallback(async (page = 1, force = false) => {
    setWallhaven((prev) => ({ ...prev, loading: true, error: '' }))
    const result = await fetchWallhavenWallpapers({ page, force })
    setWallhaven((prev) => {
      // 翻页失败时保留上一页内容，仅提示错误
      if (result.error && prev.items.length) return { ...prev, loading: false, error: result.error }
      return { items: result.items, loading: false, loaded: true, error: result.error, stale: result.stale, page }
    })
  }, [])

  // 打开时加载必应壁纸（命中本地缓存则秒开）
  useEffect(() => {
    if (!open || bing.loaded || bing.loading) return
    loadBing()
  }, [open, bing.loaded, bing.loading, loadBing])

  // 切到 Wallhaven 时再懒加载，避免打开壁纸库就请求不可用接口
  useEffect(() => {
    if (!open || category !== 'wallhaven' || wallhaven.loaded || wallhaven.loading) return
    loadWallhaven(1)
  }, [open, category, wallhaven.loaded, wallhaven.loading, loadWallhaven])

  const apply = (patch, toast) => {
    patchConfig({ wallpaper: patch })
    if (toast) message.success(toast)
  }

  const applyColor = (color) => apply({ type: 'color', color }, '壁纸已更换')
  const applyPreset = (item) => apply({ type: 'preset', presetKey: item.key }, `已更换为「${item.name}」`)
  const applyDynamic = (item) => apply({ type: 'dynamic', presetKey: item.key }, `已更换为动态壁纸「${item.name}」`)
  const applyImage = (url, toast = '壁纸已更换') => apply({ type: 'image', image: url }, toast)
  // 必应「今日图」：启用每日自动更新（App 启动时按日期自动拉取当天壁纸）
  const applyBingDaily = (item) =>
    apply(
      { type: 'bing', image: item.full, bingDate: item.date, bingCopyright: item.copyright },
      '已启用必应每日壁纸，每天自动更新',
    )
  const applyBingStatic = (item) => apply({ type: 'image', image: item.full }, '壁纸已更换')

  const applyFavorite = (fav) => {
    if (fav.type === 'preset') apply({ type: 'preset', presetKey: fav.presetKey }, `已更换为「${fav.name || '内置渐变'}」`)
    else if (fav.type === 'dynamic') apply({ type: 'dynamic', presetKey: fav.presetKey }, `已更换为动态壁纸「${fav.name || ''}」`)
    else if (fav.type === 'color') apply({ type: 'color', color: fav.color }, '壁纸已更换')
    else if (fav.type === 'bing') {
      apply(
        { type: 'bing', image: fav.image, bingDate: fav.bingDate || '', bingCopyright: fav.copyright || '' },
        '已更换为必应每日壁纸',
      )
    } else apply({ type: 'image', image: fav.image }, '壁纸已更换')
  }

  const isFavorite = (id) => favorites.some((item) => item.id === id)
  const toggleFavorite = (fav) => {
    const exists = favorites.some((item) => item.id === fav.id)
    patchConfig({ wallpaper: { favorites: exists ? favorites.filter((item) => item.id !== fav.id) : [fav, ...favorites] } })
    message.success(exists ? '已取消收藏' : '已加入我的收藏')
  }

  const isPresetActive = (item) => wallpaper.type === 'preset' && wallpaper.presetKey === item.key
  const isDynamicActive = (item) => wallpaper.type === 'dynamic' && wallpaper.presetKey === item.key
  const isColorActive = (color) => wallpaper.type === 'color' && wallpaper.color === color
  const isImageActive = (url) => wallpaper.type === 'image' && wallpaper.image === url
  const isBingDailyActive = (item) => wallpaper.type === 'bing' && wallpaper.image === item.full

  const isFavoriteActive = (fav) => {
    if (fav.type === 'preset') return wallpaper.type === 'preset' && wallpaper.presetKey === fav.presetKey
    if (fav.type === 'dynamic') return wallpaper.type === 'dynamic' && wallpaper.presetKey === fav.presetKey
    if (fav.type === 'color') return wallpaper.type === 'color' && wallpaper.color === fav.color
    if (fav.type === 'bing') return wallpaper.type === 'bing' && wallpaper.image === fav.image
    return wallpaper.type === 'image' && wallpaper.image === fav.image
  }

  const handleUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      message.error('请选择图片文件')
      return
    }
    setUploading(true)
    try {
      const ref = await saveImageAssetFromFile(file)
      applyImage(ref)
    } catch (error) {
      message.error(error.message || '图片处理失败')
    } finally {
      setUploading(false)
    }
  }

  const handleImageUrl = () => {
    const rawUrl = urlDraft.trim()
    if (!/^https?:\/\//i.test(rawUrl)) {
      message.warning('请输入完整的图片地址（以 http 开头）')
      return
    }
    const url = resolveWallpaperImageUrl(rawUrl)
    applyImage(url, url !== rawUrl ? '壁纸已更新（已自动改用高清图）' : '壁纸已更新')
    setUrlDraft('')
  }

  const handleRefresh = () => {
    if (category === 'bing') {
      if (!bing.loading) loadBing(true)
    } else if (category === 'wallhaven') {
      if (wallhaven.loading) return
      // 换一批：排行榜翻页，最多翻到第 5 页后回到第 1 页
      loadWallhaven(wallhaven.page >= 5 ? 1 : wallhaven.page + 1, true)
    }
  }

  const resetWallpaper = () => {
    apply({ type: 'preset', presetKey: 'aurora', dim: 30, blur: 0 }, '已恢复默认壁纸')
  }

  const currentWallpaperLabel = useMemo(() => {
    if (wallpaper.type === 'color') return `纯色 ${(wallpaper.color || '#0b0d12').toUpperCase()}`
    if (wallpaper.type === 'bing') return '必应每日壁纸（每天自动更新）'
    if (wallpaper.type === 'image') {
      return wallpaper.image?.startsWith('data:') || isAssetRef(wallpaper.image) ? '本地上传图片' : '在线图片'
    }
    if (wallpaper.type === 'dynamic') {
      const preset = DYNAMIC_WALLPAPERS.find((item) => item.key === wallpaper.presetKey)
      return `动态壁纸 · ${preset?.name || '极光流动'}`
    }
    const preset = WALLPAPERS.find((item) => item.key === wallpaper.presetKey) || WALLPAPERS[0]
    return `内置渐变 · ${preset.name}`
  }, [wallpaper])

  const customImage = wallpaper.type === 'image' && wallpaper.image ? wallpaper.image : ''
  const currentCategory = CATEGORIES.find((item) => item.key === category)
  const isRemote = category === 'bing' || category === 'wallhaven'
  const remoteLoading = category === 'bing' ? bing.loading : wallhaven.loading

  /** 远程分类的加载中 / 失败状态 */
  const renderRemoteState = (remote, onRetry) => {
    if (remote.loading && !remote.items.length) return <GridSkeleton count={8} />
    if (remote.error && !remote.items.length) {
      return (
        <div className="wl-empty">
          <span className="wl-empty-icon">
            <ImageIcon />
          </span>
          <strong>壁纸加载失败</strong>
          <p>{remote.error}</p>
          <button type="button" className="wl-btn" onClick={onRetry}>
            <RefreshCw /> 重新加载
          </button>
        </div>
      )
    }
    return null
  }

  /** 必应壁纸：今日大图（每日自动更新）+ 历史壁纸网格 */
  const renderBing = () => {
    const state = renderRemoteState(bing, () => loadBing(true))
    if (state) return state
    const today = bing.items[0]
    if (!today) return null
    const history = bing.items.slice(1)
    const todayFav = favoriteOfBing(today)
    return (
      <>
        {bing.stale && <p className="wl-notice">网络不可用，当前展示的是上次缓存的壁纸</p>}
        <div className="wl-bing-hero">
          <WallpaperCard
            className="wl-bing-today"
            active={isBingDailyActive(today)}
            favorited={isFavorite(todayFav.id)}
            onSelect={() => applyBingDaily(today)}
            onFavorite={() => toggleFavorite(todayFav)}
            title="设为每日自动更新壁纸"
          >
            <img src={today.thumbBig} alt={today.copyright || '必应今日壁纸'} loading="lazy" draggable={false} />
          </WallpaperCard>
          <div className="wl-bing-meta">
            <h3>{today.copyright || '必应每日壁纸'}</h3>
            <p>选中此图像每天会自动更新壁纸</p>
            <p className="wl-bing-source">
              图像来源：必应
              <a href={today.uhd} target="_blank" rel="noreferrer">
                点击下载4K高清壁纸
              </a>
            </p>
            {isBingDailyActive(today) && (
              <span className="wl-bing-on">
                <Check /> 已启用每日自动更新
              </span>
            )}
          </div>
        </div>
        <div className="wl-grid">
          {history.map((item) => {
            const fav = favoriteOfBing(item)
            return (
              <WallpaperCard
                key={item.id}
                active={isImageActive(item.full)}
                favorited={isFavorite(fav.id)}
                onSelect={() => applyBingStatic(item)}
                onFavorite={() => toggleFavorite(fav)}
                title={item.copyright || '必应壁纸'}
              >
                <img src={item.thumb} alt={item.copyright || '必应壁纸'} loading="lazy" draggable={false} />
              </WallpaperCard>
            )
          })}
        </div>
      </>
    )
  }

  const renderOfficial = () => (
    <div className="wl-grid">
      {WALLPAPERS.map((item) => {
        const fav = favoriteOfPreset(item)
        return (
          <WallpaperCard
            key={item.key}
            active={isPresetActive(item)}
            favorited={isFavorite(fav.id)}
            onSelect={() => applyPreset(item)}
            onFavorite={() => toggleFavorite(fav)}
            title={item.name}
          >
            <span className="wl-thumb-css" style={{ backgroundImage: item.css }} />
            <span className="wl-card-name">{item.name}</span>
          </WallpaperCard>
        )
      })}
    </div>
  )

  const renderDynamic = () => (
    <>
      <p className="wl-desc">动态壁纸由 CSS 渐变动画驱动，几乎不占用性能，可随页面实时流动。</p>
      <div className="wl-grid">
        {DYNAMIC_WALLPAPERS.map((item) => {
          const fav = favoriteOfDynamic(item)
          return (
            <WallpaperCard
              key={item.key}
              active={isDynamicActive(item)}
              favorited={isFavorite(fav.id)}
              onSelect={() => applyDynamic(item)}
              onFavorite={() => toggleFavorite(fav)}
              title={item.name}
            >
              <span className="wl-thumb-css is-anim" style={{ backgroundImage: item.css }} />
              <span className="wl-card-name">{item.name}</span>
            </WallpaperCard>
          )
        })}
      </div>
    </>
  )

  const renderSolid = () => (
    <>
      <p className="wl-desc">选择纯色作为壁纸，也可以自定义任意颜色。</p>
      <div className="wl-color-grid">
        {SOLID_COLORS.map((color) => {
          const active = isColorActive(color)
          return (
            <button
              type="button"
              key={color}
              className={`wl-color${active ? ' is-active' : ''}`}
              style={{ background: color }}
              aria-label={`纯色 ${color}`}
              aria-pressed={active}
              onClick={() => applyColor(color)}
            >
              <span>{color.toUpperCase()}</span>
              {active && (
                <i className="wl-color-check" aria-hidden="true">
                  <Check />
                </i>
              )}
            </button>
          )
        })}
        <label className={`wl-color wl-color-custom${wallpaper.type === 'color' && !SOLID_COLORS.includes(wallpaper.color) ? ' is-active' : ''}`}>
          <span className="wl-color-custom-ring" aria-hidden="true" />
          <span>自定义颜色</span>
          <input
            type="color"
            value={wallpaper.type === 'color' ? wallpaper.color || '#0b0d12' : '#0b0d12'}
            aria-label="自定义纯色壁纸"
            onChange={(event) => applyColor(event.target.value)}
          />
        </label>
      </div>
    </>
  )

  const renderWallhaven = () => {
    const state = renderRemoteState(wallhaven, () => loadWallhaven(wallhaven.page, true))
    if (state) return state
    return (
      <>
        {wallhaven.stale && <p className="wl-notice">网络不可用，当前展示的是上次缓存的壁纸</p>}
        {wallhaven.error && wallhaven.items.length > 0 && <p className="wl-notice">{wallhaven.error}</p>}
        <div className="wl-grid">
          {wallhaven.items.map((item) => {
            const fav = favoriteOfImage(item)
            return (
              <WallpaperCard
                key={item.id}
                active={isImageActive(item.full)}
                favorited={isFavorite(fav.id)}
                onSelect={() => applyImage(item.full)}
                onFavorite={() => toggleFavorite(fav)}
                title={item.resolution ? `Wallhaven · ${item.resolution}` : 'Wallhaven 壁纸'}
              >
                <img src={item.thumb} alt="Wallhaven 壁纸" loading="lazy" draggable={false} />
                {item.resolution && <span className="wl-card-badge">{item.resolution}</span>}
              </WallpaperCard>
            )
          })}
        </div>
      </>
    )
  }

  const renderDeepin = () => (
    <>
      <p className="wl-desc">来自 Deepin 官方壁纸仓库（linuxdeepin/deepin-wallpapers）的开源壁纸。</p>
      <div className="wl-grid">
        {DEEPIN_WALLPAPERS.map((item) => {
          const fav = favoriteOfImage(item)
          return (
            <WallpaperCard
              key={item.id}
              active={isImageActive(item.full)}
              favorited={isFavorite(fav.id)}
              onSelect={() => applyImage(item.full)}
              onFavorite={() => toggleFavorite(fav)}
              title={item.name}
            >
              <img src={item.thumb} alt={item.name} loading="lazy" draggable={false} />
              <span className="wl-card-name">{item.name}</span>
            </WallpaperCard>
          )
        })}
      </div>
    </>
  )

  const renderCustom = () => (
    <div className="wl-custom">
      <div className="wl-custom-card">
        <div
          className={`wl-custom-preview${customImage ? '' : ' is-empty'}`}
          style={customImage && wallpaperImageUrl ? { backgroundImage: `url("${resolveWallpaperImageUrl(wallpaperImageUrl)}")` } : undefined}
        >
          {!customImage && (
            <>
              <ImageIcon />
              <span>还没有使用自定义图片</span>
            </>
          )}
          {customImage && isImageActive(customImage) && wallpaper.type === 'image' && (
            <span className="wl-custom-on">
              <Check /> 当前使用
            </span>
          )}
        </div>
        <div className="wl-custom-actions">
          <button type="button" className="wl-btn is-primary" onClick={() => fileRef.current?.click()} disabled={uploading}>
            <Upload /> {uploading ? '处理中…' : '上传本地图片'}
          </button>
          <div className="wl-url-row">
            <input
              value={urlDraft}
              onChange={(event) => setUrlDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleImageUrl()
              }}
              placeholder="或粘贴在线图片地址（https:// 开头）"
              aria-label="在线图片地址"
            />
            <button type="button" className="wl-btn" onClick={handleImageUrl}>
              应用
            </button>
          </div>
          <p className="wl-desc">图片会压缩后保存在本机浏览器（IndexedDB），建议尺寸 1920×1080；粘贴必应壁纸链接会自动切换为高清图。</p>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUpload} />
    </div>
  )

  const renderFavorites = () => {
    if (!favorites.length) {
      return (
        <div className="wl-empty">
          <span className="wl-empty-icon">
            <Heart />
          </span>
          <strong>还没有收藏壁纸</strong>
          <p>浏览壁纸时点击卡片右上角的心形图标，就能把喜欢的壁纸收进这里。</p>
        </div>
      )
    }
    return (
      <div className="wl-grid">
        {favorites.map((fav) => {
          const active = isFavoriteActive(fav)
          const title = fav.name || fav.copyright || '收藏的壁纸'
          return (
            <WallpaperCard
              key={fav.id}
              active={active}
              favorited
              onSelect={() => applyFavorite(fav)}
              onFavorite={() => toggleFavorite(fav)}
              title={title}
            >
              {fav.type === 'preset' || fav.type === 'dynamic' ? (
                <span
                  className={`wl-thumb-css${fav.type === 'dynamic' ? ' is-anim' : ''}`}
                  style={{ backgroundImage: fav.css }}
                />
              ) : fav.type === 'color' ? (
                <span className="wl-thumb-css" style={{ background: fav.color }} />
              ) : (
                <img src={fav.thumb || fav.image} alt={title} loading="lazy" draggable={false} />
              )}
              {fav.name && <span className="wl-card-name">{fav.name}</span>}
            </WallpaperCard>
          )
        })}
      </div>
    )
  }

  const renderParams = () => (
    <div className="wl-params-panel">
      <div className="wl-param-row">
        <div className="wl-param-head">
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
      </div>
      <div className="wl-param-row">
        <div className="wl-param-head">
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
      <div className="wl-param-current">
        <span>当前壁纸</span>
        <strong>{currentWallpaperLabel}</strong>
      </div>
      <button type="button" className="wl-btn" onClick={resetWallpaper}>
        <RefreshCw /> 恢复默认壁纸
      </button>
    </div>
  )

  const renderBody = () => {
    if (category === 'solid') return renderSolid()
    if (category === 'official') return renderOfficial()
    if (category === 'bing') return renderBing()
    if (category === 'dynamic') return renderDynamic()
    if (category === 'wallhaven') return renderWallhaven()
    if (category === 'deepin') return renderDeepin()
    if (category === 'custom') return renderCustom()
    if (category === 'favorites') return renderFavorites()
    return renderParams()
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={maximized ? 'calc(100vw - 32px)' : 'min(1180px, calc(100vw - 48px))'}
      rootClassName="wallpaper-library-modal"
      styles={{ body: { padding: 0 } }}
    >
      <div
        className={`wl${maximized ? ' is-max' : ''}`}
        /* 弹窗通过 Portal 挂到 body，但 React 合成事件仍会沿组件树冒泡，这里截断拖拽事件避免误触看板 */
        onDragStart={(event) => event.stopPropagation()}
        onDragOver={(event) => event.stopPropagation()}
        onDrop={(event) => event.stopPropagation()}
      >
        <aside className="wl-side">
          <h2 className="wl-title">壁纸库</h2>
          <nav className="wl-nav" aria-label="壁纸分类">
            {CATEGORIES.map((item) => (
              <button
                type="button"
                key={item.key}
                className={`wl-nav-item${category === item.key ? ' is-active' : ''}`}
                onClick={() => setCategory(item.key)}
                aria-current={category === item.key ? 'true' : undefined}
                aria-label={item.label}
              >
                <span className="wl-nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <button
            type="button"
            className={`wl-nav-item wl-params-entry${category === 'params' ? ' is-active' : ''}`}
            onClick={() => setCategory('params')}
            aria-current={category === 'params' ? 'true' : undefined}
            aria-label="参数设置"
          >
            <span className="wl-nav-icon" aria-hidden="true">
              <Settings />
            </span>
            <span>参数设置</span>
          </button>
        </aside>

        <section className="wl-main">
          <header className="wl-top">
            <div className="wl-top-left">
              <span className="wl-cat-name">{category === 'params' ? '参数设置' : currentCategory?.label}</span>
              {category === 'wallhaven' && wallhaven.items.length > 0 && (
                <small>第 {wallhaven.page} 页 · {wallhaven.items.length} 张</small>
              )}
              {category === 'bing' && bing.items.length > 0 && <small>共 {bing.items.length} 张</small>}
              {isRemote && (
                <button
                  type="button"
                  className="wl-refresh"
                  onClick={handleRefresh}
                  disabled={remoteLoading}
                  title={category === 'wallhaven' ? '换一批壁纸' : '刷新必应壁纸'}
                >
                  <RefreshCw spin={remoteLoading} /> {category === 'wallhaven' ? '换一批' : '刷新'}
                </button>
              )}
            </div>
            <div className="wl-win">
              <button
                type="button"
                className="wl-win-btn"
                onClick={() => setMaximized((value) => !value)}
                aria-label={maximized ? '还原窗口' : '最大化'}
                title={maximized ? '还原' : '最大化'}
              >
                {maximized ? <Minimize2 /> : <Maximize2 />}
              </button>
              <button type="button" className="wl-win-btn is-close" onClick={onClose} aria-label="关闭壁纸库" title="关闭">
                <X />
              </button>
            </div>
          </header>
          <div className="wl-body">{renderBody()}</div>
        </section>
      </div>
    </Modal>
  )
}
