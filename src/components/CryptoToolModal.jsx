import { useRef, useState } from 'react'
import { App, Modal } from 'antd'
import { CloseOutlined, FullscreenExitOutlined, FullscreenOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { base64Decode, base64Encode, md2, md4, md5, urlDecode, urlEncode } from '../services/crypto'
import { copyText } from '../utils/sync'
import '@/styles/CryptoToolModal.css'

/** 编码 / 解码操作：按钮文案与对应纯函数 */
const ACTIONS = [
  { key: 'base64-encode', label: 'Base64 编码', run: base64Encode },
  { key: 'base64-decode', label: 'Base64 解码', run: base64Decode },
  { key: 'url-encode', label: 'URL 编码', run: urlEncode },
  { key: 'url-decode', label: 'URL 解码', run: urlDecode },
  { key: 'md2', label: 'MD2 编码', run: md2 },
  { key: 'md4', label: 'MD4 编码', run: md4 },
  { key: 'md5', label: 'MD5 编码', run: md5 },
]

/** 即时工具品牌标记（蓝青渐变菱形） */
function InstantLogo() {
  return (
    <svg className="ct-brand-logo" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="ct-brand-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5ac8fa" />
          <stop offset="1" stopColor="#1677ff" />
        </linearGradient>
      </defs>
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="4.6" transform="rotate(45 12 12)" fill="url(#ct-brand-grad)" />
      <path d="M9.2 15.6V8.6h2.2v7h-2.2zm4 0V8.6h1.9l2 3.1V8.6h2v7h-1.9l-2-3.1v3.1h-2z" fill="#fff" />
    </svg>
  )
}

/**
 * 加密工具弹窗（仿即时工具面板，跟随页面深浅主题）：
 * 输入文本 → 选择 Base64 / URL / MD2 / MD4 / MD5 → 处理结果，支持下载、复制、清除与最大化。
 */
export default function CryptoToolModal({ open, onClose }) {
  const { message } = App.useApp()
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [maximized, setMaximized] = useState(false)
  const inputRef = useRef(null)

  const handleAction = (action) => {
    if (!input) {
      message.warning('请输入需要处理的文本')
      inputRef.current?.focus()
      return
    }
    try {
      setOutput(action.run(input))
    } catch (error) {
      message.error(error?.message || `${action.label}失败`)
    }
  }

  const handleDownload = () => {
    if (!output) {
      message.warning('暂无可下载的结果')
      return
    }
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `加密结果-${dayjs().format('YYYYMMDD-HHmmss')}.txt`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    message.success('结果已下载')
  }

  const handleCopy = async () => {
    if (!output) {
      message.warning('暂无可复制的结果')
      return
    }
    try {
      const ok = await copyText(output)
      if (ok) message.success('已复制到剪贴板')
      else message.error('复制失败，请手动复制')
    } catch (error) {
      console.warn('[iTab] 复制失败', error)
      message.error('复制失败，请手动复制')
    }
  }

  const handleClear = () => {
    setInput('')
    setOutput('')
    inputRef.current?.focus()
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={maximized ? 'min(1120px, calc(100vw - 32px))' : 860}
      rootClassName="crypto-tool-modal"
      styles={{ body: { padding: 0 } }}
    >
      <div
        className={`ct${maximized ? ' is-max' : ''}`}
        /* 弹窗经 Portal 挂到 body，截断拖拽事件避免冒泡到看板触发卡片拖拽 */
        onDragStart={(event) => event.stopPropagation()}
        onDragEnter={(event) => event.stopPropagation()}
        onDragOver={(event) => event.stopPropagation()}
        onDragLeave={(event) => event.stopPropagation()}
        onDrop={(event) => event.stopPropagation()}
        onDragEnd={(event) => event.stopPropagation()}
      >
        <header className="ct-head">
          <button
            type="button"
            className="ct-win-btn"
            aria-label={maximized ? '还原窗口' : '最大化窗口'}
            title={maximized ? '还原' : '最大化'}
            onClick={() => setMaximized((value) => !value)}
          >
            {maximized ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
          </button>
          <button type="button" className="ct-win-btn is-close" aria-label="关闭窗口" title="关闭" onClick={onClose}>
            <CloseOutlined />
          </button>
        </header>

        <div className="ct-body">
          <textarea
            ref={inputRef}
            className="ct-textarea ct-input"
            value={input}
            placeholder="请输入或者粘贴需要处理的文本"
            aria-label="待处理文本"
            spellCheck={false}
            onChange={(event) => setInput(event.target.value)}
          />

          <div className="ct-divider" aria-hidden="true">
            <span>to</span>
          </div>

          <textarea
            className="ct-textarea ct-output"
            value={output}
            placeholder="处理结果"
            aria-label="处理结果"
            spellCheck={false}
            readOnly
          />

          <div className="ct-actions">
            {ACTIONS.map((action) => (
              <button
                type="button"
                key={action.key}
                className="ct-action"
                title={action.label}
                onClick={() => handleAction(action)}
              >
                {action.label}
              </button>
            ))}
          </div>

          <div className="ct-secondary">
            <button type="button" className="ct-secondary-btn is-download" onClick={handleDownload}>
              下载
            </button>
            <button type="button" className="ct-secondary-btn is-copy" onClick={handleCopy}>
              复制
            </button>
            <button type="button" className="ct-secondary-btn is-clear" onClick={handleClear}>
              清除
            </button>
          </div>

          <footer className="ct-foot">
            <span>服务由</span>
            <span className="ct-brand">
              <InstantLogo />
              <span>即时工具</span>
            </span>
            <span>提供</span>
          </footer>
        </div>
      </div>
    </Modal>
  )
}
