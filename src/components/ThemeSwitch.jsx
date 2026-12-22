import { MoonOutlined, SunOutlined } from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'

/**
 * 深浅色切换：弹窗头部共用的一组小按钮，直接写回 config.theme，
 * 与顶栏主题按钮、设置抽屉里的主题选项是同一份配置（会持久化）。
 */
export default function ThemeSwitch({ className = '' }) {
  const { config, update } = useConfig()
  const isDark = config.theme !== 'light'

  return (
    <div className={`theme-switch ${className}`.trim()} role="group" aria-label="深浅色切换">
      <button
        type="button"
        className={isDark ? '' : 'is-on'}
        aria-pressed={!isDark}
        onClick={() => update({ theme: 'light' })}
      >
        <SunOutlined />
        <span>浅色</span>
      </button>
      <button
        type="button"
        className={isDark ? 'is-on' : ''}
        aria-pressed={isDark}
        onClick={() => update({ theme: 'dark' })}
      >
        <MoonOutlined />
        <span>深色</span>
      </button>
    </div>
  )
}
