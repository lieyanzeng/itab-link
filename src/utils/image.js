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

/** 读取本地图片并等比压缩，控制 localStorage 占用 */
export function readImageAsDataUrl(file, { maxWidth = 1920, quality = 0.86 } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const image = new Image()
      image.onload = () => {
        const scale = Math.min(1, maxWidth / image.width)
        const width = Math.round(image.width * scale)
        const height = Math.round(image.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(image, 0, 0, width, height)
        const isPng = /image\/png/i.test(file.type)
        resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', quality))
      }
      image.onerror = () => reject(new Error('图片解析失败'))
      image.src = String(reader.result)
    }
    reader.onerror = () => reject(new Error('图片读取失败'))
    reader.readAsDataURL(file)
  })
}
