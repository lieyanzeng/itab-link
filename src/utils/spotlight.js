import { useEffect } from 'react'

const SPOTLIGHT_QUERY = '(hover: hover) and (prefers-reduced-motion: no-preference)'

/**
 * 指针追光：在容器上代理监听 pointermove，把指针在目标元素内的位置写成
 * --spot-x / --spot-y（百分比）与 --spot（0 → 1），供卡片描边上的高光跟随指针
 * （见 widgets.css 的 .widget::before 与 @property --spot）。
 * 只在「可悬停且未开启减少动画」的环境启用，触屏与减弱动画用户保持静态描边。
 */
export function useSpotlight(ref, selector) {
  useEffect(() => {
    const root = ref.current
    if (!root || typeof window.matchMedia !== 'function') return undefined
    if (!window.matchMedia(SPOTLIGHT_QUERY).matches) return undefined

    let frame = 0
    let active = null
    let clientX = 0
    let clientY = 0

    // 每帧最多写一次位置，避免 pointermove 高频触发样式重算
    const paint = () => {
      frame = 0
      if (!active) return
      const rect = active.getBoundingClientRect()
      active.style.setProperty('--spot-x', `${(((clientX - rect.left) / rect.width) * 100).toFixed(1)}%`)
      active.style.setProperty('--spot-y', `${(((clientY - rect.top) / rect.height) * 100).toFixed(1)}%`)
    }

    const handleMove = (event) => {
      const next = event.target instanceof Element ? event.target.closest(selector) : null
      if (next !== active) {
        if (active) active.style.setProperty('--spot', '0')
        active = next
        if (active) active.style.setProperty('--spot', '1')
      }
      if (!active) return
      clientX = event.clientX
      clientY = event.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    }

    const handleLeave = () => {
      if (active) active.style.setProperty('--spot', '0')
      active = null
    }

    root.addEventListener('pointermove', handleMove)
    root.addEventListener('pointerleave', handleLeave)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      root.removeEventListener('pointermove', handleMove)
      root.removeEventListener('pointerleave', handleLeave)
    }
  }, [ref, selector])
}
