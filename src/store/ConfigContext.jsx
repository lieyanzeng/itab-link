import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { CONFIG_VERSION, STORAGE_KEY, createDefaultConfig, resolveGroupSidebar } from '../config/defaults'
import { HOT_DEFAULT_SUBSCRIPTIONS } from '../config/hotCatalog'
import { LEGACY_TO_ICON_SIZE } from '../config/widgets'
import { HOT_CACHE_KEY, normalizeSubscriptions } from '../services/hotList'
import { WALLPAPER_CACHE_KEY } from '../services/wallpapers'
import { collectAssetRefs, pruneUnusedAssets, putAssetFromDataUrl } from '../utils/assets'
import { migrateLegacyGroups, normalizeGroups } from '../utils/groups'

const ConfigContext = createContext(null)

/** 递归合并配置，保证新增默认字段不会被旧缓存覆盖掉 */
function mergeConfig(base, incoming) {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return base
  const result = { ...base }
  Object.keys(base).forEach((key) => {
    const baseValue = base[key]
    const nextValue = incoming[key]
    if (nextValue === undefined) return
    if (Array.isArray(baseValue)) {
      result[key] = Array.isArray(nextValue) ? nextValue : baseValue
    } else if (baseValue && typeof baseValue === 'object') {
      result[key] = mergeConfig(baseValue, nextValue)
    } else {
      result[key] = nextValue
    }
  })
  // 允许自定义字段（如用户新增的壁纸键值）
  Object.keys(incoming).forEach((key) => {
    if (!(key in result)) result[key] = incoming[key]
  })
  return result
}

/** 早期版本内置的示例备忘录：默认改为空后，仅清理未被修改过的这条示例 */
const LEGACY_MEMO_SAMPLE = { id: 'memo-welcome', title: '你好', content: '1.标志物质' }

function dropLegacyMemoSample(config) {
  if (!Array.isArray(config.memos)) return config
  const memos = config.memos.filter((item) => !(
    item
    && item.id === LEGACY_MEMO_SAMPLE.id
    && item.title === LEGACY_MEMO_SAMPLE.title
    && item.content === LEGACY_MEMO_SAMPLE.content
  ))
  return memos.length === config.memos.length ? config : { ...config, memos }
}

/** 关闭「记住上次分组」时，每次加载都从第一个分组开始 */
function applyRememberGroup(config) {
  if (resolveGroupSidebar(config.groupSidebar).rememberGroup) return config
  const first = config.groups?.[0]
  if (!first || config.activeGroupId === first.id) return config
  return { ...config, activeGroupId: first.id }
}

/** 图标大小设置已移除：清理旧配置 bookmarkStyle.iconSize，避免旧缓存或导入配置残留该字段 */
function dropLegacyBookmarkIconSize(config) {
  const style = config.bookmarkStyle
  if (!style || !('iconSize' in style)) return config
  const nextStyle = { ...style }
  delete nextStyle.iconSize
  return { ...config, bookmarkStyle: nextStyle }
}

/**
 * v2 起天气预报默认尺寸由 1x1 改为 2x2：旧配置（含旧导出 / 云端备份）首次读取时，
 * 把各组仍为 1x1 的天气卡片一次性升级为 2x2，并在 meta.weather2x2 记下迁移标记；
 * 之后用户手动选回 1x1 不会再被覆盖。
 */
function upgradeWeatherDefaultSize(config) {
  if (!config || typeof config !== 'object') return config
  const meta = config.meta && typeof config.meta === 'object' ? config.meta : {}
  if (meta.weather2x2) return config
  let changed = false
  const upgradeSizes = (sizes) => {
    if (!sizes || typeof sizes !== 'object' || sizes.weather !== '1x1') return sizes
    changed = true
    return { ...sizes, weather: '2x2' }
  }
  const next = { ...config, meta: { ...meta, weather2x2: true } }
  if (Array.isArray(config.groups)) {
    const groups = config.groups.map((group) => {
      const sizes = upgradeSizes(group?.layout?.sizes)
      return sizes === group?.layout?.sizes ? group : { ...group, layout: { ...group.layout, sizes } }
    })
    if (changed) next.groups = groups
  }
  if (config.layout && typeof config.layout === 'object') {
    const sizes = upgradeSizes(config.layout.sizes)
    if (sizes !== config.layout.sizes) next.layout = { ...config.layout, sizes }
  }
  return next
}

