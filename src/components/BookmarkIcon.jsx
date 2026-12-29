import { useState } from 'react'
import { faviconUrl, letterGradient, siteLetter } from '../utils/format'
import { useAssetUrl } from '../utils/useAssetUrl'
import '@/styles/BookmarkIcon.css'

export const EMPTY_ICON = { type: 'auto', value: '', color: '' }

/** 图标指纹：图标或网址变化时重挂载，重置「加载失败」状态；资源引用保留完整 id，旧 data URL 只取摘要 */
export const iconSignature = (icon = EMPTY_ICON, url = '') => {
  const value = String(icon.value || '')
  const digest = value.length > 64 ? `${value.length}-${value.slice(0, 24)}-${value.slice(-16)}` : value
  return `${icon.type}-${digest}-${icon.color || ''}-${url}`
}

/** 单个收藏图标：自定义图片 / Emoji / 文字，未设置或加载失败时回退站点 favicon 与首字母 */
export default function BookmarkIcon({ item }) {
  const [broken, setBroken] = useState(false)
  const icon = item.icon || EMPTY_ICON
  const customImageUrl = useAssetUrl(icon.type === 'image' ? icon.value : '')
  const gradient = letterGradient(item.name || item.url || '')

  if (icon.type === 'emoji' && icon.value) {
    return (
      <span className="bm-icon" style={{ background: icon.color || 'rgba(255, 255, 255, 0.92)' }}>
        <span className="bm-emoji">{icon.value}</span>
      </span>
    )
  }

  if (icon.type === 'letter' && icon.value) {
    return (
      <span className="bm-icon" style={{ background: icon.color || gradient }}>
        <span className="bm-letter">{icon.value}</span>
      </span>
    )
  }

  const isCustomImage = icon.type === 'image' && Boolean(icon.value)
  const src = isCustomImage ? customImageUrl : faviconUrl(item.url)

  if (!broken && src) {
    return (
      <span className="bm-icon">
        <img
          src={src}
          alt=""
          loading="lazy"
          className={isCustomImage ? 'is-cover' : ''}
          onError={() => setBroken(true)}
        />
      </span>
    )
  }

  return (
    <span className="bm-icon" style={{ background: gradient }}>
      <span className="bm-letter">{siteLetter(item.name, item.url)}</span>
    </span>
  )
}
