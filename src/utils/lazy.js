import { useEffect, useState } from 'react'

/** 首次激活后保持挂载：配合 React.lazy 做到「打开才加载代码，关闭后不丢内部状态」 */
export function useLazyMounted(active) {
  const [mounted, setMounted] = useState(Boolean(active))
  useEffect(() => {
    if (active) setMounted(true)
  }, [active])
  return mounted || Boolean(active)
}
