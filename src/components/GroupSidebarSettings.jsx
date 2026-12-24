import { Slider, Switch } from 'antd'
import { useConfig } from '../store/ConfigContext'
import {
  GROUP_SIDEBAR_OPACITY,
  GROUP_SIDEBAR_WIDTH,
  resolveGroupSidebar,
} from '../config/defaults'
import '@/styles/GroupSidebarSettings.css'

const POSITION_OPTIONS = [
  { value: 'left', label: '左侧' },
  { value: 'right', label: '右侧' },
]

/** 设置弹框里的分组侧边栏配置：位置、自动隐藏、记住上次分组、滚轮切组、透明度、宽度 */
export default function GroupSidebarSettings() {
  const { config, patchConfig } = useConfig()
  const sidebar = resolveGroupSidebar(config.groupSidebar)

  const patchSidebar = (patch) => patchConfig({ groupSidebar: patch })

  return (
    <div className="gs-config">
      <div className="gs-positions" role="group" aria-label="分组侧边栏位置">
        {POSITION_OPTIONS.map((item) => {
          const active = sidebar.position === item.value
          return (
            <button
              type="button"
              key={item.value}
              className={`gs-position ${active ? 'is-active' : ''}`}
              aria-pressed={active}
              onClick={() => patchSidebar({ position: item.value })}
            >
              <span className={`gs-position-preview is-${item.value}`} aria-hidden="true">
                <span className="gs-preview-board">
                  <i className="gs-preview-dot" />
                  <i className="gs-preview-line" />
                  <i className="gs-preview-line" />
                  <i className="gs-preview-line" />
                </span>
              </span>
              <span className="gs-position-label">{item.label}</span>
            </button>
          )
        })}
      </div>

      <div className="gs-divider" />

      <div className="gs-switches">
        <div className="gs-switch-row">
          <span>自动隐藏</span>
          <Switch
            size="small"
            checked={sidebar.autoHide}
            onChange={(checked) => patchSidebar({ autoHide: checked })}
          />
        </div>
        <div className="gs-switch-row">
          <span>记住上次分组</span>
          <Switch
            size="small"
            checked={sidebar.rememberGroup}
            onChange={(checked) => patchSidebar({ rememberGroup: checked })}
          />
        </div>
        <div className="gs-switch-row">
          <span>鼠标滚轮滚动分组</span>
          <Switch
            size="small"
            checked={sidebar.wheelSwitch}
            onChange={(checked) => patchSidebar({ wheelSwitch: checked })}
          />
        </div>
      </div>

      <div className="gs-sliders">
        <div className="gs-slider-row">
          <span className="gs-slider-name">透明度</span>
          <Slider
            className="gs-slider"
            min={GROUP_SIDEBAR_OPACITY.min}
            max={GROUP_SIDEBAR_OPACITY.max}
            step={GROUP_SIDEBAR_OPACITY.step}
            value={sidebar.opacity}
            tooltip={{ open: false }}
            onChange={(value) => patchSidebar({ opacity: value })}
          />
          <span className="gs-slider-value">{sidebar.opacity.toFixed(2)}</span>
        </div>
        <div className="gs-slider-row">
          <span className="gs-slider-name">宽度</span>
          <Slider
            className="gs-slider"
            min={GROUP_SIDEBAR_WIDTH.min}
            max={GROUP_SIDEBAR_WIDTH.max}
            step={GROUP_SIDEBAR_WIDTH.step}
            value={sidebar.width}
            tooltip={{ open: false }}
            onChange={(value) => patchSidebar({ width: value })}
          />
          <span className="gs-slider-value">{sidebar.width} px</span>
        </div>
      </div>
    </div>
  )
}