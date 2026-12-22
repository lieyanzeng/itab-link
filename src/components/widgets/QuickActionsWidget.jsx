import { useMemo, useRef } from 'react'
import { App } from 'antd'
import { BgColorsOutlined, CompressOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import { downloadConfig, readConfigFile } from '../../utils/sync'

/** 布局 → 内容计划：窄卡只留最常用的操作，并隐藏底部设备信息 */
function quickPlan(size) {
  const cols = size?.cols ?? 4
  const rows = size?.rows ?? 3
  const base = { buttons: 4, foot: true, title: true }
  if (cols <= 1 && rows <= 1) return { ...base, buttons: 1, foot: false, title: false }
  if (cols <= 1) return { ...base, buttons: 2, foot: false, title: false }
  if (rows <= 1) return { ...base, buttons: 2, foot: false, title: false }
  if (cols <= 2 && rows <= 2) return { ...base, buttons: 2, title: false, foot: false }
  if (cols <= 2) return { ...base, title: false, foot: false }
  return base
}

export default function QuickActionsWidget({ delay, size, onOpenSettings }) {
  const { config, update, replaceConfig } = useConfig()
  const { message } = App.useApp()
  const fileRef = useRef(null)
  const plan = useMemo(() => quickPlan(size), [size])

  const handleExport = () => {
    downloadConfig(config)
    message.success('配置文件已导出')
  }

  const handleImport = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const data = await readConfigFile(file)
      replaceConfig(data)
      message.success('配置已导入')
    } catch (error) {
      message.error(error.message || '导入失败')
    }
  }

  /** 操作按钮按布局取前 N 个 */
  const actions = [
    {
      key: 'minimal',
      icon: <CompressOutlined />,
      title: config.minimal ? '退出极简' : '极简模式',
      desc: '只保留时间与搜索',
      onClick: () => update({ minimal: !config.minimal }),
    },
    {
      key: 'wallpaper',
      icon: <BgColorsOutlined />,
      title: '更换壁纸',
      desc: '渐变 / 纯色 / 图片',
      onClick: () => onOpenSettings?.('wallpaper'),
    },
    {
      key: 'export',
      icon: <DownloadOutlined />,
      title: '导出配置',
      desc: '生成 JSON 备份',
      onClick: handleExport,
    },
    {
      key: 'import',
      icon: <UploadOutlined />,
      title: '导入配置',
      desc: '一键还原数据',
      onClick: () => fileRef.current?.click(),
    },
  ]

  return (
    <Widget
      className="quick-widget"
      title={plan.title ? '快捷操作' : ''}
      delay={delay}
      size={size}
      extra={<span className="widget-hint">本地优先</span>}
    >
      <div className="quick-grid">
        {actions.slice(0, plan.buttons).map((action) => (
          <button type="button" key={action.key} className="quick-btn" onClick={action.onClick}>
            <span className="quick-icon">{action.icon}</span>
            <span className="quick-text">
              <strong>{action.title}</strong>
              <em>{action.desc}</em>
            </span>
          </button>
        ))}
      </div>

      {plan.foot && (
        <div className="quick-foot">
          <span>设备标识 {config.meta?.deviceId || '—'}</span>
          <span>最近同步 {config.meta?.syncedAt ? dayjs(config.meta.syncedAt).format('MM-DD HH:mm') : '未同步'}</span>
        </div>
      )}

      <input ref={fileRef} type="file" accept="application/json" hidden onChange={handleImport} />
    </Widget>
  )
}
