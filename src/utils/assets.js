import { readImageAsDataUrl } from './image'

/**
 * 本地图片资源存储（IndexedDB）：
 * 配置里只保存 `idb://img-xxx` 形式的资源引用，图片 Blob 存放在 IndexedDB，
 * 避免 base64 图片撑爆 localStorage 约 5MB 的配额。
 */

const DB_NAME = 'itab-assets'
const DB_VERSION = 1
const STORE_NAME = 'assets'
export const ASSET_REF_PREFIX = 'idb://'

let dbPromise = null
const urlCache = new Map()
const pendingUrls = new Map()

function openDb() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('当前浏览器不支持 IndexedDB'))
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error || new Error('IndexedDB 打开失败'))
      request.onblocked = () => reject(new Error('IndexedDB 被其他页面占用'))
    })
    dbPromise.catch(() => {
      dbPromise = null
    })
  }
  return dbPromise
}

export function isAssetRef(value) {
  return typeof value === 'string' && value.startsWith(ASSET_REF_PREFIX)
}

export function assetIdOf(value) {
  return isAssetRef(value) ? value.slice(ASSET_REF_PREFIX.length) : ''
}

export function makeAssetRef(id) {
  return `${ASSET_REF_PREFIX}${id}`
}

function createAssetId() {
  return `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function revokeCachedAsset(id) {
  const url = urlCache.get(id)
  if (!url) return
  try {
    URL.revokeObjectURL(url)
  } catch {
    /* 忽略撤销失败 */
  }
  urlCache.delete(id)
}

function cacheAssetUrl(id, blob) {
  revokeCachedAsset(id)
  const url = URL.createObjectURL(blob)
  urlCache.set(id, url)
  return url
}

/** 同步读取已缓存的 object URL（用于首帧/已加载资源，避免闪烁） */
export function peekAssetUrl(value) {
  const id = assetIdOf(value)
  return id ? urlCache.get(id) || '' : ''
}

async function getAssetBlob(value) {
  const id = assetIdOf(value)
  if (!id) return null
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const request = tx.objectStore(STORE_NAME).get(id)
    request.onsuccess = () => resolve(request.result?.blob || null)
    request.onerror = () => reject(request.error || new Error('图片读取失败'))
  })
}

/** 把配置里的资源引用解析为可直接用于 img / CSS 的 object URL */
export async function resolveAssetUrl(value) {
  if (!isAssetRef(value)) return value || ''
  const id = assetIdOf(value)
  const cached = urlCache.get(id)
  if (cached) return cached
  if (pendingUrls.has(id)) return pendingUrls.get(id)
  const task = (async () => {
    const blob = await getAssetBlob(value)
    if (!blob) return ''
    return cacheAssetUrl(id, blob)
  })()
  pendingUrls.set(id, task)
  try {
    return await task
  } finally {
    pendingUrls.delete(id)
  }
}

/** 保存 Blob 到 IndexedDB，返回配置里使用的资源引用 */
export async function putAssetBlob(blob) {
  const id = createAssetId()
  const db = await openDb()
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put({
      id,
      blob,
      type: blob.type || '',
      size: blob.size || 0,
      createdAt: Date.now(),
    })
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error || new Error('图片保存失败'))
    tx.onabort = () => reject(tx.error || new Error('图片保存失败'))
  })
  cacheAssetUrl(id, blob)
  return makeAssetRef(id)
}

export function dataUrlToBlob(dataUrl) {
  const text = String(dataUrl || '')
  const comma = text.indexOf(',')
  if (comma < 0) throw new Error('图片数据无效')
  const meta = text.slice(0, comma)
  const body = text.slice(comma + 1)
  const mime = /^data:([^;,]+)/i.exec(meta)?.[1] || 'application/octet-stream'
  if (/;base64/i.test(meta)) {
    const binary = atob(body)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    return new Blob([bytes], { type: mime })
  }
  return new Blob([decodeURIComponent(body)], { type: mime })
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('图片读取失败'))
    reader.readAsDataURL(blob)
  })
}

/** 把 data URL 图片转存 IndexedDB，返回资源引用 */
export async function putAssetFromDataUrl(dataUrl) {
  const blob = dataUrlToBlob(dataUrl)
  return putAssetBlob(blob)
}

/** 读取本地图片、压缩后存入 IndexedDB，返回资源引用（上传入口统一使用） */
export async function saveImageAssetFromFile(file, options) {
  const dataUrl = await readImageAsDataUrl(file, options)
  return putAssetFromDataUrl(dataUrl)
}

/** 导出 / 同步前把配置中的资源引用还原为 data URL，保证跨设备可用 */
export async function hydrateAssetRefs(value, cache = new Map()) {
  if (typeof value === 'string') {
    if (!isAssetRef(value)) return value
    if (!cache.has(value)) {
      const task = (async () => {
        try {
          const blob = await getAssetBlob(value)
          return blob ? await blobToDataUrl(blob) : ''
        } catch (error) {
          console.warn('[iTab] 读取 IndexedDB 图片失败', error)
          return ''
        }
      })()
      cache.set(value, task)
    }
    return cache.get(value)
  }
  if (Array.isArray(value)) return Promise.all(value.map((item) => hydrateAssetRefs(item, cache)))
  if (value && typeof value === 'object') {
    const entries = await Promise.all(
      Object.keys(value).map(async (key) => [key, await hydrateAssetRefs(value[key], cache)]),
    )
    return Object.fromEntries(entries)
  }
  return value
}

/** 收集配置中所有资源引用，用于清理未被引用的孤儿图片 */
export function collectAssetRefs(value, refs = new Set()) {
  if (typeof value === 'string') {
    if (isAssetRef(value)) refs.add(value)
    return refs
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectAssetRefs(item, refs))
    return refs
  }
  if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => collectAssetRefs(item, refs))
  }
  return refs
}

/** 清理超过保护期且配置中不再引用的图片，避免反复更换壁纸后无限增长 */
export async function pruneUnusedAssets(usedRefs, { minAgeMs = 24 * 60 * 60 * 1000 } = {}) {
  try {
    const usedIds = new Set(Array.from(usedRefs || []).map((ref) => assetIdOf(ref)).filter(Boolean))
    const db = await openDb()
    const records = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const request = tx.objectStore(STORE_NAME).getAll()
      request.onsuccess = () => resolve(Array.isArray(request.result) ? request.result : [])
      request.onerror = () => reject(request.error)
    })
    const now = Date.now()
    const stale = records.filter(
      (record) => record && record.id && !usedIds.has(record.id) && now - (record.createdAt || 0) > minAgeMs,
    )
    if (!stale.length) return 0
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      stale.forEach((record) => {
        store.delete(record.id)
        revokeCachedAsset(record.id)
      })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
    return stale.length
  } catch (error) {
    console.warn('[iTab] 清理未使用图片失败', error)
    return 0
  }
}
