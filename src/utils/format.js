export const pad = (value) => String(value).padStart(2, '0')

/** 根据小时返回问候语 */
export function greetingOf(date = new Date()) {
  const hour = date.getHours()
  if (hour < 5) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  if (hour < 23) return '晚上好'
  return '夜深了'
}

const WEEK_TEXT = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

/** 中文日期：2026年12月22日 星期二 */
export function dateText(date = new Date()) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${WEEK_TEXT[date.getDay()]}`
}

/** 农历文本，浏览器不支持时回退空串 */
export function lunarText(date = new Date()) {
  try {
    const formatted = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' }).format(date)
    return formatted.replace(/\s/g, '')
  } catch (error) {
    return ''
  }
}

/** 生成站点 favicon 地址（失败时由 UI 回退为字母图标） */
export function faviconUrl(url) {
  try {
    const host = new URL(url).hostname
    return `https://www.google.com/s2/favicons?domain=${host}&sz=64`
  } catch (error) {
    return ''
  }
}

/** 提取站点名称首字符 */
export function siteLetter(name, url) {
  const source = (name || '').trim()
  if (source) return source.slice(0, 1).toUpperCase()
  try {
    return new URL(url).hostname.replace(/^www\./, '').slice(0, 1).toUpperCase()
  } catch (error) {
    return '?'
  }
}

/** 字符串 → 稳定色相，用于字母图标渐变 */
export function hueOf(text = '') {
  let hash = 0
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 360
  return hash
}

export function letterGradient(text) {
  const hue = hueOf(text)
  return `linear-gradient(135deg, hsl(${hue} 62% 62%), hsl(${(hue + 46) % 360} 66% 48%))`
}

/** 把输入当成网址直连：包含协议或形如 xxx.com */
export function looksLikeUrl(input) {
  const value = input.trim()
  if (!value || /\s/.test(value)) return false
  if (/^https?:\/\//i.test(value)) return true
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(value)
}

export function normalizeUrl(input) {
  const value = input.trim()
  if (!/^https?:\/\//i.test(value)) return `https://${value}`
  return value
}
