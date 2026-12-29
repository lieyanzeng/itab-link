import { useEffect, useRef, useState } from 'react'
import { App, Form, Input, Modal, Segmented } from 'antd'
import { Upload, X } from 'lucide-react'
import BookmarkIcon, { EMPTY_ICON, iconSignature } from './BookmarkIcon'
import IconColorsRow from './IconColorsRow'
import { EMOJI_PRESETS, ICON_MODES } from '../config/icons'
import { letterGradient, normalizeUrl, siteLetter } from '../utils/format'
import { saveImageAssetFromFile } from '../utils/assets'
import '@/styles/IconFormDialog.css'

/**
 * 图标编辑弹窗：「添加网页收藏」与面板上的「添加图标」共用同一套
 * 预览行 + 名称/网址 + 图标样式（站点图标 / 图片 / Emoji / 文字）表单。
 * 调用方只提供业务差异：
 * - extraFields：追加专属表单项（如收藏的分类）
 * - initialValues / initialIcon：回填数据
 * - previewHint / editorHint：两处文案提示
 * 提交时统一校验（网址格式、图标必填项、名称回落域名），再回调 onSubmit。
 */
export default function IconFormDialog({
  open,
  title,
  initialValues = {},
  initialIcon = null,
  resetToken = 0,
  extraFields = null,
  previewStyle = { '--bm-size': '46px' },
  previewHint = '填写网址后自动抓取站点图标',
  editorHint = '仅作用于当前收藏',
  okText = '保存',
  cancelText = '取消',
  width = 460,
  onCancel,
  onSubmit,
}) {
  const { message } = App.useApp()
  const [icon, setIcon] = useState(EMPTY_ICON)
  const [formSeed, setFormSeed] = useState(0)
  const [form] = Form.useForm()
  const iconFileRef = useRef(null)

  const nameValue = Form.useWatch('name', form) || ''
  const urlValue = Form.useWatch('url', form) || ''

  /** 用 ref 持有初始图标，避免父组件重建对象时反复重置用户正在编辑的图标 */
  const initialIconRef = useRef(initialIcon)
  initialIconRef.current = initialIcon

  /** 打开时重置表单与图标状态，避免上一次的内容残留 */
  useEffect(() => {
    if (!open) return
    const source = initialIconRef.current
    setIcon(source ? { ...EMPTY_ICON, ...source } : EMPTY_ICON)
    setFormSeed((seed) => seed + 1)
  }, [open, resetToken])

  const changeIconType = (type) => {
    setIcon((prev) => ({
      type,
      value: type === 'letter' ? (prev.type === 'letter' && prev.value) || siteLetter(nameValue, urlValue) : '',
      color: type === 'emoji' || type === 'letter' ? prev.color : '',
    }))
  }

  const handleIconUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      message.error('请选择图片文件')
      return
    }
    try {
      const ref = await saveImageAssetFromFile(file, {
        maxWidth: 128,
        maxHeight: 128,
        quality: 0.92,
        maxBytes: 60 * 1024,
        allowAlpha: true,
      })
      setIcon({ type: 'image', value: ref, color: '' })
      message.success('图标已上传')
    } catch (error) {
      message.error(error.message || '图片处理失败')
    }
  }

  const handleSubmit = async () => {
    let values
    try {
      values = await form.validateFields()
    } catch (error) {
      return
    }

    if (icon.type !== 'auto' && !String(icon.value || '').trim()) {
      const tip = { image: '请先上传图标图片', emoji: '请选择或输入一个表情', letter: '请输入图标文字' }
      message.warning(tip[icon.type])
      return
    }

    let url
    try {
      url = normalizeUrl(values.url)
      new URL(url)
    } catch (error) {
      message.error('网址格式不正确')
      return
    }

    const name = (values.name || '').trim() || new URL(url).hostname.replace(/^www\./, '')
    const nextIcon =
      icon.type === 'auto' ? null : { type: icon.type, value: String(icon.value).trim(), color: icon.color || '' }

    await onSubmit({ ...values, name, url }, nextIcon)
  }

  return (
    <Modal
      title={title}
      open={open}
      onCancel={onCancel}
      onOk={handleSubmit}
      okText={okText}
      cancelText={cancelText}
      closeIcon={<X />}
      width={width}
      destroyOnHidden
    >
      <div className="bm-preview-row" style={previewStyle}>
        <BookmarkIcon key={iconSignature(icon, urlValue)} item={{ name: nameValue, url: urlValue, icon }} />
        <div className="bm-preview-text">
          <strong>{nameValue || '未命名站点'}</strong>
          <small>{urlValue || previewHint}</small>
        </div>
      </div>

      <Form
        key={formSeed}
        form={form}
        layout="vertical"
        preserve={false}
        requiredMark={false}
        className="bm-form"
        initialValues={initialValues}
      >
        <Form.Item name="name" label="名称">
          <Input placeholder="例如：掘金（留空自动取域名）" maxLength={20} />
        </Form.Item>
        <Form.Item name="url" label="网址" rules={[{ required: true, message: '请输入网址' }]}>
          <Input placeholder="https://juejin.cn" autoFocus />
        </Form.Item>

        {extraFields}

        <div className="bm-icon-editor">
          <div className="bm-editor-label">
            <span>图标样式</span>
            <small>{editorHint}</small>
          </div>
          <Segmented block value={icon.type} onChange={changeIconType} options={ICON_MODES} />

          {icon.type === 'image' && (
            <div className="bm-editor-panel">
              <button type="button" className="setting-btn" onClick={() => iconFileRef.current?.click()}>
                <Upload /> {icon.value ? '重新上传图标' : '上传图标图片'}
              </button>
              {icon.value && (
                <button type="button" className="link-btn" onClick={() => setIcon(EMPTY_ICON)}>
                  清除自定义图片
                </button>
              )}
              <small className="setting-tip">建议使用正方形图片，会自动压缩后保存在本机 IndexedDB。</small>
              <input ref={iconFileRef} type="file" accept="image/*" hidden onChange={handleIconUpload} />
            </div>
          )}

          {icon.type === 'emoji' && (
            <div className="bm-editor-panel">
              <Input
                value={icon.value}
                maxLength={4}
                placeholder="输入或粘贴一个 Emoji"
                onChange={(event) => setIcon((prev) => ({ ...prev, type: 'emoji', value: event.target.value }))}
              />
              <div className="bm-emoji-row">
                {EMOJI_PRESETS.map((emoji) => (
                  <button
                    type="button"
                    key={emoji}
                    className="bm-emoji-btn"
                    aria-label={`使用 ${emoji}`}
                    onClick={() => setIcon((prev) => ({ ...prev, type: 'emoji', value: emoji }))}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <IconColorsRow
                value={icon.color}
                autoStyle="rgba(255, 255, 255, 0.92)"
                autoLabel="默认底色"
                onChange={(color) => setIcon((prev) => ({ ...prev, color }))}
              />
            </div>
          )}

          {icon.type === 'letter' && (
            <div className="bm-editor-panel">
              <Input
                value={icon.value}
                maxLength={2}
                placeholder="图标文字，例如「掘」"
                onChange={(event) => setIcon((prev) => ({ ...prev, type: 'letter', value: event.target.value }))}
              />
              <IconColorsRow
                value={icon.color}
                autoStyle={letterGradient(nameValue || urlValue)}
                autoLabel="自动配色"
                onChange={(color) => setIcon((prev) => ({ ...prev, color }))}
              />
            </div>
          )}
        </div>
      </Form>
    </Modal>
  )
}
