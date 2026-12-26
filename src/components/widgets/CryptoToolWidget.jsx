import { lazy, Suspense, useMemo, useState } from 'react'
import Widget from '../Widget'
import { useLazyMounted } from '../../utils/lazy'
import '@/styles/CryptoToolWidget.css'

const CryptoToolModal = lazy(() => import('../CryptoToolModal'))

/** 加密工具图标：白色圆角底上的紫色挂锁 + 黄色锁梁与钥匙孔（对齐参考图标） */
function CryptoLockLogo() {
  return (
    <svg className="crypto-lock" viewBox="0 0 64 64" aria-hidden="true">
      <path
        d="M22 30v-7.5a10 10 0 0 1 20 0V30"
        fill="none"
        stroke="#ffd95e"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <rect x="14" y="28" width="36" height="25" rx="6.5" fill="#7c6cf0" />
      <circle cx="32" cy="40.5" r="7.2" fill="#ffd95e" />
      <circle cx="32" cy="40.5" r="2.8" fill="#7c6cf0" />
    </svg>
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
