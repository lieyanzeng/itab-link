import { Tooltip } from 'antd'
import { BgColorsOutlined, CompressOutlined, MoonOutlined, SettingOutlined, SunOutlined } from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'
import { emit } from '../utils/events'
import { resolveIsDark, useSystemDark } from '../utils/theme'

export default function TopBar({ onOpenSettings }) {
  const { config, update } = useConfig()
  const systemDark = useSystemDark()
  const isDark = resolveIsDark(config.theme, config.followSystem, systemDark)

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-logo">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="brand-text">
          <strong>iTab</strong>
          <em>新标签页</em>
        </span>
      </div>

      <div className="topbar-actions">
        <Tooltip title={isDark ? '切换到浅色' : '切换到深色'}>
          <button
            type="button"
            className="icon-btn"
            // 手动切换视为指定主题，同时关闭「跟随系统」，与设置抽屉里的外观选项保持一致
            onClick={() => update({ theme: isDark ? 'light' : 'dark', followSystem: false })}
            aria-label="切换主题"
          >
            {isDark ? <SunOutlined /> : <MoonOutlined />}
          </button>
        </Tooltip>
        <Tooltip title="更换壁纸">
          <button type="button" className="icon-btn" onClick={() => emit('open-wallpaper-library')} aria-label="更换壁纸">
            <BgColorsOutlined />
          </button>
        </Tooltip>
        <Tooltip title="极简模式">
          <button
            type="button"
            className={`icon-btn ${config.minimal ? 'is-active' : ''}`}
            onClick={() => update({ minimal: !config.minimal })}
            aria-label="极简模式"
          >
            <CompressOutlined />
          </button>
        </Tooltip>
        <Tooltip title="设置">
          <button type="button" className="icon-btn" onClick={() => onOpenSettings('wallpaper')} aria-label="设置">
            <SettingOutlined />
          </button>
        </Tooltip>
      </div>
    </header>
  )
}
