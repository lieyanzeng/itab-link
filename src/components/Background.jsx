import { useConfig } from '../store/ConfigContext'
import { WALLPAPERS } from '../config/defaults'
import { DYNAMIC_WALLPAPERS } from '../config/wallpapers'
import { resolveWallpaperImageUrl } from '../utils/image'

export default function Background() {
  const { config } = useConfig()
  const wallpaper = config.wallpaper || {}
  const style = {}
  let animated = false

  if (wallpaper.type === 'color') {
    style.backgroundColor = wallpaper.color || '#0b0d12'
  } else if ((wallpaper.type === 'image' || wallpaper.type === 'bing') && wallpaper.image) {
    style.backgroundImage = `url("${resolveWallpaperImageUrl(wallpaper.image)}")`
    style.backgroundSize = 'cover'
    style.backgroundPosition = 'center'
  } else if (wallpaper.type === 'dynamic') {
    // 动态壁纸：CSS 渐变动画，由 .bg-layer.is-animated 驱动背景位移
    const preset = DYNAMIC_WALLPAPERS.find((item) => item.key === wallpaper.presetKey) || DYNAMIC_WALLPAPERS[0]
    style.backgroundImage = preset.css
    animated = true
  } else {
    const preset = WALLPAPERS.find((item) => item.key === wallpaper.presetKey) || WALLPAPERS[0]
    style.backgroundImage = preset.css
  }

  const blur = Math.min(24, Math.max(0, Number(wallpaper.blur) || 0))
  const dim = Math.min(100, Math.max(0, Number(wallpaper.dim) || 0))

  return (
    <>
      <div
        className={`bg-layer${animated ? ' is-animated' : ''}`}
        style={{
          ...style,
          filter: blur ? `blur(${blur}px)` : undefined,
          transform: blur ? 'scale(1.06)' : undefined,
        }}
      />
      <div className="bg-veil" style={{ opacity: dim / 100 }} />
      <div className="bg-glow" />
    </>
  )
}
