import { CONFIG_VERSION } from '../config/defaults'

/** 同步时剥离体积较大的本地上传壁纸，避免同步码过长 */
export function buildExportPayload(config) {
  const payload = JSON.parse(JSON.stringify(config))
  payload.version = CONFIG_VERSION
  if (payload.wallpaper) {
    payload.wallpaper.image = payload.wallpaper.type === 'image' ? '' : payload.wallpaper.image
    if (payload.wallpaper.type === 'image' && payload.wallpaper.image === '') {
      payload.wallpaper.type = 'preset'
      payload.wallpaper.presetKey = payload.wallpaper.presetKey || 'aurora'
    }
  }
  payload.meta = { ...payload.meta, syncedAt: new Date().toISOString() }
  return payload
}

export function downloadConfig(config) {
  const payload = buildExportPayload(config)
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

export function readConfigFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('格式不正确')
        if (!('bookmarks' in parsed) && !('wallpaper' in parsed) && !('search' in parsed)) {
          throw new Error('不是有效的 iTab 配置文件')
        }
        resolve(parsed)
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

/** 生成跨设备同步码 */
export function makeSyncCode(config) {
  return SYNC_PREFIX + encodeBase64(JSON.stringify(buildExportPayload(config)))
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

export function storageUsage() {
  let bytes = 0
  try {
    bytes = new Blob([localStorage.getItem('itab.newtab.config.v1') || '']).size
  } catch (error) {
    bytes = 0
  }
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}
