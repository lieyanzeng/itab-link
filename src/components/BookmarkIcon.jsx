import { useState } from 'react'
import { faviconUrl, letterGradient, siteLetter } from '../utils/format'
import '@/styles/BookmarkIcon.css'

export const EMPTY_ICON = { type: 'auto', value: '', color: '' }

/** 图标指纹：图标或网址变化时重挂载，重置「加载失败」状态 */
export const iconSignature = (icon = EMPTY_ICON, url = '') =>
  `${icon.type}-${(icon.value || '').length}-${icon.color || ''}-${url}`

/** 单个收藏图标：自定义图片 / Emoji / 文字，未设置或加载失败时回退站点 favicon 与首字母 */
export default function BookmarkIcon({ item }) {
  const [broken, setBroken] = useState(false)
  const icon = item.icon || EMPTY_ICON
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

  const isCustomImage = icon.type === 'image' && icon.value
  const src = isCustomImage ? icon.value : faviconUrl(item.url)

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
