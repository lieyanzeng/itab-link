import { useConfig } from '../store/ConfigContext'
import { WALLPAPERS } from '../config/defaults'
import { resolveWallpaperImageUrl } from '../utils/image'

export default function Background() {
  const { config } = useConfig()
  const wallpaper = config.wallpaper || {}
  const style = {}

  if (wallpaper.type === 'color') {
    style.backgroundColor = wallpaper.color || '#0b0d12'
  } else if (wallpaper.type === 'image' && wallpaper.image) {
    style.backgroundImage = `url("${resolveWallpaperImageUrl(wallpaper.image)}")`
    style.backgroundSize = 'cover'
    style.backgroundPosition = 'center'
  } else {
    const preset = WALLPAPERS.find((item) => item.key === wallpaper.presetKey) || WALLPAPERS[0]
    style.backgroundImage = preset.css
  }

  const blur = Math.min(24, Math.max(0, Number(wallpaper.blur) || 0))
  const dim = Math.min(100, Math.max(0, Number(wallpaper.dim) || 0))

  return (
    <>
      <div
        className="bg-layer"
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
