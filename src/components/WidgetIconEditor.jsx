import { Button, ConfigProvider as AntConfigProvider, Input, Modal, theme } from 'antd'
import { LayoutGrid, X } from 'lucide-react'

const WIDGET_ICON_PRESETS = ['⭐', '🌤️', '🔥', '📅', '⏰', '📚', '🧩', '🚀', '🎨', '💼', '🎵', '⚡']

/** 小组件角标弹窗固定浅色，避免深色页面主题影响 antd 表单控件 */
const LIGHT_MODAL_THEME = {
  algorithm: theme.defaultAlgorithm,
  token: { colorPrimary: '#1677ff', borderRadius: 10 },
}

/** 小组件左上角角标图标编辑弹窗：按需加载 */
export default function WidgetIconEditor({ item, value, onChange, onCancel, onSave }) {
  return (
    <AntConfigProvider theme={LIGHT_MODAL_THEME}>
      <Modal
        title={item ? `编辑图标 · ${item.name}` : '编辑图标'}
        open={Boolean(item)}
        onCancel={onCancel}
        closeIcon={<X />}
        footer={null}
        width={380}
        centered
        rootClassName="widget-icon-modal"
      >
        {item && (
          <div className="wi-editor">
            <div className="wi-preview">
              <span className="wi-preview-badge">{value || <LayoutGrid />}</span>
              <div className="wi-preview-text">
                <strong>{item.name}</strong>
                <small>选择或输入图标，将显示在卡片左上角</small>
              </div>
            </div>
            <div className="wi-presets">
              {WIDGET_ICON_PRESETS.map((icon) => (
                <Button
                  key={icon}
                  className={`wi-preset ${value === icon ? 'is-active' : ''}`}
                  onClick={() => onChange(icon)}
                >
                  {icon}
                </Button>
              ))}
            </div>
            <Input
              className="wi-input"
              value={value}
              maxLength={4}
              onChange={(event) => onChange(event.target.value)}
              placeholder="输入 Emoji 或 1-2 个字符"
            />
            <div className="wi-actions">
              <Button className="wi-btn" onClick={() => onChange('')}>
                清除
              </Button>
              <span className="wi-spacer" />
              <Button className="wi-btn" onClick={onCancel}>
                取消
              </Button>
              <Button type="primary" className="wi-btn is-primary" onClick={onSave}>
                保存
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AntConfigProvider>
  )
}
