import { lazy, Suspense, useMemo, useState } from 'react'
import Widget from '../Widget'
import { LockKeyhole } from 'lucide-react'
import { useLazyMounted } from '../../utils/lazy'
import '@/styles/CryptoToolWidget.css'

const CryptoToolModal = lazy(() => import('../CryptoToolModal'))

/** 加密工具图标：瓷白卡片上的一枚紫罗兰渐变锁形磁贴（字形取 lucide，磁贴底见 global.css 的 .glyph-tile） */
function CryptoLockLogo() {
  return (
    <span className="glyph-tile crypto-lock" style={{ '--hue': 252 }} aria-hidden="true">
      <LockKeyhole />
    </span>
  )
}

/**
 * 布局 → 内容计划（1x1 = 56×56 图标大小迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 所有尺寸统一展示白底大图标（对齐参考「加密工具」图标），仅按尺寸调整图标占比。
 */
function cryptoPlan(size) {
  const key = size?.visual || size?.key || ''
  const base = { mini: false, bar: false, column: false, wide: false }
  if (key === 'mini') return { ...base, mini: true }
  if (key === 'bar') return { ...base, bar: true }
  if (key === 'column') return { ...base, column: true }
  if (key === '2x1') return { ...base, wide: true }
  return base
}

export default function CryptoToolWidget({ delay, size }) {
  const [modalOpen, setModalOpen] = useState(false)
  const modalMounted = useLazyMounted(modalOpen)
  const plan = useMemo(() => cryptoPlan(size), [size])

  return (
    <>
      <Widget className={`crypto-widget${plan.mini ? ' is-tile' : ''}`} delay={delay} size={size}>
        <button
          type="button"
          className="crypto-launch"
          title="打开加密工具"
          aria-label="打开加密工具"
          onClick={() => setModalOpen(true)}
        >
          <CryptoLockLogo />
        </button>
      </Widget>

      {modalMounted && (
        <Suspense fallback={null}>
          <CryptoToolModal open={modalOpen} onClose={() => setModalOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
