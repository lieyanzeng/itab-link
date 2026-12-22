import { Tooltip } from 'antd'
import { BgColorsOutlined, CompressOutlined, MoonOutlined, SettingOutlined, SunOutlined } from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'

export default function TopBar({ onOpenSettings }) {
  const { config, update } = useConfig()
  const isDark = config.theme !== 'light'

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
            onClick={() => update({ theme: isDark ? 'light' : 'dark' })}
            aria-label="切换主题"
          >
            {isDark ? <SunOutlined /> : <MoonOutlined />}
          </button>
        </Tooltip>
        <Tooltip title="壁纸与外观">
          <button type="button" className="icon-btn" onClick={() => onOpenSettings('wallpaper')} aria-label="壁纸">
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
