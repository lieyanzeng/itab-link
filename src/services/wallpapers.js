/**
 * 壁纸库远程数据源：
 * - 必应壁纸：bing.biturl.top（支持跨域，按 index 取历史每日壁纸），失败回退 api.codelife.cc 今日单图
 * - Wallhaven：wallhaven.cc 公开 API（支持跨域，16:9 排行榜）
 * 统一做 localStorage 缓存（6 小时）与过期缓存降级，接口不可用时不阻塞壁纸库其它分类。
 */

export const WALLPAPER_CACHE_KEY = 'itab.wallpaper.cache.v1'
const TTL = 6 * 60 * 60 * 1000
const BING_COUNT = 12
const BING_API = 'https://bing.biturl.top/'
const BING_FALLBACK = 'https://api.codelife.cc/api/bing?lang=cn'
const WALLHAVEN_API = 'https://wallhaven.cc/api/v1/search'

/** 本地日期 → 必应风格的 YYYYMMDD */
export function formatBingDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}${month}${day}`
}

function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(WALLPAPER_CACHE_KEY) || '{}')
    return raw && typeof raw === 'object' ? raw : {}
  } catch {
    return {}
  }
}

function writeCache(patch) {
  try {
    localStorage.setItem(WALLPAPER_CACHE_KEY, JSON.stringify({ ...readCache(), ...patch }))
  } catch {
    /* 缓存写入失败不影响主流程 */
  }
}

/** 带超时的 JSON 请求 */
async function fetchJson(url, timeout = 9000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

/** 必应 th 接口按宽高生成缩略图，避免图库一次性拉取 12 张 1920 原图 */
export function bingThumb(url, width = 480, height = 270) {
  if (!url) return ''
  if (!/bing\.(com|net)\/th/i.test(url)) return url
  const join = url.includes('?') ? '&' : '?'
  return `${url}${join}w=${width}&h=${height}`
}

/** 必应 1920 原图 → 4K UHD 地址 */
export function bingUhd(url) {
  if (!url) return ''
  return url.replace(/_\d{3,4}x\d{3,4}\.jpg(\?|$)/i, '_UHD.jpg$1')
}

function mapBingItem(raw) {
  const full = raw.url
  const date = raw.end_date || raw.start_date || ''
  return {
    id: `bing-${raw.start_date || date || full}`,
    source: 'bing',
    type: 'bing',
    full,
    thumb: bingThumb(full, 480, 270),
    thumbBig: bingThumb(full, 640, 400),
    uhd: bingUhd(full),
    copyright: raw.copyright || '',
    date,
    startDate: raw.start_date || '',
  }
}

async function requestBing() {
  const requests = Array.from({ length: BING_COUNT }, (_, index) =>
    fetchJson(`${BING_API}?resolution=1920&format=json&index=${index}&mkt=zh-CN`, 9000)
      .then((data) => (data && data.url ? mapBingItem(data) : null))
      .catch(() => null),
  )
  const list = (await Promise.all(requests)).filter(Boolean)
  const seen = new Set()
  const items = list.filter((item) => {
    const key = item.startDate || item.full
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (items.length) return items
  // 回退：今日热榜同源的必应单图接口
  const fallback = await fetchJson(BING_FALLBACK, 9000)
  const data = fallback?.data
  if (!data?.fullSrc) throw new Error('必应壁纸接口无数据')
  const full = data.fullSrc.replace(/([^:])\/{2,}/g, '$1/')
  return [
    mapBingItem({
      url: full,
      start_date: data.enddate || '',
      end_date: data.enddate || '',
      copyright: data.copyright || '',
    }),
  ]
}

/** 获取必应壁纸列表：{ items, stale, error } */
export async function fetchBingWallpapers({ force = false } = {}) {
  const cache = readCache().bing
  const fresh = cache && Array.isArray(cache.items) && cache.items.length && Date.now() - cache.at < TTL
  if (!force && fresh) return { items: cache.items, stale: false, error: '' }
  try {
    const items = await requestBing()
    writeCache({ bing: { at: Date.now(), items } })
    return { items, stale: false, error: '' }
  } catch (error) {
    if (cache && Array.isArray(cache.items) && cache.items.length) {
      return { items: cache.items, stale: true, error: '' }
    }
    return { items: [], stale: false, error: '必应壁纸加载失败，请检查网络后重试' }
  }
}

/** 每日自动更新：只取今日必应图（优先缓存里的今日项，其次请求 index=0） */
export async function fetchBingToday() {
  const today = formatBingDate()
  const cache = readCache().bing
  if (cache && Array.isArray(cache.items)) {
    const hit = cache.items.find((item) => item.date === today)
    if (hit) return hit
  }
  try {
    const data = await fetchJson(`${BING_API}?resolution=1920&format=json&index=0&mkt=zh-CN`, 8000)
    if (data?.url) return mapBingItem(data)
  } catch {
    /* 继续回退 */
  }
  try {
    const fallback = await fetchJson(BING_FALLBACK, 8000)
    const data = fallback?.data
    if (data?.fullSrc) {
      const full = data.fullSrc.replace(/([^:])\/{2,}/g, '$1/')
      return mapBingItem({
        url: full,
        start_date: data.enddate || '',
        end_date: data.enddate || '',
        copyright: data.copyright || '',
      })
    }
  } catch {
    /* 全部失败返回 null，保留当前壁纸 */
  }
  return null
}

function mapWallhavenItem(raw) {
  return {
    id: `wallhaven-${raw.id}`,
    source: 'wallhaven',
    type: 'image',
    full: raw.path,
    thumb: raw.thumbs?.large || raw.thumbs?.original || raw.path,
    resolution: raw.resolution || '',
    colors: Array.isArray(raw.colors) ? raw.colors.slice(0, 3) : [],
  }
}

/** 获取 Wallhaven 16:9 排行榜：{ items, stale, error } */
export async function fetchWallhavenWallpapers({ page = 1, force = false } = {}) {
  const cache = readCache().wallhaven
  const hit = cache && cache.page === page && Array.isArray(cache.items) && cache.items.length
  if (!force && hit && Date.now() - cache.at < TTL) return { items: cache.items, stale: false, error: '' }
  try {
    const url = `${WALLHAVEN_API}?categories=111&purity=100&sorting=toplist&atleast=1920x1080&ratios=16x9&page=${page}`
    const data = await fetchJson(url, 10000)
    const items = (Array.isArray(data?.data) ? data.data : []).map(mapWallhavenItem)
    if (!items.length) throw new Error('Wallhaven 无数据')
    writeCache({ wallhaven: { at: Date.now(), page, items } })
    return { items, stale: false, error: '' }
  } catch (error) {
    if (hit) return { items: cache.items, stale: true, error: '' }
    return { items: [], stale: false, error: 'Wallhaven 暂时无法访问，请检查网络或稍后重试' }
  }
}
