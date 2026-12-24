import { useEffect, useRef, useState } from 'react'
import { App, Dropdown, Input, Modal, Popover, Switch } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, SettingOutlined } from '@ant-design/icons'
import { useConfig } from '../store/ConfigContext'
import { resolveGroupSidebar } from '../config/defaults'
import GroupSidebarSettings from './GroupSidebarSettings'
import {
  GROUP_ICON_PRESETS,
  createGroup,
  createGroupId,
  createWidgetsMap,
  getActiveGroup,
  patchGroup,
} from '../utils/groups'
import '@/styles/GroupBar.css'

const MAX_NAME = 12
/** 鼠标进入屏幕边缘该像素范围时滑出分组栏 */
const EDGE_ZONE = 24
/** 鼠标离开分组栏后延迟隐藏，避免快速移动时闪烁 */
const HIDE_DELAY = 260

/** 克隆分组内的纯数据（图标 / 布局 / 显隐），避免新旧分组共享引用 */
function clonePlain(value) {
  return JSON.parse(JSON.stringify(value))
}

/**
 * 侧边悬浮分组栏：位置、自动隐藏、透明度与宽度读取设置里的分组侧边栏配置；
 * 点击标签切换 activeGroupId，右键标签可编辑 / 删除，尾部「+」新增分组，底部齿轮打开配置弹框。
 * WidgetBoard 按 activeGroupId 渲染对应分组的图标与小组件。
 */
