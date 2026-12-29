import {
  HOT_API_BASE,
  HOT_CATALOG_FALLBACK,
  HOT_LEGACY_ALIASES,
  HOT_SAMPLE_ITEMS,
  hotIconUrl,
} from '../config/hotCatalog'

/**
 * 热搜榜数据服务：对接今日热榜公开接口（api.codelife.cc）
 * - 平台目录：/api/top/category?lang=cn
 * - 平台榜单：/api/top/list?lang=cn&id={平台 id}
 * 带内存 + localStorage 缓存（榜单 5 分钟、目录 12 小时）；接口失败时依次回退到过期缓存、内置离线示例数据。
 */

export const HOT_CACHE_KEY = 'itab.hot.cache.v1'
const LIST_TTL = 5 * 60 * 1000
const CATALOG_TTL = 12 * 60 * 60 * 1000
const MAX_CACHED_LISTS = 30
const FETCH_TIMEOUT = 8000
const PREFETCH_CONCURRENCY = 2
const PREFETCH_LIMIT = 8

const CATALOG_PATH = '/api/top/category?lang=cn'
const listPath = (id) => `/api/top/list?lang=cn&id=${encodeURIComponent(id)}`

let memory = null
let catalogPromise = null
const inflight = new Map()

/** 读取缓存仓库（内存优先，首次从 localStorage 恢复） */
function readStore() {
  if (memory) return memory
  memory = { catalog: null, lists: {} }
  try {
    const raw = window.localStorage.getItem(HOT_CACHE_KEY)
    if (!raw) return memory
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      memory.catalog = parsed.catalog && Array.isArray(parsed.catalog.items) ? parsed.catalog : null
      memory.lists = parsed.lists && typeof parsed.lists === 'object' ? parsed.lists : {}
    }
  } catch (error) {
    /* 缓存损坏或本地存储不可用时忽略，回退到实时请求 */
  }
  return memory
}

/** 写回 localStorage（超出条数上限时淘汰最旧榜单；写入失败仅保留内存缓存） */
function writeStore() {
  try {
    const store = readStore()
    const entries = Object.entries(store.lists)
    if (entries.length > MAX_CACHED_LISTS) {
      entries.sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0))
      store.lists = Object.fromEntries(entries.slice(0, MAX_CACHED_LISTS))
    }
    window.localStorage.setItem(HOT_CACHE_KEY, JSON.stringify(store))
  } catch (error) {
    /* 本地存储满或被禁用时忽略 */
  }
}

