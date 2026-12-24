import { useEffect, useState } from 'react'
import { HOT_BRAND_STYLES } from '../config/hotCatalog'

/** 品牌图标（白色图形）：微信 / 抖音 / 微博 / 百度 / 哔哩哔哩（图标图片加载失败时回退） */
const BRAND_GLYPHS = {
  weixin: (
    <svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
      <path d="M9.5 4.3c-3.5 0-6.3 2.3-6.3 5.1 0 1.6.9 3 2.3 4l-.6 2 2.2-1.1c.7.2 1.5.3 2.4.3h.5c-.1-.4-.2-.8-.2-1.2 0-2.7 2.6-4.8 5.8-4.8h.4c-.7-2.5-3.3-4.3-6.5-4.3z" />
      <path d="M15.6 10c-2.7 0-4.9 1.8-4.9 4s2.2 4 4.9 4c.6 0 1.2-.1 1.7-.2l1.8.9-.5-1.6c1.1-.8 1.9-1.9 1.9-3.1 0-2.2-2.2-4-4.9-4z" />
      <circle cx="7.3" cy="8.2" r=".85" fill="var(--hp-bg, #07c160)" />
      <circle cx="11.7" cy="8.2" r=".85" fill="var(--hp-bg, #07c160)" />
      <circle cx="14.1" cy="13.3" r=".7" fill="var(--hp-bg, #07c160)" />
      <circle cx="17.3" cy="13.3" r=".7" fill="var(--hp-bg, #07c160)" />
    </svg>
  ),
  douyin: (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14.4 3.4h-2.5v11.2a2.7 2.7 0 1 1-2.7-2.7c.3 0 .6 0 .8.1V9.5a5.2 5.2 0 1 0 4.4 5.1V8.2c.9.7 2.1 1.1 3.3 1.1V6.8c-1.8 0-3.3-1.5-3.3-3.4z" fill="#fff" />
      <path d="M13.2 4.2h1.1c.3 1.3 1.2 2.3 2.5 2.7" stroke="#25f4ee" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M15.5 6.6v7.8" stroke="#fe2c55" strokeWidth="1" strokeLinecap="round" opacity=".8" />
    </svg>
  ),
  weibo: (
    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeLinecap="round" aria-hidden="true">
      <ellipse cx="10.2" cy="13.8" rx="6.2" ry="4.4" strokeWidth="1.6" />
      <circle cx="9.8" cy="14.2" r="1.9" fill="#fff" stroke="none" />
      <path d="M16.5 6.4c1.9.3 3.4 1.7 3.9 3.6" strokeWidth="1.6" />
      <path d="M15.9 9.3c.9.1 1.6.8 1.8 1.7" strokeWidth="1.5" />
    </svg>
  ),
  baidu: (
    <svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
      <ellipse cx="6.1" cy="9.4" rx="1.7" ry="2.1" transform="rotate(-20 6.1 9.4)" />
      <ellipse cx="9.9" cy="6.4" rx="1.7" ry="2.2" />
      <ellipse cx="14.1" cy="6.6" rx="1.7" ry="2.2" transform="rotate(12 14.1 6.6)" />
      <ellipse cx="17.9" cy="9.7" rx="1.7" ry="2.1" transform="rotate(22 17.9 9.7)" />
      <path d="M12 10.3c-2.6 0-4.8 2.1-4.8 4.4 0 1.7 1.4 2.8 3 2.8.7 0 1.2-.2 1.8-.2s1.1.2 1.8.2c1.6 0 3-1.1 3-2.8 0-2.3-2.2-4.4-4.8-4.4z" />
    </svg>
  ),
  bilibili: (
    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.6" y="7" width="16.8" height="12" rx="3.2" />
      <path d="M8.2 3.6l2.3 2.5M15.8 3.6l-2.3 2.5" />
      <path d="M9.3 11.4v2.4M14.7 11.4v2.4" />
    </svg>
  ),
}

const FALLBACK_COLORS = ['#4f7cff', '#ff6a3d', '#12a594', '#8b5cf6', '#e5484d', '#f59e0b', '#0ea5e9', '#ec4899']

/** 没有品牌配置的平台：按名称哈希取一个稳定的底色 */
function fallbackColor(seed) {
  let hash = 0
  const text = String(seed || '')
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length]
}

/** 文字图标：英文 / 数字开头取前两位（36氪 → 36、IT之家 → IT），其余取首字 */
function shortGlyph(name) {
  const text = String(name || '').trim()
  const match = /^[A-Za-z0-9]{1,2}/.exec(text)
  if (match) return match[0].toUpperCase()
  return text.slice(0, 1) || '热'
}

/**
 * 热搜平台图标：优先展示接口目录返回的平台图标（img），加载失败或缺失时回退到
 * 品牌色圆角底 + 白色矢量 / 文字图标（内置兜底，离线也能正常显示）。
 */
export default function HotPlatformIcon({ platform, size = 24, className = '' }) {
  const [failed, setFailed] = useState(false)
  const id = platform?.id || ''

  useEffect(() => {
    setFailed(false)
  }, [id])

  if (!platform) return null

  const style = HOT_BRAND_STYLES[id] || {}
  const brand = style.key ? BRAND_GLYPHS[style.key] : null
  const glyph = style.glyph || shortGlyph(platform.name)
  const showImg = Boolean(platform.icon) && !failed
  const boxStyle = {
    width: size,
    height: size,
    borderRadius: Math.max(6, Math.round(size * 0.3)),
    fontSize: Math.max(9, Math.round(size * (String(glyph).length > 1 ? 0.42 : 0.52))),
    ...(showImg ? {} : { backgroundColor: style.color || fallbackColor(platform.name || id) }),
  }

  return (
    <span
      className={`hp-icon hp-${style.key || 'generic'}${showImg ? ' is-img' : ''}${className ? ` ${className}` : ''}`}
      style={boxStyle}
      aria-hidden="true"
    >
      {showImg ? (
        <img src={platform.icon} alt="" loading="lazy" draggable={false} onError={() => setFailed(true)} />
      ) : (
        brand || glyph
      )}
    </span>
  )
}
