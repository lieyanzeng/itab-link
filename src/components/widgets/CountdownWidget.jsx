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
import Widget from '../Widget'
import ThemeSwitch from '../ThemeSwitch'
import { useConfig } from '../../store/ConfigContext'
import { nextSolarTerm } from '../../services/almanac'
import { pad } from '../../utils/format'
import { readImageAsDataUrl } from '../../utils/image'
import '@/styles/CountdownWidget.css'

const MONEY = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })

const WEEK_OPTIONS = [
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
  { value: 0, label: '周日' },
]

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const DEFAULT_WORKDAYS = [1, 2, 3, 4, 5]

const BG_COLORS = [
  '',
  '#ffffff',
  '#ffd166',
  '#ff5c5c',
  '#4a2c2a',
  '#1f5f3f',
  '#3b82f6',
  '#8b5a2b',
  '#f5e6d3',
  '#2f2a25',
  '#c0392b',
  '#2563eb',
  '#16a34a',
  '#0f766e',
]

const TEXT_COLORS = ['', '#ffffff', '#111827', '#2563eb', '#7c3aed', '#ec4899', '#ef4444', '#f59e0b', '#64748b', '#22c55e', '#38bdf8']

const FONT_OPTIONS = [
  {
    value: 'system',
    label: '系统默认',
    stack:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  },
  {
    value: 'harmony',
    label: 'HarmonyOS',
    stack: '"HarmonyOS Sans SC", "HarmonyOS Sans", "HarmonyOS", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif',
  },
  { value: 'sans', label: '无衬线', stack: 'Helvetica, Arial, "PingFang SC", "Microsoft YaHei", sans-serif' },
  { value: 'serif', label: '衬线', stack: 'Georgia, "Songti SC", SimSun, serif' },
  { value: 'mono', label: '等宽', stack: '"DIN Alternate", "SFMono-Regular", Consolas, "Courier New", monospace' },
  { value: 'kai', label: '楷体', stack: '"Kaiti SC", KaiTi, STKaiti, serif' },
]

const SHOW_OPTIONS = [
  { key: 'payday', label: '发薪日' },
  { key: 'friday', label: '距离周五' },
  { key: 'solarTerm', label: '下一个节气' },
  { key: 'income', label: '今天收入' },
]

/**
 * 布局 → 内容计划（1x1 = 56×56 图标大小迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 只显示时:分，2x1 / 1x2 显示标题 + 时:分，2x2 方卡保留主计时 + 2 张信息格，
 * 4x2 宽卡对齐参考「下班倒计时」：带秒倒计时 + 一排 4 张信息格。
 */
function countdownPlan(size) {
  const key = size?.visual || size?.key || ''
  const base = { tiles: 4, seconds: true, days: true, tileCols: 4, narrow: false, mini: false, bar: false, column: false }
  if (key === 'mini') return { ...base, tiles: 0, seconds: false, days: false, tileCols: 0, narrow: false, mini: true }
  if (key === 'bar') return { ...base, tiles: 0, seconds: false, days: false, tileCols: 0, narrow: false, bar: true }
  if (key === 'column') return { ...base, tiles: 0, seconds: false, days: false, tileCols: 0, narrow: false, column: true }
  if (key === '1x1') return { ...base, tiles: 2, seconds: false, tileCols: 2, narrow: true }
  if (key === '2x1') return { ...base, tiles: 4, tileCols: 4, seconds: true, narrow: false }
  return base
}

/** 配置弹窗里的预览卡固定按大号形态渲染 */
const PREVIEW_PLAN = { tiles: 4, seconds: true, days: true, tileCols: 4, narrow: false }

/** 预览区左右箭头 / 圆点切换的背景配色 */
const PREVIEW_PRESETS = [
  { key: 'theme', label: '跟随主题', color: '' },
  { key: 'ocean', label: '深海蓝', color: '#1f4e79' },
  { key: 'sunset', label: '日落橙', color: '#b45309' },
  { key: 'forest', label: '森林绿', color: '#166534' },
  { key: 'night', label: '夜空紫', color: '#312e81' },
]

function splitTime(text) {
  const [hour, minute] = String(text || '09:00').split(':').map(Number)
  return { hour: Number.isFinite(hour) ? hour : 9, minute: Number.isFinite(minute) ? minute : 0 }
}

/** 把 HH:mm 字符串转成 TimePicker 需要的 dayjs 对象 */
function timeToDayjs(text) {
  const { hour, minute } = splitTime(text)
  return dayjs().hour(hour).minute(minute).second(0)
}

