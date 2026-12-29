import { useEffect, useState } from 'react'
import { isAssetRef, peekAssetUrl, resolveAssetUrl } from './assets'

/**
 * 把配置中的图片值解析为可直接渲染的地址：
 * - 普通 http(s) / data URL 原样返回；
 * - `idb://...` 资源引用从 IndexedDB 读取 Blob 并转为 object URL（带内存缓存）。
 */
export function useAssetUrl(value) {
  const [entry, setEntry] = useState(() => ({
    value,
    url: isAssetRef(value) ? peekAssetUrl(value) : value || '',
  }))

  useEffect(() => {
    if (!value) {
      setEntry({ value, url: '' })
      return undefined
    }
    if (!isAssetRef(value)) {
      setEntry({ value, url: value })
      return undefined
    }
    const cached = peekAssetUrl(value)
    if (cached) {
      setEntry({ value, url: cached })
      return undefined
    }
    let alive = true
    resolveAssetUrl(value)
      .then((url) => {
        if (alive) setEntry({ value, url: url || '' })
      })
      .catch(() => {
        if (alive) setEntry({ value, url: '' })
      })
    return () => {
      alive = false
    }
  }, [value])

  if (!value) return ''
  if (!isAssetRef(value)) return value
  if (entry.value === value) return entry.url
  return peekAssetUrl(value)
}
