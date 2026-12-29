import { Input, Modal, Switch } from 'antd'
import { X } from 'lucide-react'
import { GROUP_ICON_PRESETS, normalizeGroupIcon } from '../utils/groups'

/** 分组新增 / 编辑弹窗：按需加载，避免 antd 表单控件进入首屏主包 */
export default function GroupFormModal({
  dialog,
  draft,
  setDraft,
  activeGroup,
  nameMaxLength,
  onCancel,
  onSubmit,
  onKeyDown,
}) {
  return (
    <Modal
      open={Boolean(dialog)}
      title={dialog?.mode === 'edit' ? '编辑分组' : '添加分组'}
      onCancel={onCancel}
      onOk={onSubmit}
      okText={dialog?.mode === 'edit' ? '保存' : '添加'}
      cancelText="取消"
      closeIcon={<X />}
      width={400}
      centered
      destroyOnHidden
      rootClassName="group-modal"
    >
      <div className="group-form" onKeyDown={onKeyDown}>
        <label className="group-field">
          <span className="group-field-label">分组名称</span>
          <Input
            value={draft.name}
            maxLength={nameMaxLength}
            showCount
            placeholder="例如：工作、学习、娱乐"
            onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
          />
        </label>
        <div className="group-field">
          <span className="group-field-label">分组图标</span>
          <div className="group-icon-grid">
            {GROUP_ICON_PRESETS.map((item) => (
              <button
                type="button"
                key={item}
                className={`group-icon-item ${draft.icon === item ? 'is-active' : ''}`}
                aria-label={`使用图标 ${item}`}
                onClick={() => setDraft((prev) => ({ ...prev, icon: item }))}
              >
                {item}
              </button>
            ))}
          </div>
          <Input
            value={draft.icon}
            maxLength={4}
            placeholder="或输入自定义 Emoji（仅保留第一个）"
            onChange={(event) => setDraft((prev) => ({ ...prev, icon: event.target.value }))}
            onBlur={() => setDraft((prev) => ({ ...prev, icon: normalizeGroupIcon(prev.icon) }))}
          />
        </div>
        {dialog?.mode === 'add' && (
          <div className="group-copy-row">
            <div>
              <strong>复制当前分组内容</strong>
              <small>包含「{activeGroup?.name}」的图标、布局与小组件显隐</small>
            </div>
            <Switch
              size="small"
              checked={draft.copy}
              onChange={(checked) => setDraft((prev) => ({ ...prev, copy: checked }))}
            />
          </div>
        )}
      </div>
    </Modal>
  )
}
