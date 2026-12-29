import { CONFIG_VERSION } from '../config/defaults'
import { hydrateAssetRefs } from './assets'

/** 导出 / 同步：先把 IndexedDB 资源引用还原为 data URL，再剥离体积较大的本地上传壁纸，避免同步码过长 */
export async function buildExportPayload(config) {
  const payload = await hydrateAssetRefs(config)
  payload.version = CONFIG_VERSION
  if (payload.wallpaper) {
    payload.wallpaper.image = payload.wallpaper.type === 'image' ? '' : payload.wallpaper.image
    if (payload.wallpaper.type === 'image' && payload.wallpaper.image === '') {
      payload.wallpaper.type = 'preset'
      payload.wallpaper.presetKey = payload.wallpaper.presetKey || 'aurora'
    }
  }
  payload.meta = { ...payload.meta, syncedAt: new Date().toISOString() }
  // 授权码不进入导出文件 / 同步码，避免泄露
  if (payload.webdav) payload.webdav = { ...payload.webdav, password: '' }
  return payload
}

export async function downloadConfig(config) {
  const payload = await buildExportPayload(config)
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `itab-config-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  return payload
}

/** 校验一份解析后的对象是否像 iTab 配置（导入文件与云端备份共用） */
function assertConfigLike(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('格式不正确')
  if (!('bookmarks' in parsed) && !('wallpaper' in parsed) && !('search' in parsed)) {
    throw new Error('不是有效的 iTab 配置文件')
  }
  return parsed
}

export function readConfigFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        resolve(assertConfigLike(JSON.parse(String(reader.result))))
      } catch (error) {
        reject(error)
      }
    }
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsText(file)
  })
}

const SYNC_PREFIX = 'ITAB1-'

function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

function decodeBase64(base64) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

/** 生成跨设备同步码（会先把 IndexedDB 图片还原为 data URL） */
export async function makeSyncCode(config) {
  const payload = await buildExportPayload(config)
  return SYNC_PREFIX + encodeBase64(JSON.stringify(payload))
}

/** 解析同步码 */
export function parseSyncCode(code) {
  const trimmed = code.trim().replace(/\s+/g, '')
  if (!trimmed.startsWith(SYNC_PREFIX)) throw new Error('同步码格式不正确')
  const json = decodeBase64(trimmed.slice(SYNC_PREFIX.length))
  const parsed = JSON.parse(json)
  if (!parsed || typeof parsed !== 'object') throw new Error('同步码内容无效')
  return parsed
}

export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return true
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  const ok = document.execCommand('copy')
  textarea.remove()
  return ok
}

/** ============ WebDAV 云端备份 ============ */

const WEBDAV_DIR = 'itab'
const WEBDAV_FILE = 'itab-config.json'

/** 服务器地址末尾统一去斜杠后拼接，避免出现重复 / */
function webdavDirUrl(serverUrl) {
  const base = String(serverUrl || '').trim().replace(/\/+$/, '')
  if (!/^https?:\/\//i.test(base)) throw new Error('服务器地址需以 http:// 或 https:// 开头')
  return `${base}/${WEBDAV_DIR}`
}

function webdavAuthHeader(account) {
  return `Basic ${encodeBase64(`${account.username || ''}:${account.password || ''}`)}`
}

async function webdavFetch(url, options) {
  try {
    return await fetch(url, options)
  } catch (error) {
    console.warn('[iTab] WebDAV 请求失败', error)
    throw new Error('无法连接 WebDAV 服务器：请检查地址与网络。坚果云等网盘不允许浏览器跨域直连（CORS），可改用 Alist 等支持跨域的 WebDAV')
  }
}

function webdavErrorMessage(status) {
  if (status === 401 || status === 403) return '账号或授权码不正确（坚果云需使用「应用密码」）'
  if (status === 404) return '云端还没有备份文件，请先上传备份'
  if (status === 409) return '云端目录创建失败，请确认网盘允许创建文件夹'
  if (status === 507) return '网盘空间不足，备份未保存'
  return `WebDAV 服务器响应异常（${status}）`
}

/** 上传全部配置到 WebDAV（保留壁纸与授权码，云端文件本身受网盘账号保护），返回备份时间 */
export async function backupToWebdav(config) {
  const account = config.webdav || {}
  const dirUrl = webdavDirUrl(account.url)
  const headers = { Authorization: webdavAuthHeader(account) }
  // 先确保远端目录存在；405/409 通常表示目录已存在，直接忽略
  try {
    const made = await webdavFetch(dirUrl, { method: 'MKCOL', headers })
    if (!made.ok && ![405, 409].includes(made.status)) {
      console.warn(`[iTab] WebDAV 目录创建返回 ${made.status}，将继续尝试上传`)
    }
  } catch (error) {
    console.warn('[iTab] WebDAV 目录创建被跳过，将继续尝试上传', error.message)
  }
  // WebDAV 备份保留壁纸：先把 IndexedDB 资源引用还原为 data URL，保证换设备可恢复
  const payload = await hydrateAssetRefs(config)
  payload.version = CONFIG_VERSION
  payload.meta = { ...payload.meta, syncedAt: new Date().toISOString() }
  payload.webdav = { ...payload.webdav, lastBackupAt: payload.meta.syncedAt }
  const res = await webdavFetch(`${dirUrl}/${WEBDAV_FILE}`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json;charset=utf-8' },
    body: JSON.stringify(payload, null, 2),
  })
  if (!res.ok) throw new Error(webdavErrorMessage(res.status))
  return payload.meta.syncedAt
}

/** 从 WebDAV 拉取云端备份，校验通过后返回配置对象 */
export async function restoreFromWebdav(account) {
  const res = await webdavFetch(`${webdavDirUrl(account.url)}/${WEBDAV_FILE}`, {
    method: 'GET',
    headers: { Authorization: webdavAuthHeader(account) },
  })
  if (!res.ok) throw new Error(webdavErrorMessage(res.status))
  let parsed
  try {
    parsed = JSON.parse(await res.text())
  } catch {
    throw new Error('云端备份文件不是合法 JSON')
  }
  try {
    return assertConfigLike(parsed)
  } catch (error) {
    throw new Error(`云端备份无效：${error.message}`)
  }
}

/** 测试 WebDAV 连通性，返回 { ok, detail } 供 UI 展示，不抛异常 */
export async function probeWebdav(account) {
  try {
    const res = await webdavFetch(webdavDirUrl(account.url), {
      method: 'PROPFIND',
      headers: { Authorization: webdavAuthHeader(account), Depth: '0' },
    })
    if (res.ok) return { ok: true, detail: '连接成功，账号可用' }
    if (res.status === 404) return { ok: true, detail: '连接成功，上传时会自动创建 itab 目录' }
    if (res.status === 401 || res.status === 403) return { ok: false, detail: '账号或授权码不正确' }
    return { ok: false, detail: `服务器响应异常（${res.status}）` }
  } catch (error) {
    return { ok: false, detail: error.message || '连接失败' }
  }
}

/** localStorage 常见单源配额（约 5MB），用于展示占用比例 */
const STORAGE_LIMIT_BYTES = 5 * 1024 * 1024

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

/** 估算本应用在 localStorage 中的总占用（配置 + 壁纸/热搜缓存），按 UTF-16 字符宽度保守计算 */
export function storageUsage() {
  let totalChars = 0
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (!key || !key.startsWith('itab.')) continue
      totalChars += (localStorage.getItem(key) || '').length
    }
  } catch {
    totalChars = 0
  }
  const bytes = totalChars * 2
  return `${formatBytes(bytes)} / 约 ${formatBytes(STORAGE_LIMIT_BYTES)}`
}

/** 浏览器估算的总占用（包含 IndexedDB 图片），不支持时回退到 localStorage 统计 */
export async function estimateStorageUsage() {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const { usage, quota } = await navigator.storage.estimate()
      if (Number.isFinite(usage)) {
        const quotaText = Number.isFinite(quota) && quota > 0 ? ` / 浏览器配额 ${formatBytes(quota)}` : ''
        return `${formatBytes(usage)}${quotaText}`
      }
    }
  } catch {
    /* 忽略估算失败 */
  }
  return storageUsage()
}
