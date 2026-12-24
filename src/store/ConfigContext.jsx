import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { CONFIG_VERSION, STORAGE_KEY, createDefaultConfig, resolveGroupSidebar } from '../config/defaults'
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

/** 旧配置迁移 + 默认值合并 + 分组规整，导入 / 读取共用 */
function prepareConfig(raw) {
  const merged = dropLegacyMemoSample(dropLegacyBookmarkIconSize(normalizeGroups(mergeConfig(createDefaultConfig(), migrateLegacyGroups(raw)))))
  return applyRememberGroup(merged)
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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
      setStorageError('')
    } catch (error) {
      console.warn('[iTab] 配置写入本地存储失败', error)
      setStorageError('本地存储空间不足，壁纸图片可能过大')
    }
  }, [config])

  const update = useCallback((patch) => {
    setConfig((current) => {
      const next = typeof patch === 'function' ? patch(current) : patch
      return next === current ? current : { ...current, ...next }
    })
  }, [])

  const patchConfig = useCallback((mergePatch) => setConfig((current) => mergeConfig(current, mergePatch)), [])

  const replaceConfig = useCallback((incoming) => {
    const merged = prepareConfig(incoming)
    merged.version = CONFIG_VERSION
    setConfig(merged)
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
