import { useEffect, useMemo, useRef, useState } from 'react'
import dayjs from 'dayjs'
import { App, Button, Checkbox, Input, InputNumber, Modal, Radio, Select, TimePicker, Tooltip } from 'antd'
import {
  ClockCircleOutlined,
  CloseOutlined,
  MinusOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import ThemeSwitch from '../ThemeSwitch'
import { useConfig } from '../../store/ConfigContext'
import { readImageAsDataUrl } from '../../utils/image'
import {
  BG_COLORS,
  CountdownContent,
  DEFAULT_WORKDAYS,
  FONT_OPTIONS,
  PREVIEW_PLAN,
  PREVIEW_PRESETS,
  SHOW_OPTIONS,
  TEXT_COLORS,
  WEEK_OPTIONS,
  buildCardStyle,
  computeModel,
  readSettings,
  timeToDayjs,
} from './countdownShared'

/** 下班倒计时配置弹窗：按需加载，拆出 TimePicker / Select / InputNumber 等重控件 */
export default function CountdownSettingsModal({ open, onClose }) {
  const { config, patchConfig } = useConfig()
  const { message } = App.useApp()
  const [now, setNow] = useState(() => dayjs())
  const [bgTab, setBgTab] = useState('color')
  const [imageDraft, setImageDraft] = useState('')
  const fileRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    setNow(dayjs())
    const timer = setInterval(() => setNow(dayjs()), 1000)
    return () => clearInterval(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const background = config.countdown?.background || {}
    setBgTab(background.type === 'image' ? 'image' : 'color')
    setImageDraft(background.image || '')
  }, [open, config.countdown?.background?.type, config.countdown?.background?.image])

  const settings = useMemo(() => readSettings(config), [config])
  const model = useMemo(() => computeModel(now, settings), [now, settings])
  const cardStyle = useMemo(() => buildCardStyle(settings), [settings])
  /** 必须保持引用稳定：now 每秒刷新会重渲染弹窗，新数组会让 RangePicker 重置内部选中值 */
  const timeRange = useMemo(
    () => [timeToDayjs(settings.startTime), timeToDayjs(settings.offTime)],
    [settings.startTime, settings.offTime],
  )

  const changeWorkdays = (values) => {
    if (!values.length) {
      message.warning('至少保留一个工作日')
      return
    }
    const next = [...values].sort(
      (a, b) => WEEK_OPTIONS.findIndex((item) => item.value === a) - WEEK_OPTIONS.findIndex((item) => item.value === b),
    )
    patchConfig({ countdown: { workdays: next } })
  }

  const setWorkdayPreset = () => {
    patchConfig({ countdown: { workdays: DEFAULT_WORKDAYS } })
  }

  const changeShow = (values) => {
    const next = SHOW_OPTIONS.reduce((result, item) => ({ ...result, [item.key]: values.includes(item.key) }), {})
    patchConfig({ countdown: { show: next } })
  }

  const applyBackground = (patch) => {
    patchConfig({ countdown: { background: patch } })
  }

  const handleImageUrl = () => {
    const url = imageDraft.trim()
    if (!/^https?:\/\//i.test(url)) {
      message.warning('请输入完整的图片地址（以 http 开头）')
      return
    }
    applyBackground({ type: 'image', image: url })
    message.success('背景图片已更新')
  }

  const handleUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      message.error('请选择图片文件')
      return
    }
    try {
      const dataUrl = await readImageAsDataUrl(file, { maxWidth: 960, quality: 0.86 })
      applyBackground({ type: 'image', image: dataUrl })
      setImageDraft(dataUrl)
      message.success('背景图片已更新')
    } catch (error) {
      message.error(error.message || '图片处理失败')
    }
  }

  const changeIncomeMode = (mode) => {
    patchConfig({ countdown: { incomeMode: mode } })
  }

  const changeMonthlyIncome = (next) => {
    patchConfig({
      work: { monthlySalary: Math.max(0, Math.round(next)) },
      countdown: { incomeMode: 'monthly' },
    })
  }

  const changeDailyIncome = (next) => {
    patchConfig({
      countdown: { dailyIncome: Math.max(0, Math.round(next)), incomeMode: 'daily' },
    })
  }

  const applyPreset = (preset) => {
    applyBackground({ type: 'color', color: preset.color })
  }

  const presetIndex = PREVIEW_PRESETS.findIndex(
    (preset) => settings.background.type !== 'image' && preset.color === settings.background.color,
  )
  const cyclePreset = (step) => {
    const base = presetIndex >= 0 ? presetIndex : 0
    const next = (base + step + PREVIEW_PRESETS.length) % PREVIEW_PRESETS.length
    applyPreset(PREVIEW_PRESETS[next])
  }

  const isWorkdayPreset =
    settings.workdays.length === DEFAULT_WORKDAYS.length &&
    DEFAULT_WORKDAYS.every((value) => settings.workdays.includes(value))

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      title={null}
      closable={false}
      centered
      width={1040}
      rootClassName="cd-config-modal"
      styles={{ body: { padding: 0 } }}
    >
      <div className="cd-config">
        <button type="button" className="cd-config-close" onClick={onClose} aria-label="关闭">
          <CloseOutlined />
        </button>

        <ThemeSwitch className="cd-modal-theme" />

        <div className="cd-config-preview">
          <div className="cd-preview-title">实时预览</div>
          <div className="cd-preview-stage">
            <button
              type="button"
              className="cd-preview-arrow"
              onClick={() => cyclePreset(-1)}
              aria-label="上一个背景"
            >
              ‹
            </button>
            <div className="widget countdown-widget cd-preview-card" style={cardStyle}>
              <div className="widget-body">
                <CountdownContent model={model} show={settings.show} plan={PREVIEW_PLAN} />
              </div>
            </div>
            <button
              type="button"
              className="cd-preview-arrow"
              onClick={() => cyclePreset(1)}
              aria-label="下一个背景"
            >
              ›
            </button>
          </div>
          <div className="cd-preview-dots">
            {PREVIEW_PRESETS.map((preset, index) => (
              <button
                type="button"
                key={preset.key}
                className={`cd-preview-dot ${index === presetIndex ? 'is-active' : ''}`}
                onClick={() => applyPreset(preset)}
                aria-label={preset.label}
                title={preset.label}
              />
            ))}
          </div>
        </div>

        <div className="cd-config-panel">
          <div className="cd-config-row">
            <span className="cd-config-label">工作日</span>
            <div className="cd-chips">
              <Checkbox.Group
                className="cd-chip-group"
                value={settings.workdays}
                onChange={changeWorkdays}
                options={WEEK_OPTIONS.map((item) => ({ label: item.label, value: item.value }))}
              />
              <Button className={`cd-preset-chip ${isWorkdayPreset ? 'is-active' : ''}`} onClick={setWorkdayPreset}>
                工作日
              </Button>
            </div>
          </div>

          <div className="cd-config-row">
            <span className="cd-config-label">工作时间</span>
            <div className="cd-time-box">
              <ClockCircleOutlined />
              <TimePicker.RangePicker
                className="cd-time-range"
                value={timeRange}
                format="HH:mm"
                allowClear={false}
                needConfirm={false}
                onChange={(values) => {
                  if (!values?.[0] || !values?.[1]) return
                  patchConfig({
                    work: {
                      startTime: values[0].format('HH:mm'),
                      offTime: values[1].format('HH:mm'),
                    },
                  })
                }}
              />
            </div>
          </div>

          <div className="cd-config-block">
            <div className="cd-config-block-head">
              <span className="cd-config-label">背景</span>
              <Radio.Group
                className="cd-bg-tabs"
                value={bgTab}
                onChange={(event) => setBgTab(event.target.value)}
                optionType="button"
                buttonStyle="solid"
                size="small"
                options={[
                  { label: '颜色', value: 'color' },
                  { label: '图片', value: 'image' },
                ]}
              />
            </div>

            {bgTab === 'color' ? (
              <div className="cd-swatches">
                {BG_COLORS.map((color) => {
                  const active = settings.background.type !== 'image' && settings.background.color === color
                  return (
                    <button
                      type="button"
                      key={color || 'default'}
                      className={`cd-swatch ${active ? 'is-active' : ''}`}
                      style={{
                        background: color || 'linear-gradient(135deg, #1f2937 0%, #1f2937 48%, #f8fafc 52%, #f8fafc 100%)',
                      }}
                      onClick={() => applyBackground({ type: 'color', color })}
                      aria-label={color || '跟随主题'}
                      title={color || '跟随主题'}
                    />
                  )
                })}
                <label className="cd-swatch cd-swatch-custom" title="自定义颜色">
                  <input
                    type="color"
                    value={settings.background.color || '#1f3a5f'}
                    onChange={(event) => applyBackground({ type: 'color', color: event.target.value })}
                  />
                </label>
              </div>
            ) : (
              <div className="cd-image-config">
                <div className="cd-image-row">
                  <Input
                    className="cd-text-input"
                    value={imageDraft}
                    onChange={(event) => setImageDraft(event.target.value)}
                    onPressEnter={handleImageUrl}
                    placeholder="粘贴在线图片地址（https://...）"
                  />
                  <Button className="cd-small-btn" onClick={handleImageUrl}>
                    应用
                  </Button>
                </div>
                <div className="cd-image-actions">
                  <Button className="cd-small-btn" icon={<UploadOutlined />} onClick={() => fileRef.current?.click()}>
                    上传本地图片
                  </Button>
                  {settings.background.image && (
                    <Button
                      type="link"
                      className="cd-link-btn"
                      onClick={() => {
                        applyBackground({ type: 'color', image: '' })
                        setImageDraft('')
                      }}
                    >
                      清除图片
                    </Button>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUpload} />
                </div>
              </div>
            )}
          </div>

          <div className="cd-config-block">
            <div className="cd-config-block-head">
              <span className="cd-config-label">字体颜色</span>
            </div>
            <div className="cd-swatches">
              {TEXT_COLORS.map((color) => (
                <button
                  type="button"
                  key={color || 'default'}
                  className={`cd-swatch ${settings.textColor === color ? 'is-active' : ''}`}
                  style={{
                    background: color || 'linear-gradient(135deg, #111827 0%, #111827 48%, #ffffff 52%, #ffffff 100%)',
                  }}
                  onClick={() => patchConfig({ countdown: { textColor: color } })}
                  aria-label={color || '跟随主题'}
                  title={color || '跟随主题'}
                />
              ))}
              <label className="cd-swatch cd-swatch-custom" title="自定义字体颜色">
                <input
                  type="color"
                  value={settings.textColor || '#ffffff'}
                  onChange={(event) => patchConfig({ countdown: { textColor: event.target.value } })}
                />
              </label>
            </div>
          </div>

          <div className="cd-config-row">
            <span className="cd-config-label">字体</span>
            <Select
              className="cd-ant-select"
              value={settings.font}
              onChange={(value) => patchConfig({ countdown: { font: value } })}
              options={FONT_OPTIONS.map((item) => ({ value: item.value, label: item.label }))}
              aria-label="字体"
            />
          </div>

          <div className="cd-config-row cd-config-row-wrap">
            <span className="cd-config-label">
              显示更多
              <Tooltip title="选择要在倒计时下方显示的数据卡片">
                <QuestionCircleOutlined className="cd-help-icon" />
              </Tooltip>
            </span>
            <div className="cd-toggles">
              <Checkbox.Group
                className="cd-chip-group"
                value={SHOW_OPTIONS.filter((item) => settings.show[item.key]).map((item) => item.key)}
                onChange={changeShow}
                options={SHOW_OPTIONS.map((item) => ({ label: item.label, value: item.key }))}
              />
            </div>
          </div>

          <div className="cd-config-row">
            <span className="cd-config-label">发薪日</span>
            <div className="cd-inline">
              <span>每月</span>
              <Select
                className="cd-ant-select cd-ant-select-sm"
                value={settings.payday}
                onChange={(value) => patchConfig({ work: { payday: Number(value) } })}
                options={Array.from({ length: 31 }, (_, index) => ({ value: index + 1, label: String(index + 1) }))}
                popupMatchSelectWidth={false}
                aria-label="发薪日"
              />
              <span>日</span>
            </div>
          </div>

          <div className={`cd-config-row cd-income-row ${settings.incomeMode === 'monthly' ? 'is-active' : ''}`}>
            <label className="cd-income-pick">
              <Radio
                checked={settings.incomeMode === 'monthly'}
                onChange={() => changeIncomeMode('monthly')}
              />
              <span className="cd-config-label">每月的收入</span>
            </label>
            <div className="cd-stepper">
              <Button
                className="cd-step-btn"
                shape="circle"
                size="small"
                icon={<MinusOutlined />}
                onClick={() => changeMonthlyIncome(settings.monthlySalary - 1)}
                aria-label="减少每月收入"
              />
              <InputNumber
                className="cd-income-input"
                min={0}
                precision={0}
                controls={false}
                value={settings.monthlySalary}
                onChange={(value) => changeMonthlyIncome(Number(value) || 0)}
                aria-label="每月的收入"
              />
              <Button
                className="cd-step-btn"
                shape="circle"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => changeMonthlyIncome(settings.monthlySalary + 1)}
                aria-label="增加每月收入"
              />
            </div>
          </div>

          <div className={`cd-config-row cd-income-row ${settings.incomeMode === 'daily' ? 'is-active' : ''}`}>
            <label className="cd-income-pick">
              <Radio
                checked={settings.incomeMode === 'daily'}
                onChange={() => changeIncomeMode('daily')}
              />
              <span className="cd-config-label">每天的收入</span>
            </label>
            <div className="cd-stepper">
              <Button
                className="cd-step-btn"
                shape="circle"
                size="small"
                icon={<MinusOutlined />}
                onClick={() => changeDailyIncome(settings.dailyIncome - 1)}
                aria-label="减少每天收入"
              />
              <InputNumber
                className="cd-income-input"
                min={0}
                precision={0}
                controls={false}
                value={settings.dailyIncome}
                onChange={(value) => changeDailyIncome(Number(value) || 0)}
                aria-label="每天的收入"
              />
              <Button
                className="cd-step-btn"
                shape="circle"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => changeDailyIncome(settings.dailyIncome + 1)}
                aria-label="增加每天收入"
              />
            </div>
          </div>

          <Button type="primary" block className="cd-done-btn" onClick={onClose}>
            完成
          </Button>
        </div>
      </div>
    </Modal>
  )
}
