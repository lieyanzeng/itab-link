/**
 * 解析壁纸图片地址：Bing 缩略图地址（bing.com/th?id=...&w=230&h=129）会按当前屏幕分辨率
 * 自动升级为高清原图，避免被 background-size: cover 放大后发糊。
 */
export function resolveWallpaperImageUrl(rawUrl) {
  const input = String(rawUrl || '').trim()
  if (!/^https?:\/\//i.test(input)) return input

  let url
  try {
    url = new URL(input)
  } catch {
    return input
  }

  const isBingThumb = /(^|\.)bing\.(com|net)$/i.test(url.hostname) && /^\/+th\/?$/i.test(url.pathname)
  if (!isBingThumb || !url.searchParams.get('id')) return input

  // 不带 w/h 参数的地址返回的就是原图，无需处理
  if (!url.searchParams.has('w') && !url.searchParams.has('h')) return input

  const screenWidth = typeof window !== 'undefined' ? Math.max(window.screen?.width || 0, window.innerWidth || 0) : 0
  const dpr = typeof window !== 'undefined' ? Math.min(Math.max(window.devicePixelRatio || 1, 1), 2) : 1
  const viewportWidth = screenWidth || 1920
  const targetWidth = Math.min(3840, Math.max(1920, Math.round(viewportWidth * dpr)))
  const targetHeight = Math.round((targetWidth * 9) / 16)

  const currentWidth = Number(url.searchParams.get('w')) || 0
  const currentHeight = Number(url.searchParams.get('h')) || 0
  if (currentWidth >= targetWidth && currentHeight >= targetHeight) return input

  url.pathname = '/th'
  url.searchParams.set('w', String(targetWidth))
  url.searchParams.set('h', String(targetHeight))
  return url.toString()
}

/** 估算 data URL 解码后的二进制体积（字节） */
export function dataUrlBytes(dataUrl) {
  const text = String(dataUrl || '')
  const comma = text.indexOf(',')
  if (comma < 0) return text.length * 2
  const base64 = text.slice(comma + 1)
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding)
}

let webpEncodeSupport

/** 检测浏览器 canvas 是否支持 WebP 编码（体积通常比 JPEG 小 25%~40%） */
function supportsWebpEncode() {
  if (webpEncodeSupport !== undefined) return webpEncodeSupport
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    webpEncodeSupport = canvas.toDataURL('image/webp').startsWith('data:image/webp')
  } catch {
    webpEncodeSupport = false
  }
  return webpEncodeSupport
}

/**
 * 把图片压成受控体积的 data URL：
 * - 先按 maxWidth / maxHeight 等比缩放；
 * - 有损格式优先 WebP，不支持时回退 JPEG；
 * - 超过 maxBytes 时逐步降低质量，仍超标再缩小分辨率，避免撑爆 localStorage。
 */
function compressImageElement(image, { maxWidth, maxHeight, quality, maxBytes, allowAlpha }) {
  const sourceWidth = image.naturalWidth || image.width || 1
  const sourceHeight = image.naturalHeight || image.height || 1
  const limitWidth = maxWidth > 0 ? maxWidth : sourceWidth
  const limitHeight = maxHeight > 0 ? maxHeight : sourceHeight
  const webp = supportsWebpEncode()
  const mime = allowAlpha ? (webp ? 'image/webp' : 'image/png') : (webp ? 'image/webp' : 'image/jpeg')
  const canAdjustQuality = mime !== 'image/png'

  let scale = Math.min(1, limitWidth / sourceWidth, limitHeight / sourceHeight)
  let smallest = ''
  for (let round = 0; round < 5; round += 1) {
    const width = Math.max(1, Math.round(sourceWidth * scale))
    const height = Math.max(1, Math.round(sourceHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('图片处理失败')
    if (!allowAlpha) {
      // JPEG 不支持透明通道，透明区域按深色底处理，避免出现白块
      ctx.fillStyle = '#0b0d12'
      ctx.fillRect(0, 0, width, height)
    }
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, width, height)

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const q = canAdjustQuality ? Math.max(0.4, quality - attempt * 0.1) : undefined
      const url = canvas.toDataURL(mime, q)
      if (!smallest || url.length < smallest.length) smallest = url
      if (dataUrlBytes(url) <= maxBytes) return url
      if (!canAdjustQuality || q <= 0.4) break
    }
    scale *= 0.82
  }
  return smallest
}

/**
 * 读取本地图片并压缩为 data URL，控制 localStorage 占用。
 * 默认值面向壁纸：1920×1200、目标 700KB 以内；图标请传 allowAlpha: true 保留透明通道。
 */
export function readImageAsDataUrl(
  file,
  { maxWidth = 1920, maxHeight = 1200, quality = 0.86, maxBytes = 700 * 1024, allowAlpha = false } = {},
) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const image = new Image()
      image.onload = () => {
        try {
          resolve(compressImageElement(image, { maxWidth, maxHeight, quality, maxBytes, allowAlpha }))
        } catch (error) {
          reject(error instanceof Error ? error : new Error('图片处理失败'))
        }
      }
      image.onerror = () => reject(new Error('图片解析失败'))
      image.src = String(reader.result)
    }
    reader.onerror = () => reject(new Error('图片读取失败'))
    reader.readAsDataURL(file)
  })
}