/** 带超时的 JSON 请求：校验 HTTP 状态与接口 code === 200 */
async function requestJson(path, timeout = FETCH_TIMEOUT) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(`${HOT_API_BASE}${path}`, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const json = await response.json()
    if (!json || Number(json.code) !== 200 || !Array.isArray(json.data)) {
      throw new Error(json?.msg || '接口返回异常')
    }
    return json.data
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('请求超时')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

/** 规范化平台目录条目 */
function normalizeCatalog(data) {
  return data
    .map((raw) => {
      const id = String(raw?.id || '').trim()
      const name = String(raw?.name || '').trim()
      if (!id || !name) return null
      return {
        id,
        name,
        type: String(raw?.type || '热搜榜').trim() || '热搜榜',
        category: String(raw?.category || '').trim(),
        icon: String(raw?.icon || '').trim() || hotIconUrl(id),
      }
    })
    .filter(Boolean)
}

/** 同步获取平台目录：优先缓存，其次内置离线快照（保证首屏立即可用） */
export function getCatalogSync() {
  const store = readStore()
  const cached = store.catalog
  if (cached && Array.isArray(cached.items) && cached.items.length) return cached.items
  return HOT_CATALOG_FALLBACK.map((item) => ({ ...item, icon: hotIconUrl(item.id) }))
}

/** 加载平台目录：缓存未过期直接返回，否则请求接口并刷新缓存；失败回退缓存 / 离线快照 */
export async function loadCatalog({ force = false } = {}) {
  const store = readStore()
  const cached = store.catalog
  if (!force && cached && Array.isArray(cached.items) && cached.items.length && Date.now() - cached.at < CATALOG_TTL) {
    return cached.items
  }
  if (catalogPromise) return catalogPromise
  catalogPromise = (async () => {
    try {
      const items = normalizeCatalog(await requestJson(CATALOG_PATH))
      if (!items.length) throw new Error('平台目录为空')
      store.catalog = { at: Date.now(), items }
      writeStore()
      return items
    } catch (error) {
      if (cached && Array.isArray(cached.items) && cached.items.length) return cached.items
      return getCatalogSync()
    } finally {
      catalogPromise = null
    }
  })()
  return catalogPromise
}

/** 热度值格式化：纯数字大数（如今日头条 11918514）转为「1191.9万 / 1.2亿」，其余原样展示 */
export function formatHotValue(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return ''
  if (/^\d{5,}$/.test(text)) {
    const value = Number(text)
    if (!Number.isFinite(value)) return text
    if (value >= 1e8) return `${(value / 1e8).toFixed(1)}亿`
    return `${(value / 1e4).toFixed(1)}万`
  }
  return text
}

/** 规范化榜单条目：title 必填，hot 可空，url 缺失时保留空串（展示为不可跳转） */
function normalizeItems(data) {
  const result = []
  data.forEach((raw) => {
    const title = String(raw?.title || '').trim()
    if (!title) return
    result.push({
      title,
      hot: formatHotValue(raw?.hotValue),
      url: typeof raw?.link === 'string' ? raw.link.trim() : '',
    })
  })
  return result
}

/** 离线示例数据快照（接口不可用且无缓存时兜底） */
function sampleSnapshot(id) {
  const items = HOT_SAMPLE_ITEMS[id] || []
  return items.length ? { items, at: 0, live: false, stale: false, fallback: true } : null
}

/** 读取缓存快照：5 分钟内视为新鲜（live），过期标记 stale 供失败回退使用 */
function cacheSnapshot(id) {
  const store = readStore()
  const entry = store.lists[id]
  if (!entry || !Array.isArray(entry.items) || !entry.items.length) return null
  const fresh = Date.now() - entry.at < LIST_TTL
  return { items: entry.items, at: entry.at, live: fresh, stale: !fresh, fallback: false, fresh }
}

/** 同步取当前最佳快照：新鲜缓存 > 过期缓存 > 离线示例；都没有返回 null */
export function getHotSnapshot(id) {
  if (!id) return null
  return cacheSnapshot(id) || sampleSnapshot(id)
}

/**
 * 加载平台榜单：
 * - 新鲜缓存直接返回，不发请求；
 * - force = true 跳过缓存强制刷新（刷新按钮）；
 * - 请求失败时回退到过期缓存（stale）或离线示例（fallback），并在 error 中带失败原因。
 */
export async function loadHotList(id, { force = false } = {}) {
  if (!id) {
    return { items: [], at: 0, live: false, stale: false, fallback: false, error: '缺少平台参数' }
  }
  const cached = cacheSnapshot(id)
  if (!force && cached && cached.fresh) {
    return { items: cached.items, at: cached.at, live: true, stale: false, fallback: false }
  }
  if (!force && inflight.has(id)) return inflight.get(id)

  const task = (async () => {
    try {
      const items = normalizeItems(await requestJson(listPath(id)))
      if (!items.length) throw new Error('榜单数据为空')
      const at = Date.now()
      const store = readStore()
      store.lists[id] = { at, items }
      writeStore()
      return { items, at, live: true, stale: false, fallback: false }
    } catch (error) {
      const stale = cacheSnapshot(id)
      const fallback = stale ? { items: stale.items, at: stale.at, live: false, stale: true, fallback: false } : sampleSnapshot(id)
      return {
        ...(fallback || { items: [], at: 0, live: false, stale: false, fallback: false }),
        error: error?.message || '加载失败',
      }
    } finally {
      if (inflight.get(id) === task) inflight.delete(id)
    }
  })()
  inflight.set(id, task)
  return task
}

/** 后台预取侧栏平台榜单（并发 2、最多 8 个，已有新鲜缓存或正在请求的自动跳过） */
export function prefetchHotLists(ids = []) {
  const queue = [...new Set(ids)]
    .filter((id) => {
      if (!id) return false
      const cached = cacheSnapshot(id)
      return !(cached && cached.fresh) && !inflight.has(id)
    })
    .slice(0, PREFETCH_LIMIT)
  if (!queue.length) return
  let active = 0
  const next = () => {
    while (active < PREFETCH_CONCURRENCY && queue.length) {
      const id = queue.shift()
      active += 1
      loadHotList(id)
        .catch(() => {})
        .finally(() => {
          active -= 1
          next()
        })
    }
  }
  next()
}

/** 订阅列表规整：兼容旧版平台 key（映射到接口 id）、去重并过滤目录中不存在的 id */
export function normalizeSubscriptions(list, catalog = HOT_CATALOG_FALLBACK) {
  const valid = new Set(catalog.map((item) => item.id))
  const seen = new Set()
  const result = []
  ;(Array.isArray(list) ? list : []).forEach((raw) => {
    const key = String(raw || '')
    const id = HOT_LEGACY_ALIASES[key] || key
    if (!valid.has(id) || seen.has(id)) return
    seen.add(id)
    result.push(id)
  })
  return result
}