/** 把旧版 150px 单元尺寸表映射为图标单元尺寸表（1x1 = 图标大小 56px），保留未知 key 原样 */
function mapIconUnitSizes(sizes) {
  if (!sizes || typeof sizes !== 'object') return sizes
  let changed = false
  const next = {}
  Object.entries(sizes).forEach(([key, value]) => {
    const mapped = LEGACY_TO_ICON_SIZE[value] || value
    if (mapped !== value) changed = true
    next[key] = mapped
  })
  return changed ? next : sizes
}

/**
 * v3 起网格基础单元改为图标大小（1x1 = 56×56，旧 1x1 方卡 = 新 2x2）：
 * 旧配置首次读取时把各组 / 顶层 layout.sizes 一次性迁移为新尺寸 key，并写入 meta.iconGridUnit 标记，
 * 保证已有用户的卡片视觉尺寸不变、后续手动选择的 1x1 不会被再次映射。
 */
function migrateIconGridUnit(config) {
  if (!config || typeof config !== 'object') return config
  const meta = config.meta && typeof config.meta === 'object' ? config.meta : {}
  if (meta.iconGridUnit) return config
  const next = { ...config, meta: { ...meta, iconGridUnit: true } }
  if (Array.isArray(config.groups)) {
    next.groups = config.groups.map((group) => {
      const sizes = mapIconUnitSizes(group?.layout?.sizes)
      return sizes === group?.layout?.sizes ? group : { ...group, layout: { ...group.layout, sizes } }
    })
  }
  if (config.layout && typeof config.layout === 'object') {
    const sizes = mapIconUnitSizes(config.layout.sizes)
    if (sizes !== config.layout.sizes) next.layout = { ...config.layout, sizes }
  }
  return next
}

/**
 * 热搜榜订阅迁移：旧版内置平台 key（weixin / douyin / …）映射为公开接口平台 id，
 * 去重并剔除目录中不存在的平台；全部失效时回退默认订阅（用户主动清空的空数组保持为空）。
 */
function migrateHotSubscriptions(config) {
  const list = config.hotList?.subscriptions
  if (!Array.isArray(list)) return config
  const next = normalizeSubscriptions(list)
  if (!next.length && list.length) {
    return { ...config, hotList: { ...config.hotList, subscriptions: [...HOT_DEFAULT_SUBSCRIPTIONS] } }
  }
  const same = next.length === list.length && next.every((item, index) => item === list[index])
  return same ? config : { ...config, hotList: { ...config.hotList, subscriptions: next } }
}

/**
 * 时钟字号由百分比改为 px：旧配置按 100% ≈ 130px 一次性换算并写入 meta.clockSizePx 标记，
 * 之后用户手动调小字号不会再被重复换算。
 */
function migrateClockSizePx(config) {
  if (!config || typeof config !== 'object') return config
  const meta = config.meta && typeof config.meta === 'object' ? config.meta : {}
  if (meta.clockSizePx) return config
  const next = { ...config, meta: { ...meta, clockSizePx: true } }
  const size = Number(config.clock?.size)
  if (Number.isFinite(size)) {
    const px = Math.round((size * 1.3) / 5) * 5
    next.clock = { ...config.clock, size: Math.min(160, Math.max(60, px)) }
  }
  return next
}

/** 壁纸类型白名单：旧配置 / 导入配置里未知类型回退内置渐变 */
const WALLPAPER_TYPES = ['preset', 'color', 'image', 'bing', 'dynamic']

/** 规整壁纸配置：类型合法化、收藏列表必须是带 id/type 的对象数组 */
function normalizeWallpaper(config) {
  const wallpaper = config.wallpaper && typeof config.wallpaper === 'object' ? config.wallpaper : {}
  const favorites = Array.isArray(wallpaper.favorites)
    ? wallpaper.favorites.filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && typeof item.type === 'string')
    : []
  const type = WALLPAPER_TYPES.includes(wallpaper.type) ? wallpaper.type : 'preset'
  const sameFavorites = Array.isArray(wallpaper.favorites) && favorites.length === wallpaper.favorites.length
  if (type === wallpaper.type && sameFavorites) return config
  return { ...config, wallpaper: { ...wallpaper, type, favorites } }
}

