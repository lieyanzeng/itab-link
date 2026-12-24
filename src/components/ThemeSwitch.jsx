import { MoonOutlined, SunOutlined } from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'
import { resolveIsDark, useSystemDark } from '../utils/theme'
import '@/styles/ThemeSwitch.css'

/**
 * 深浅色切换：弹窗头部共用的一组小按钮，直接写回 config.theme，
 * 与顶栏主题按钮、设置抽屉里的外观卡片是同一份配置（会持久化）；
 * 手动点选会关闭「跟随系统」，避免系统偏好覆盖用户刚选的深浅色。
 */
export default function ThemeSwitch({ className = '' }) {
  const { config, update } = useConfig()
  const systemDark = useSystemDark()
  const isDark = resolveIsDark(config.theme, config.followSystem, systemDark)

  return (
    <div className={`theme-switch ${className}`.trim()} role="group" aria-label="深浅色切换">
      <button
        type="button"
        className={isDark ? '' : 'is-on'}
        aria-pressed={!isDark}
        onClick={() => update({ theme: 'light', followSystem: false })}
      >
        <SunOutlined />
        <span>浅色</span>
      </button>
      <button
        type="button"
        className={isDark ? 'is-on' : ''}
        aria-pressed={isDark}
        onClick={() => update({ theme: 'dark', followSystem: false })}
      >
        <MoonOutlined />
        <span>深色</span>
      </button>
    </div>
  )
}