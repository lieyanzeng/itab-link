import { useMemo, useRef } from 'react'
import { App } from 'antd'
import { Wallpaper, Shrink, Download, Upload } from 'lucide-react'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import { downloadConfig, readConfigFile } from '../../utils/sync'
import { emit } from '../../utils/events'
import '@/styles/QuickActionsWidget.css'

/** 布局 → 内容计划（1x1 = 56×56 图标大小迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，2x2 = 142×142 方卡，4x2 = 314×142 宽卡） */
function quickPlan(size) {
  const key = size?.visual || size?.key || ''
  const base = { title: false, hint: false, foot: false, buttons: 4, columns: 2, desc: false, text: true, mini: false, bar: false, column: false }
  /** 1x1 = 56×56 图标大小迷你卡：只显示第一个操作图标 */
  if (key === 'mini') return { ...base, buttons: 1, columns: 1, text: false, mini: true }
  /** 2x1 = 142×56 横条卡：横排 2 个图标 */
  if (key === 'bar') return { ...base, buttons: 2, columns: 2, text: false, bar: true }
  /** 1x2 = 56×142 竖条卡：竖排 2 个图标 */
  if (key === 'column') return { ...base, buttons: 2, columns: 1, text: false, column: true }
  /** 2x2 = 142×142 方卡：2×2 图标在上文字在下（对齐参考「媒体工具箱」宫格卡） */
  if (key === '1x1' || key === '2x1') return base
  return { ...base, buttons: 8, columns: 4, text: true, desc: true }
}

export default function QuickActionsWidget({ delay, size }) {
  const { config, update, replaceConfig } = useConfig()
  const { message } = App.useApp()
  const fileRef = useRef(null)
  const plan = useMemo(() => quickPlan(size), [size])

  const handleExport = async () => {
    try {
      await downloadConfig(config)
      message.success('配置文件已导出')
    } catch (error) {
      message.error(error.message || '导出失败')
    }
  }

  const handleImport = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const data = await readConfigFile(file)
      await replaceConfig(data)
      message.success('配置已导入')
    } catch (error) {
      message.error(error.message || '导入失败')
    }
  }

  /** 操作按钮按布局取前 N 个；hue 是图标磁贴的色相（每个功能一种颜色，样式见 .quick-icon） */
  const actions = [
    {
      key: 'minimal',
      icon: <Shrink />,
      hue: 258,
      title: config.minimal ? '退出极简' : '极简模式',
      desc: '只保留时间与搜索',
      onClick: () => update({ minimal: !config.minimal }),
    },
    {
      key: 'wallpaper',
      icon: <Wallpaper />,
      hue: 330,
      title: '更换壁纸',
      desc: '壁纸库 / 必应 / 动态',
      onClick: () => emit('open-wallpaper-library'),
    },
    {
      key: 'export',
      icon: <Download />,
      hue: 150,
      title: '导出配置',
      desc: '生成 JSON 备份',
      onClick: handleExport,
    },
    {
      key: 'import',
      icon: <Upload />,
      hue: 205,
      title: '导入配置',
      desc: '一键还原数据',
      onClick: () => fileRef.current?.click(),
    },
  ]

  return (
    <Widget
      className="quick-widget"
      delay={delay}
      size={size}
    >
      <div
        className="quick-grid"
        style={{ gridTemplateColumns: `repeat(${plan.columns}, minmax(0, 1fr))` }}
      >
        {actions.slice(0, plan.buttons).map((action) => (
          <button
            type="button"
            key={action.key}
            className="quick-btn"
            title={action.title}
            aria-label={action.title}
            onClick={action.onClick}
          >
            <span className="quick-icon" style={{ '--hue': action.hue }}>{action.icon}</span>
            {plan.text && (
              <span className="quick-text">
                <strong>{action.title}</strong>
                {plan.desc && <em>{action.desc}</em>}
              </span>
            )}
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