/** 旧配置迁移 + 默认值合并 + 分组规整，导入 / 读取共用 */
function prepareConfig(raw) {
  /** 先按旧语义升级天气默认尺寸，再统一迁移到图标单元尺寸，最后才进入分组规整（避免旧 key 被提前当作新 key 保留） */
  const migrated = migrateClockSizePx(migrateIconGridUnit(upgradeWeatherDefaultSize(raw)))
  const merged = normalizeWallpaper(
    dropLegacyMemoSample(
      dropLegacyBookmarkIconSize(
        migrateHotSubscriptions(normalizeGroups(mergeConfig(createDefaultConfig(), migrateLegacyGroups(migrated)))),
      ),
    ),
  )
  return applyRememberGroup(merged)
}

/** 配置写盘防抖：连续输入（备忘录 / 待办 / 设置项）时避免每个按键都整份序列化写入 */
const WRITE_DELAY = 180

/** 可再生的远程数据缓存：配额不足时优先清理它们，把空间让给用户配置 */
const OPTIONAL_CACHE_KEYS = [WALLPAPER_CACHE_KEY, HOT_CACHE_KEY]

const QUOTA_ERROR_MESSAGE = '本地存储空间不足，配置未能保存：请更换更小的壁纸图片或清理浏览器数据后重试（当前修改仅本次会话有效）'

function isQuotaExceeded(error) {
  if (!error) return false
  return error.name === 'QuotaExceededError'
    || error.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || error.code === 22
    || error.code === 1014
}

function clearOptionalCaches() {
  let cleared = false
  OPTIONAL_CACHE_KEYS.forEach((key) => {
    try {
      if (localStorage.getItem(key) !== null) {
        localStorage.removeItem(key)
        cleared = true
      }
    } catch {
      /* 单个缓存清理失败不影响后续重试 */
    }
  })
  return cleared
}

/** 把配置写入 localStorage，返回错误文案（空字符串表示成功） */
function persistConfig(config) {
  let raw
  try {
    raw = JSON.stringify(config)
  } catch (error) {
    console.warn('[iTab] 配置序列化失败', error)
    return '配置保存失败：数据格式异常'
  }
  try {
    localStorage.setItem(STORAGE_KEY, raw)
    return ''
  } catch (error) {
    console.warn('[iTab] 配置写入本地存储失败', error)
    if (isQuotaExceeded(error) && clearOptionalCaches()) {
      try {
        localStorage.setItem(STORAGE_KEY, raw)
        return ''
      } catch (retryError) {
        console.warn('[iTab] 清理缓存后配置仍写入失败', retryError)
        return QUOTA_ERROR_MESSAGE
      }
    }
    if (isQuotaExceeded(error)) return QUOTA_ERROR_MESSAGE
    return '浏览器本地存储不可用，配置无法保存：请检查隐私模式或站点存储权限'
  }
}

const DATA_IMAGE_RE = /^data:image\//i
/** 同一条 data URL 只迁移一次，避免 StrictMode 重复挂载或导入时重复写入 IndexedDB */
const inlineAssetCache = new Map()

function convertInlineImage(dataUrl) {
  if (inlineAssetCache.has(dataUrl)) return inlineAssetCache.get(dataUrl)
  const task = putAssetFromDataUrl(dataUrl).catch((error) => {
    console.warn('[iTab] 内联图片迁移到 IndexedDB 失败，保留原 data URL', error)
    return dataUrl
  })
  inlineAssetCache.set(dataUrl, task)
  return task
}

async function migrateIconList(list, convert) {
  if (!Array.isArray(list)) return list
  return Promise.all(
    list.map(async (item) => {
      if (!item || typeof item !== 'object') return item
      if (item.type === 'folder') {
        return { ...item, children: await migrateIconList(item.children, convert) }
      }
      const icon = item.icon
      if (!icon || icon.type !== 'image' || typeof icon.value !== 'string' || !DATA_IMAGE_RE.test(icon.value)) {
        return item
      }
      const nextValue = await convert(icon.value)
      return nextValue === icon.value ? item : { ...item, icon: { ...icon, value: nextValue } }
    }),
  )
}

/**
 * 把旧配置里内联的 data URL 图片（上传壁纸、倒计时背景、自定义图标）迁移到 IndexedDB，
 * 配置中只保留 `idb://...` 资源引用；IndexedDB 不可用时保留原值作为降级。
 */
