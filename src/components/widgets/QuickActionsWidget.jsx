import { useRef } from 'react'
import { App } from 'antd'
import { BgColorsOutlined, CompressOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import { downloadConfig, readConfigFile } from '../../utils/sync'

export default function QuickActionsWidget({ delay, onOpenSettings }) {
  const { config, update, replaceConfig } = useConfig()
  const { message } = App.useApp()
  const fileRef = useRef(null)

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

  return (
    <Widget className="quick-widget" title="快捷操作" delay={delay} extra={<span className="widget-hint">本地优先</span>}>
      <div className="quick-grid">
        <button type="button" className="quick-btn" onClick={() => update({ minimal: !config.minimal })}>
          <span className="quick-icon">
            <CompressOutlined />
          </span>
          <span className="quick-text">
            <strong>{config.minimal ? '退出极简' : '极简模式'}</strong>
            <em>只保留时间与搜索</em>
          </span>
        </button>

        <button type="button" className="quick-btn" onClick={() => onOpenSettings?.('wallpaper')}>
          <span className="quick-icon">
            <BgColorsOutlined />
          </span>
          <span className="quick-text">
            <strong>更换壁纸</strong>
            <em>渐变 / 纯色 / 图片</em>
          </span>
        </button>

        <button type="button" className="quick-btn" onClick={handleExport}>
          <span className="quick-icon">
            <DownloadOutlined />
          </span>
          <span className="quick-text">
            <strong>导出配置</strong>
            <em>生成 JSON 备份</em>
          </span>
        </button>

        <button type="button" className="quick-btn" onClick={() => fileRef.current?.click()}>
          <span className="quick-icon">
            <UploadOutlined />
          </span>
          <span className="quick-text">
            <strong>导入配置</strong>
            <em>一键还原数据</em>
          </span>
        </button>
      </div>

      <div className="quick-foot">
        <span>设备标识 {config.meta?.deviceId || '—'}</span>
        <span>最近同步 {config.meta?.syncedAt ? dayjs(config.meta.syncedAt).format('MM-DD HH:mm') : '未同步'}</span>
      </div>

      <input ref={fileRef} type="file" accept="application/json" hidden onChange={handleImport} />
    </Widget>
  )
}
