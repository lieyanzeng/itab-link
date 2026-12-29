import { useEffect, useRef, useState } from 'react'
import { useConfig } from '../store/ConfigContext'
import { WALLPAPERS } from '../config/defaults'
import { DYNAMIC_WALLPAPERS } from '../config/wallpapers'
import { resolveWallpaperImageUrl } from '../utils/image'
import { useAssetUrl } from '../utils/useAssetUrl'

/** 壁纸配置 → 单层背景的内联样式、是否动态壁纸与用于比较的指纹 */
function resolveLayer(wallpaper, imageUrl) {
  const style = {}
  let animated = false
  let key = ''

  if (wallpaper.type === 'color') {
    style.backgroundColor = wallpaper.color || '#0b0d12'
    key = `color|${wallpaper.color || ''}`
  } else if ((wallpaper.type === 'image' || wallpaper.type === 'bing') && wallpaper.image) {
    if (imageUrl) {
      style.backgroundImage = `url("${resolveWallpaperImageUrl(imageUrl)}")`
      style.backgroundSize = 'cover'
      style.backgroundPosition = 'center'
      key = `${wallpaper.type}|${wallpaper.image}|${imageUrl}`
    } else {
      // IndexedDB 资源尚未解析完成：先保持空白背景，加载后再淡入，避免闪回内置渐变
      key = `${wallpaper.type}|${wallpaper.image}|pending`
    }
  } else if (wallpaper.type === 'dynamic') {
    // 动态壁纸：CSS 渐变动画，由 .bg-layer.is-animated 驱动背景位移
    const preset = DYNAMIC_WALLPAPERS.find((item) => item.key === wallpaper.presetKey) || DYNAMIC_WALLPAPERS[0]
    style.backgroundImage = preset.css
    animated = true
    key = `dynamic|${preset.key}`
  } else {
    const preset = WALLPAPERS.find((item) => item.key === wallpaper.presetKey) || WALLPAPERS[0]
    style.backgroundImage = preset.css
    key = `preset|${preset.key}`
  }

  return { style, animated, key }
}

/**
 * 背景层：壁纸切换走「叠层交叉淡入」——新壁纸层盖在旧层上淡入（.is-current 播 bgCrossfade），
 * 旧层垫在下面，淡入结束（animationend 或 900ms 兜底）后移除，最多同时保留两层。
 */
export default function Background() {
  const { config } = useConfig()
  const wallpaper = config.wallpaper || {}
  const wallpaperImageUrl = useAssetUrl(
    wallpaper.type === 'image' || wallpaper.type === 'bing' ? wallpaper.image : '',
  )
  const current = resolveLayer(wallpaper, wallpaperImageUrl)
  const [layers, setLayers] = useState(() => [{ ...current, id: 0 }])
  const nextIdRef = useRef(1)
  const topId = layers[layers.length - 1].id

  // 壁纸变化：旧层垫底、新层叠上来淡入
  useEffect(() => {
    setLayers((list) => {
      if (list[list.length - 1].key === current.key) return list
      return [list[list.length - 1], { ...current, id: nextIdRef.current++ }]
    })
    // 只在壁纸指纹变化时追加层
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.key])

  // 兜底：动画事件没触发（如页面在后台）时也移除旧层
  useEffect(() => {
    if (layers.length < 2) return undefined
    const timer = window.setTimeout(() => setLayers((list) => list.slice(-1)), 900)
    return () => window.clearTimeout(timer)
  }, [layers])

  const blur = Math.min(24, Math.max(0, Number(wallpaper.blur) || 0))
  const dim = Math.min(100, Math.max(0, Number(wallpaper.dim) || 0))
  const filterStyle = { filter: blur ? `blur(${blur}px)` : undefined, transform: blur ? 'scale(1.06)' : undefined }

  return (
    <>
      {layers.map((layer) => {
        const isTop = layer.id === topId
        return (
          <div
            key={layer.id}
            className={`bg-layer${layer.animated ? ' is-animated' : ''}${isTop ? ' is-current' : ''}`}
            style={{ ...layer.style, ...filterStyle }}
            onAnimationEnd={isTop ? () => setLayers((list) => list.slice(-1)) : undefined}
          />
        )
      })}
      <div className="bg-veil" style={{ opacity: dim / 100 }} />
      <div className="bg-glow" />
    </>
  )
}