const workdayCache = new Map()

/** 某月的工作日天数，按用户选中的工作日计算 */
function workdaysIn(month, workdays) {
  const key = `${month.format('YYYY-MM')}-${workdays.join(',')}`
  if (!workdayCache.has(key)) {
    let total = 0
    for (let day = 1; day <= month.daysInMonth(); day += 1) {
      if (workdays.includes(month.date(day).day())) total += 1
    }
    workdayCache.set(key, total)
  }
  return workdayCache.get(key)
}

/** 读取配置并补齐旧配置缺失的字段 */
function readSettings(config) {
  const cd = config.countdown || {}
  const work = config.work || {}
  return {
    workdays: Array.isArray(cd.workdays) && cd.workdays.length ? cd.workdays.map(Number) : DEFAULT_WORKDAYS,
    background: { type: 'color', color: '', image: '', ...(cd.background || {}) },
    textColor: cd.textColor || '',
    font: cd.font || 'system',
    show: { payday: true, friday: true, solarTerm: true, income: true, ...(cd.show || {}) },
    dailyIncome: Math.max(0, Number(cd.dailyIncome) || 0),
    startTime: work.startTime || '09:00',
    offTime: work.offTime || '18:00',
    payday: Math.min(31, Math.max(1, Math.round(Number(work.payday) || 10))),
    monthlySalary: Math.max(0, Number(work.monthlySalary) || 0),
  }
}

/** 找到 from 之后（含 from）最近的一个工作日 */
function nextWorkday(from, workdays) {
  for (let i = 0; i <= 7; i += 1) {
    const day = from.add(i, 'day')
    if (workdays.includes(day.day())) return day
  }
  return from
}

function computeModel(now, settings) {
  const { workdays, startTime, offTime, payday, dailyIncome, monthlySalary } = settings
  const startClock = splitTime(startTime)
  const offClock = splitTime(offTime)
  const todayStart = now.startOf('day').hour(startClock.hour).minute(startClock.minute).second(0)
  const todayOff = now.startOf('day').hour(offClock.hour).minute(offClock.minute).second(0)
  const isWorkday = workdays.includes(now.day())

  let label = '下班还有'
  let target = todayOff

  if (!isWorkday) {
    const next = nextWorkday(now.startOf('day').add(1, 'day'), workdays)
    label = `距离${WEEK_LABELS[next.day()]}上班`
    target = next.hour(startClock.hour).minute(startClock.minute).second(0)
  } else if (now.isBefore(todayStart)) {
    label = '距离上班'
    target = todayStart
  } else if (now.isAfter(todayOff)) {
    const next = nextWorkday(now.startOf('day').add(1, 'day'), workdays)
    label = '距离下次上班'
    target = next.hour(startClock.hour).minute(startClock.minute).second(0)
  }

  const diff = Math.max(0, target.diff(now, 'second'))

  /** 发薪日：今天未过则取本月，已过则取下月；小月自动收尾 */
  const payMonth = now.date() <= payday ? now.startOf('month') : now.add(1, 'month').startOf('month')
  const nextPay = payMonth.date(Math.min(payday, payMonth.daysInMonth())).startOf('day')

  /** 距离周五：今天就是周五则为 0 天 */
  const fridayDays = (5 - now.day() + 7) % 7

  /** 今日收入：优先用「每天的收入」，否则按月薪折算 */
  let income = null
  if (dailyIncome > 0 || monthlySalary > 0) {
    const dailyMs = Math.max(1, todayOff.valueOf() - todayStart.valueOf())
    const workedMs = isWorkday ? Math.min(Math.max(0, now.valueOf() - todayStart.valueOf()), dailyMs) : 0
    const fraction = workedMs / dailyMs
    income = dailyIncome > 0 ? dailyIncome * fraction : (monthlySalary / Math.max(1, workdaysIn(now, workdays))) * fraction
  }

  return {
    label,
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    minutes: Math.floor((diff % 3600) / 60),
    seconds: diff % 60,
    payDays: nextPay.diff(now.startOf('day'), 'day'),
    fridayDays,
    term: nextSolarTerm(now.toDate()),
    income,
  }
}