export default function GroupBar() {
  const { config, update } = useConfig()
  const { modal, message } = App.useApp()
  const groups = config.groups || []
  const activeGroup = getActiveGroup(config)
  const activeId = activeGroup?.id || ''
  const sidebar = resolveGroupSidebar(config.groupSidebar)
  const { position, autoHide, opacity, width } = sidebar
  /** 弹窗状态：null 关闭；{ mode: 'add' } 新增；{ mode: 'edit', group } 编辑 */
  const [dialog, setDialog] = useState(null)
  const [draft, setDraft] = useState({ name: '', icon: '📁', copy: false })
  /** 分组栏显隐：自动隐藏开启时鼠标靠近对应边缘显示，离开后自动隐藏；菜单 / 弹窗打开时保持显示 */
  const [panelVisible, setPanelVisible] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  /** 分组侧边栏配置弹框 */
  const [settingsOpen, setSettingsOpen] = useState(false)
  const overPanelRef = useRef(false)
  const hideTimerRef = useRef(0)

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = 0
    }
  }

  const scheduleHide = () => {
    clearHideTimer()
    hideTimerRef.current = window.setTimeout(() => {
      if (!overPanelRef.current) setPanelVisible(false)
    }, HIDE_DELAY)
  }

  useEffect(() => {
    if (!autoHide) {
      clearHideTimer()
      setPanelVisible(false)
      return undefined
    }
    setPanelVisible(false)
    const handleMove = (event) => {
      const nearEdge = position === 'left'
        ? event.clientX <= EDGE_ZONE
        : event.clientX >= window.innerWidth - EDGE_ZONE
      if (nearEdge) {
        clearHideTimer()
        setPanelVisible(true)
      } else if (!overPanelRef.current) {
        scheduleHide()
      }
    }
    const handleDocLeave = () => {
      if (!overPanelRef.current) scheduleHide()
    }
    window.addEventListener('pointermove', handleMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', handleDocLeave)
    return () => {
      window.removeEventListener('pointermove', handleMove)
      document.documentElement.removeEventListener('pointerleave', handleDocLeave)
      clearHideTimer()
    }
  }, [autoHide, position])

  const panelShown = !autoHide || panelVisible || menuOpen || Boolean(dialog) || settingsOpen

  const openAdd = () => {
    const index = groups.length + 1
    setDraft({
      name: `分组 ${index}`,
      icon: GROUP_ICON_PRESETS[(index - 1) % GROUP_ICON_PRESETS.length],
      copy: false,
    })
    setDialog({ mode: 'add' })
  }

  const openEdit = (group) => {
    setDraft({ name: group.name, icon: group.icon || '📁', copy: false })
    setDialog({ mode: 'edit', group })
  }

  const closeDialog = () => setDialog(null)

  const submitDialog = () => {
    if (!dialog) return
    const fallbackName = dialog.mode === 'edit' ? dialog.group.name : `分组 ${groups.length + 1}`
    const name = draft.name.trim().slice(0, MAX_NAME) || fallbackName
    const icon = draft.icon.trim() || '📁'
    if (dialog.mode === 'edit') {
      update((current) => patchGroup(current, dialog.group.id, { name, icon }))
      message.success(`已更新分组「${name}」`)
    } else {
      const id = createGroupId()
      update((current) => {
        const currentGroups = current.groups || []
        const active = getActiveGroup(current)
        const copied = draft.copy && active
        const group = createGroup({
          id,
          name,
          icon,
          boardIcons: copied ? clonePlain(active.boardIcons || []) : [],
          layout: copied ? clonePlain(active.layout) : undefined,
          widgets: copied ? clonePlain(active.widgets || {}) : createWidgetsMap(false),
        })
        return { groups: [...currentGroups, group], activeGroupId: id }
      })
      message.success(`已添加分组「${name}」`)
    }
    closeDialog()
  }

  const removeGroup = (group) => {
    if (groups.length <= 1) return
    modal.confirm({
      title: `删除分组「${group.name}」？`,
      content: '该分组内的图标、布局与小组件显隐会一并删除，且无法恢复。',
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      centered: true,
      onOk: () => {
        update((current) => {
          const currentGroups = current.groups || []
          if (currentGroups.length <= 1) return current
          const index = currentGroups.findIndex((item) => item.id === group.id)
          const remaining = currentGroups.filter((item) => item.id !== group.id)
          let activeGroupId = current.activeGroupId
          if (!remaining.some((item) => item.id === activeGroupId)) {
            const nextIndex = Math.min(Math.max(index, 0), remaining.length - 1)
            activeGroupId = remaining[nextIndex]?.id || remaining[0].id
          }
          return { groups: remaining, activeGroupId }
        })
        message.success(`已删除分组「${group.name}」`)
      },
    })
  }

  const switchGroup = (groupId) => {
    if (groupId === activeId) return
    update({ activeGroupId: groupId })
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submitDialog()
    }
  }

  return (
    <>
      <div
        className={`board-groups is-${position} ${panelShown ? 'is-visible' : ''}`}
        style={{ '--group-bar-width': `${width}px`, '--group-bar-opacity': opacity }}
        role="tablist"
        aria-label="看板分组"
        onMouseEnter={() => {
          overPanelRef.current = true
          clearHideTimer()
          setPanelVisible(true)
        }}
        onMouseLeave={() => {
          overPanelRef.current = false
          scheduleHide()
        }}
      >
        {groups.map((group) => {
          const active = group.id === activeId
          return (
            <Dropdown
              key={group.id}
              trigger={['contextMenu']}
              onOpenChange={setMenuOpen}
              menu={{
                items: [
                  { key: 'edit', icon: <EditOutlined />, label: '编辑分组' },
                  {
                    key: 'delete',
                    icon: <DeleteOutlined />,
                    label: '删除分组',
                    danger: true,
                    disabled: groups.length <= 1,
                  },
                ],
                onClick: ({ key }) => {
                  if (key === 'edit') openEdit(group)
                  if (key === 'delete') removeGroup(group)
                },
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={active}
                className={`board-group-tab ${active ? 'is-active' : ''}`}
                title="点击切换分组 · 右键编辑或删除"
                onClick={() => switchGroup(group.id)}
              >
                <span className="board-group-icon" aria-hidden="true">
                  {group.icon || '📁'}
                </span>
                <span className="board-group-name">{group.name}</span>
              </button>
            </Dropdown>
          )
        })}
        <button
          type="button"
          className="board-group-tab board-group-add"
          aria-label="添加分组"
          title="添加分组"
          onClick={openAdd}
        >
          <PlusOutlined />
        </button>
        <Popover
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          trigger="click"
          placement={position === 'left' ? 'rightBottom' : 'leftBottom'}
          align={{ offset: [position === 'left' ? 16 : -16, 0] }}
          arrow={false}
          rootClassName="group-sidebar-pop"
          content={
            <div className="gs-popover-card">
              <GroupSidebarSettings />
            </div>
          }
        >
          <button
            type="button"
            className="board-group-settings"
            aria-label="分组侧边栏设置"
            title="分组侧边栏设置"
          >
            <SettingOutlined />
          </button>
        </Popover>
      </div>

      <Modal
        open={Boolean(dialog)}
        title={dialog?.mode === 'edit' ? '编辑分组' : '添加分组'}
        onCancel={closeDialog}
        onOk={submitDialog}
        okText={dialog?.mode === 'edit' ? '保存' : '添加'}
        cancelText="取消"
        width={400}
        centered
        destroyOnHidden
        rootClassName="group-modal"
      >
        <div className="group-form" onKeyDown={handleKeyDown}>
          <label className="group-field">
            <span className="group-field-label">分组名称</span>
            <Input
              value={draft.name}
              maxLength={MAX_NAME}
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
              placeholder="或输入自定义 Emoji"
              onChange={(event) => setDraft((prev) => ({ ...prev, icon: event.target.value }))}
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
    </>
  )
}