async function migrateInlineImages(config) {
  if (!config || typeof config !== 'object') return config
  let changed = false
  const convert = async (dataUrl) => {
    const next = await convertInlineImage(dataUrl)
    if (next !== dataUrl) changed = true
    return next
  }
  const next = { ...config }
  const wallpaperImage = next.wallpaper?.image
  if (typeof wallpaperImage === 'string' && DATA_IMAGE_RE.test(wallpaperImage)) {
    next.wallpaper = { ...next.wallpaper, image: await convert(wallpaperImage) }
  }
  const backgroundImage = next.countdown?.background?.image
  if (typeof backgroundImage === 'string' && DATA_IMAGE_RE.test(backgroundImage)) {
    next.countdown = {
      ...next.countdown,
      background: { ...next.countdown.background, image: await convert(backgroundImage) },
    }
  }
  if (Array.isArray(next.bookmarks)) {
    next.bookmarks = await migrateIconList(next.bookmarks, convert)
  }
  if (Array.isArray(next.groups)) {
    next.groups = await Promise.all(
      next.groups.map(async (group) => {
        if (!group || !Array.isArray(group.boardIcons)) return group
        return { ...group, boardIcons: await migrateIconList(group.boardIcons, convert) }
      }),
    )
  }
  return changed ? next : config
}

function pruneAssetsForConfig(config) {
  pruneUnusedAssets(collectAssetRefs(config)).catch(() => {})
}

function loadConfig() {
  const fallback = createDefaultConfig()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    const merged = prepareConfig(parsed)
    merged.version = CONFIG_VERSION
    return merged
  } catch (error) {
    console.warn('[iTab] 本地配置读取失败，已回退默认配置', error)
    return fallback
  }
}

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState(loadConfig)
  const [storageError, setStorageError] = useState('')
  const initialConfigRef = useRef(config)
  const pendingConfigRef = useRef(config)
  const persistTimerRef = useRef(0)
  const dirtyRef = useRef(false)

  // 首次挂载：把旧配置里的 base64 图片迁移到 IndexedDB，配置只留资源引用
  useEffect(() => {
    let alive = true
    const initial = initialConfigRef.current
    migrateInlineImages(initial)
      .then((migrated) => {
        if (!alive) return
        if (migrated !== initial) {
          setConfig((current) => (current === initial ? migrated : current))
        }
        pruneAssetsForConfig(migrated)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    pendingConfigRef.current = config
    dirtyRef.current = true
    window.clearTimeout(persistTimerRef.current)
    persistTimerRef.current = window.setTimeout(() => {
      persistTimerRef.current = 0
      if (!dirtyRef.current) return
      dirtyRef.current = false
      setStorageError(persistConfig(pendingConfigRef.current))
    }, WRITE_DELAY)
    return () => window.clearTimeout(persistTimerRef.current)
  }, [config])

  // 页面关闭 / 切到后台时立即落盘，避免防抖窗口内的最后一次修改丢失
  useEffect(() => {
    const flush = () => {
      if (!dirtyRef.current) return
      dirtyRef.current = false
      window.clearTimeout(persistTimerRef.current)
      persistTimerRef.current = 0
      persistConfig(pendingConfigRef.current)
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', handleVisibility)
      flush()
    }
  }, [])

  const update = useCallback((patch) => {
    setConfig((current) => {
      const next = typeof patch === 'function' ? patch(current) : patch
      return next === current ? current : { ...current, ...next }
    })
  }, [])

  const patchConfig = useCallback((mergePatch) => setConfig((current) => mergeConfig(current, mergePatch)), [])

  const replaceConfig = useCallback(async (incoming) => {
    const merged = prepareConfig(incoming)
    merged.version = CONFIG_VERSION
    const migrated = await migrateInlineImages(merged)
    setConfig(migrated)
    pruneAssetsForConfig(migrated)
    return migrated
  }, [])

  const resetConfig = useCallback(() => setConfig(createDefaultConfig()), [])

  const value = useMemo(
    () => ({ config, update, patchConfig, replaceConfig, resetConfig, storageError }),
    [config, update, patchConfig, replaceConfig, resetConfig, storageError],
  )

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>
}

export function useConfig() {
  const ctx = useContext(ConfigContext)
  if (!ctx) throw new Error('useConfig 必须在 ConfigProvider 内使用')
  return ctx
}