function buildCardStyle(settings) {
  const { background, textColor, font } = settings
  const fontStack = FONT_OPTIONS.find((item) => item.value === font)?.stack || FONT_OPTIONS[0].stack
  const style = { fontFamily: fontStack }

  if (background.type === 'image' && background.image) {
    const url = String(background.image).replace(/"/g, '%22')
    style.backgroundImage = `linear-gradient(rgba(8, 15, 28, 0.28), rgba(8, 15, 28, 0.28)), url("${url}")`
    style.backgroundSize = 'cover'
    style.backgroundPosition = 'center'
    style.backgroundColor = '#16324f'
  } else if (background.color) {
    style.background = background.color
  }

  if (textColor) style['--cd-text'] = textColor
  return style
}

function CountdownContent({ model, show, plan }) {
  const tiles = []
  if (show.payday) tiles.push({ key: 'payday', label: '发薪', value: model.payDays, unit: '天' })
  if (show.friday) tiles.push({ key: 'friday', label: '距离周五', value: model.fridayDays, unit: '天' })
  if (show.solarTerm) tiles.push({ key: 'solarTerm', label: model.term.name, value: model.term.days, unit: '天' })
  if (show.income) {
    tiles.push({
      key: 'income',
      label: '今天赚了',
      value: model.income === null ? '未设置' : MONEY.format(model.income),
      unit: model.income === null ? '' : '¥',
    })
  }

  /** 按布局裁剪：信息卡取前 N 张，窄卡把「天数」并进标题行 */
  const visible = tiles.slice(0, plan.tiles)
  const showDays = plan.days && model.days > 0

  return (
    <>
      <div className="cd-main">
        <div className="cd-label">
          {model.label}
          {plan.narrow && showDays ? ` ${model.days}天` : ''}
        </div>
        <div className="cd-value">
          {showDays && !plan.narrow && (
            <>
              <span>{model.days}</span>
              <em className="cd-unit">天</em>
            </>
          )}
          <span>{plan.narrow ? model.hours : pad(model.hours)}</span>
          <em>:</em>
          <span>{pad(model.minutes)}</span>
          {plan.seconds && (
            <>
              <em className="cd-colon-sec">:</em>
              <span className="cd-seconds">{pad(model.seconds)}</span>
            </>
          )}
        </div>
      </div>

      {visible.length > 0 && (
        <div
          className="cd-tiles"
          style={{ gridTemplateColumns: `repeat(${plan.tileCols}, minmax(0, 1fr))` }}
        >
          {visible.map((tile) => (
            <div className="cd-tile" key={tile.key}>
              <span>{tile.label}</span>
              <strong>
                {tile.value}
                {tile.unit && <em>{tile.unit}</em>}
              </strong>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export default function CountdownWidget({ delay, size }) {
  const { config, patchConfig } = useConfig()
  const { message } = App.useApp()
  const [now, setNow] = useState(() => dayjs())
  const [open, setOpen] = useState(false)
  const [bgTab, setBgTab] = useState('color')
  const [imageDraft, setImageDraft] = useState('')
  const fileRef = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(dayjs()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!open) return
    const background = config.countdown?.background || {}
    setBgTab(background.type === 'image' ? 'image' : 'color')
    setImageDraft(background.image || '')
  }, [open, config.countdown?.background?.type, config.countdown?.background?.image])

  const plan = useMemo(() => countdownPlan(size), [size])
  const settings = useMemo(() => readSettings(config), [config])
  const model = useMemo(() => computeModel(now, settings), [now, settings])
  const cardStyle = useMemo(() => buildCardStyle(settings), [settings])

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

  const changeDailyIncome = (next) => {
    patchConfig({ countdown: { dailyIncome: Math.max(0, Math.round(next)) } })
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
    <>
      <Widget
        className="countdown-widget is-clickable"
        delay={delay}
        size={size}
        style={cardStyle}
        onClick={() => setOpen(true)}
      >
        <CountdownContent model={model} show={settings.show} plan={plan} />
      </Widget>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        title={null}
        closable={false}
        centered
        width={1040}
        rootClassName="cd-config-modal"
        styles={{ body: { padding: 0 } }}
      >
      <div className="cd-config">
        <button type="button" className="cd-config-close" onClick={() => setOpen(false)} aria-label="关闭">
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
                value={[timeToDayjs(settings.startTime), timeToDayjs(settings.offTime)]}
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

          <div className="cd-config-row">
            <span className="cd-config-label">字体颜色</span>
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

          <div className="cd-config-row">
            <span className="cd-config-label">每天的收入</span>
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

          <Button type="primary" block className="cd-done-btn" onClick={() => setOpen(false)}>
            完成
          </Button>
        </div>
      </div>
      </Modal>
    </>
  )
}
