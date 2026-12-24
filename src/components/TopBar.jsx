import { useState } from 'react'
import { Tooltip } from 'antd'
import {
  BgColorsOutlined,
  CompressOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  MoonOutlined,
  SettingOutlined,
  SunOutlined,
} from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'
import { emit } from '../utils/events'
import { resolveIsDark, useSystemDark } from '../utils/theme'

/**
 * 右上角悬浮操作栏（仅保留 topbar-actions，fixed 固定于右上角）。
 * 眼睛按钮控制自动隐藏：睁眼时一直显示；闭眼时隐藏，只有鼠标触碰右上角区域才浮现。
 */
export default function TopBar({ onOpenSettings }) {
  const { config, update } = useConfig()
  const systemDark = useSystemDark()
  const isDark = resolveIsDark(config.theme, config.followSystem, systemDark)
  const [autoHide, setAutoHide] = useState(false)

  return (
    <div className={`topbar-actions ${autoHide ? 'is-auto-hide' : ''}`.trim()}>
      <Tooltip title={autoHide ? '固定显示' : '自动隐藏'}>
        <button
          type="button"
          className="icon-btn eye-btn"
          onClick={() => setAutoHide((value) => !value)}
          aria-label={autoHide ? '固定显示右上角按钮' : '自动隐藏右上角按钮'}
          aria-pressed={autoHide}
        >
          {autoHide ? <EyeInvisibleOutlined /> : <EyeOutlined />}
        </button>
      </Tooltip>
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
  )
}
