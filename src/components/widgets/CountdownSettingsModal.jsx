import { useEffect, useMemo, useRef, useState } from 'react'
import dayjs from 'dayjs'
import { App, Button, Input, InputNumber, Modal, Select, Slider, TimePicker, Tooltip } from 'antd'
import {
  Briefcase,
  CalendarDays,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Coins,
  Eye,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Paintbrush,
  Palette,
  PartyPopper,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Type,
  Upload,
  Wallet,
  X,
} from 'lucide-react'
import { useConfig } from '../../store/ConfigContext'
import { isAssetRef, saveImageAssetFromFile } from '../../utils/assets'
import { useAssetUrl } from '../../utils/useAssetUrl'
import { COUNTDOWN_BACKGROUNDS } from '../../config/countdownBackgrounds'
import { MascotBird, MascotCat } from './CountdownMascot'
import {
  BG_COLORS,
  FONT_OPTIONS,
  MONEY,
  SHOW_OPTIONS,
  TEXT_COLORS,
  WEEK_FULL,
  WEEK_OPTIONS,
  WORKDAY_PRESETS,
  buildCardStyle,
  computeModel,
  formatClock,
  readSettings,
  timeToDayjs,
  workdayPresetOf,
} from './countdownShared'
import '@/styles/CountdownSettingsModal.css'

/** 左侧「组件预览」：日期、状态、主倒计时、今日进度与四格数据 */
function BasicPreview({ now, model, settings }) {
  const dateText = `${now.month() + 1}月${now.date()}日 · ${WEEK_FULL[now.day()]}`
  const Mascot = settings.mascot === 'bird' ? MascotBird : MascotCat
  const incomeText = model.income === null ? '未设置' : `¥${MONEY.format(model.income)}`

  return (
    <div className="cd-basic">
      <div className="cd-basic-head">
        <span className="cd-basic-date">
          <CalendarDays size={16} />
          {dateText}
        </span>
        <span className={`cd-status is-${model.status.key}`}>
          <Briefcase size={13} />
          {model.status.label}
        </span>
      </div>

      <div className="cd-basic-main">
        <div className="cd-basic-copy">
          <div className="cd-basic-title">{model.label}</div>
          <div className="cd-basic-clock">
            {model.days > 0 && <span className="cd-basic-days">{model.days}天</span>}
            {formatClock(model)}
          </div>
        </div>
        <Mascot className="cd-basic-mascot" />
      </div>

      <div className="cd-basic-progress">
        <div className="cd-basic-track">
          <span style={{ width: `${model.progress}%` }} />
        </div>
        <div className="cd-basic-meta">
          <span>{settings.startTime} 上班</span>
          <em>今日进度 {model.progress}%</em>
          <span>{settings.offTime} 下班</span>
        </div>
      </div>

      <div className="cd-basic-grid">
        <div className="cd-basic-cell">
          <div className="cd-basic-cell-head">
            <Wallet size={16} className="is-blue" />
            发薪日
          </div>
          <div className="cd-basic-cell-value">还有 {model.payDays} 天</div>
          <div className="cd-basic-cell-sub">每月 {settings.payday} 日</div>
        </div>
        <div className="cd-basic-cell">
          <div className="cd-basic-cell-head">
            <CalendarHeart size={16} className="is-amber" />
            距离休息日
          </div>
          <div className="cd-basic-cell-value">
            {model.restDays === null ? '全周无休' : model.restDays === 0 ? '今天休息' : `还有 ${model.restDays} 天`}
          </div>
          <div className="cd-basic-cell-sub">{model.restName}</div>
        </div>
        <div className="cd-basic-cell">
          <div className="cd-basic-cell-head">
            <PartyPopper size={16} className="is-coral" />
            下一个节日
            <ChevronRight size={14} className="cd-basic-cell-more" />
          </div>
          <div className="cd-basic-cell-value">{model.festival.name}</div>
          <div className="cd-basic-cell-sub">还有 {model.festival.days} 天</div>
        </div>
        <div className="cd-basic-cell">
          <div className="cd-basic-cell-head">
            <TrendingUp size={16} className="is-green" />
            今天赚了
          </div>
          <div className="cd-basic-cell-value">{incomeText}</div>
          <div className="cd-basic-cell-sub">本月已赚 ¥{MONEY.format(model.monthEarned)}</div>
        </div>
      </div>
    </div>
  )
}

/** 左侧「今日概览」：桌面组件卡片的真实外观预览，可左右切换内置场景 */
function LookPreview({ model, settings, cardStyle, presetIndex, onCycle, onPickPreset }) {
  const Mascot = settings.mascot === 'bird' ? MascotBird : MascotCat
  const festival = model.festival || model.term
  const tiles = []
  if (settings.show.payday) tiles.push({ key: 'payday', label: '发薪', value: model.payDays, unit: '天' })
  if (settings.show.friday) tiles.push({ key: 'friday', label: '距离周五', value: model.fridayDays, unit: '天' })
  if (settings.show.solarTerm) tiles.push({ key: 'solarTerm', label: festival.name, value: festival.days, unit: '天' })
  if (settings.show.income) {
    tiles.push({
      key: 'income',
      label: '今天赚了',
      value: model.income === null ? '未设置' : MONEY.format(model.income),
      unit: model.income === null ? '' : '¥',
    })
  }

  return (
    <div className="cd-look">
      <div className="cd-look-stage">
        <button type="button" className="cd-look-arrow" onClick={() => onCycle(-1)} aria-label="上一个背景">
          <ChevronLeft size={18} />
        </button>
        <div className="cd-look-card" style={cardStyle}>
          <div className="cd-look-copy">
            <div className="cd-look-label">{model.label}</div>
            <div className={`cd-look-clock ${model.days > 0 ? 'is-days' : ''}`}>{formatClock(model, true)}</div>
            {tiles.length > 0 && (
              <div className="cd-look-tiles">
                {tiles.map((tile) => (
                  <div className="cd-look-tile" key={tile.key}>
                    <span>{tile.label}</span>
                    <strong>
                      {tile.value}
                      {tile.unit && <em>{tile.unit}</em>}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
          <Mascot className="cd-look-mascot" />
        </div>
        <button type="button" className="cd-look-arrow" onClick={() => onCycle(1)} aria-label="下一个背景">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="cd-look-dots">
        {COUNTDOWN_BACKGROUNDS.map((item, index) => (
          <button
            type="button"
            key={item.key}
            className={`cd-look-dot ${index === presetIndex ? 'is-on' : ''}`}
            onClick={() => onPickPreset(item.key)}
            aria-label={item.label}
            title={item.label}
          />
        ))}
      </div>
    </div>
  )
}

/** 下班倒计时配置弹窗：左侧预览 + 右侧「基础设置 / 外观」双标签，按需加载 */
export default function CountdownSettingsModal({ open, onClose }) {
  const { config, patchConfig } = useConfig()
  const { message } = App.useApp()
  const [now, setNow] = useState(() => dayjs())
  const [tab, setTab] = useState('basic')
  const [expanded, setExpanded] = useState(false)
  const [imageDraft, setImageDraft] = useState('')
  const fileRef = useRef(null)
  const thumbsRef = useRef(null)
  const thumbDragRef = useRef({ active: false, pointerId: null, startX: 0, startLeft: 0, moved: false })

  useEffect(() => {
    if (!open) return undefined
    setNow(dayjs())
    const timer = setInterval(() => setNow(dayjs()), 1000)
    return () => clearInterval(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const image = config.countdown?.background?.image || ''
    setImageDraft(isAssetRef(image) ? '' : image)
  }, [open, config.countdown?.background?.image])

  const settings = useMemo(() => readSettings(config), [config])
  const backgroundImageUrl = useAssetUrl(
    settings.background.type === 'image' ? settings.background.image : '',
  )
  const model = useMemo(() => computeModel(now, settings), [now, settings])
  const cardStyle = useMemo(() => buildCardStyle(settings, backgroundImageUrl), [settings, backgroundImageUrl])
  /** 必须保持引用稳定：now 每秒刷新会重渲染弹窗，新数组会让 RangePicker 重置内部选中值 */
  const timeRange = useMemo(
    () => [timeToDayjs(settings.startTime), timeToDayjs(settings.offTime)],
    [settings.startTime, settings.offTime],
  )
  const lunchRange = useMemo(
    () => [timeToDayjs(settings.lunch.start), timeToDayjs(settings.lunch.end)],
    [settings.lunch.start, settings.lunch.end],
  )

  const bgTab = settings.background.type === 'image' ? 'image' : 'color'
  const presetIndex = settings.background.type === 'image' && !settings.background.image
    ? COUNTDOWN_BACKGROUNDS.findIndex((item) => item.key === settings.background.preset)
    : -1
  const workdayPreset = workdayPresetOf(settings.workdays)
  const incomeAmount = settings.incomeMode === 'monthly' ? settings.monthlySalary : settings.dailyIncome
  const customBgColor = bgTab === 'color' && Boolean(settings.background.color) && !BG_COLORS.includes(settings.background.color)
  const customTextColor = Boolean(settings.textColor) && !TEXT_COLORS.includes(settings.textColor)

  /** 背景预设超出宽度时：鼠标滚轮纵向滚动转横向滑动（需 non-passive 才能拦住面板滚动） */
  useEffect(() => {
    const el = thumbsRef.current
    if (!open || tab !== 'look' || bgTab !== 'image' || !el) return undefined
    const onWheel = (event) => {
      if (el.scrollWidth <= el.clientWidth) return
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      el.scrollLeft += event.deltaY
      event.preventDefault()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [open, tab, bgTab])

  const onThumbPointerDown = (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    const el = thumbsRef.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    thumbDragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startLeft: el.scrollLeft,
      moved: false,
    }
  }

  const onThumbPointerMove = (event) => {
    const drag = thumbDragRef.current
    const el = thumbsRef.current
    if (!drag.active || !el) return
    const dx = event.clientX - drag.startX
    if (!drag.moved) {
      if (Math.abs(dx) <= 4) return
      /** 超过阈值才算拖拽：避免普通点击被指针捕获吞掉，导致选不中预设 */
      drag.moved = true
      el.classList.add('is-dragging')
      try {
        el.setPointerCapture?.(drag.pointerId)
      } catch {
        /* 捕获失败时仍可在条内拖动 */
      }
    }
    el.scrollLeft = drag.startLeft - dx
  }

  const endThumbDrag = () => {
    const drag = thumbDragRef.current
    if (!drag.active) return
    drag.active = false
    const el = thumbsRef.current
    el?.classList.remove('is-dragging')
    if (el && drag.pointerId !== null) {
      try {
        el.releasePointerCapture?.(drag.pointerId)
      } catch {
        /* 指针已释放时忽略 */
      }
    }
  }

  const changeWorkdays = (next) => {
    if (!next.length) {
      message.warning('至少保留一个工作日')
      return
    }
    const sorted = [...next].sort(
      (a, b) => WEEK_OPTIONS.findIndex((item) => item.value === a) - WEEK_OPTIONS.findIndex((item) => item.value === b),
    )
    patchConfig({ countdown: { workdays: sorted } })
  }

  const toggleWorkday = (value) => {
    const has = settings.workdays.includes(value)
    changeWorkdays(has ? settings.workdays.filter((item) => item !== value) : [...settings.workdays, value])
  }

  const setWorkdayPreset = (key) => {
    const preset = WORKDAY_PRESETS.find((item) => item.key === key)
    if (preset) patchConfig({ countdown: { workdays: [...preset.days] } })
  }

  const changeShow = (key) => {
    patchConfig({ countdown: { show: { [key]: !settings.show[key] } } })
  }

  const applyBackground = (patch) => {
    patchConfig({ countdown: { background: patch } })
  }

  const selectPreset = (key) => {
    applyBackground({ type: 'image', preset: key, image: '' })
  }

  const selectColor = (color) => {
    applyBackground({ type: 'color', color })
  }

  const switchBgTab = (next) => {
    if (next === bgTab) return
    if (next === 'image') {
      applyBackground({ type: 'image', preset: settings.background.preset || COUNTDOWN_BACKGROUNDS[0].key })
    } else {
      applyBackground({ type: 'color' })
    }
  }

  const cyclePreset = (step) => {
    const base = presetIndex >= 0 ? presetIndex : 0
    const next = (base + step + COUNTDOWN_BACKGROUNDS.length) % COUNTDOWN_BACKGROUNDS.length
    selectPreset(COUNTDOWN_BACKGROUNDS[next].key)
  }

  const handleImageUrl = () => {
    const url = imageDraft.trim()
    if (!/^https?:\/\//i.test(url)) {
      message.warning('请输入完整的图片地址（以 http 开头）')
      return
    }
    applyBackground({ type: 'image', image: url, preset: '' })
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
      const ref = await saveImageAssetFromFile(file, {
        maxWidth: 1280,
        maxHeight: 800,
        quality: 0.86,
        maxBytes: 350 * 1024,
      })
      applyBackground({ type: 'image', image: ref, preset: '' })
      setImageDraft('')
      message.success('背景图片已更新')
    } catch (error) {
      message.error(error.message || '图片处理失败')
    }
  }

  const clearImage = () => {
    applyBackground({ type: 'color', image: '', preset: '' })
    setImageDraft('')
  }

  const changeIncomeMode = (mode) => {
    if (mode === settings.incomeMode) return
    const patch = { countdown: { incomeMode: mode } }
    /** 切换月薪 / 日薪时，若目标口径还没有金额，就按当月工作日折算带过去 */
    if (mode === 'monthly' && settings.monthlySalary <= 0 && settings.dailyIncome > 0) {
      patch.work = { monthlySalary: Math.round(settings.dailyIncome * model.monthWorkdays) }
    }
    if (mode === 'daily' && settings.dailyIncome <= 0 && settings.monthlySalary > 0) {
      patch.countdown.dailyIncome = Math.round(settings.monthlySalary / Math.max(1, model.monthWorkdays))
    }
    patchConfig(patch)
  }

  const changeIncomeAmount = (value) => {
    const amount = Math.max(0, Math.round(Number(value) || 0))
    if (settings.incomeMode === 'monthly') patchConfig({ work: { monthlySalary: amount } })
    else patchConfig({ countdown: { dailyIncome: amount } })
  }

  const toggleLunch = () => {
    patchConfig({ countdown: { lunch: { enabled: !settings.lunch.enabled } } })
  }

  const changeLunch = (values) => {
    if (!values?.[0] || !values?.[1]) return
    patchConfig({
      countdown: { lunch: { start: values[0].format('HH:mm'), end: values[1].format('HH:mm') } },
    })
  }

  const basicPanel = (
    <>
      <section className="cd-card">
        <div className="cd-row">
          <span className="cd-row-label">
            <CalendarDays size={16} />
            工作日
          </span>
          <Select
            className="cd-pill-select cd-select-workday"
            value={workdayPreset}
            onChange={setWorkdayPreset}
            options={[
              ...WORKDAY_PRESETS.map((item) => ({ value: item.key, label: item.label })),
              { value: 'custom', label: '自定义' },
            ]}
            popupMatchSelectWidth={false}
            aria-label="工作日预设"
          />
        </div>
        <div className="cd-week-row">
          {WEEK_OPTIONS.map((item) => {
            const active = settings.workdays.includes(item.value)
            return (
              <button
                type="button"
                key={item.value}
                className={`cd-week-chip ${active ? 'is-on' : ''}`}
                aria-pressed={active}
                onClick={() => toggleWorkday(item.value)}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </section>

      <section className="cd-card">
        <div className="cd-row">
          <span className="cd-row-label">
            <Clock size={16} />
            工作时间
          </span>
          <div className="cd-time-pill">
            <Clock size={14} />
            <TimePicker.RangePicker
              className="cd-time-range"
              value={timeRange}
              format="HH:mm"
              allowClear={false}
              needConfirm={false}
              suffixIcon={null}
              separator={<span className="cd-time-sep">至</span>}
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
        <div className="cd-row is-divided">
          <span className="cd-row-label">
            <Coffee size={16} />
            午休时间
          </span>
          <div className="cd-row-right">
            {settings.lunch.enabled && (
              <div className="cd-time-pill is-compact">
                <TimePicker.RangePicker
                  className="cd-time-range"
                  value={lunchRange}
                  format="HH:mm"
                  allowClear={false}
                  needConfirm={false}
                  suffixIcon={null}
                  separator={<span className="cd-time-sep">至</span>}
                  onChange={changeLunch}
                />
              </div>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={settings.lunch.enabled}
              aria-label="午休时间"
              className={`cd-switch ${settings.lunch.enabled ? 'is-on' : ''}`}
              onClick={toggleLunch}
            >
              <span />
            </button>
          </div>
        </div>
      </section>

      <section className="cd-card">
        <div className="cd-row">
          <span className="cd-row-label">
            <Wallet size={16} />
            发薪日
          </span>
          <div className="cd-row-right">
            <span className="cd-unit-text">每月</span>
            <Select
              className="cd-pill-select cd-select-payday"
              value={settings.payday}
              onChange={(value) => patchConfig({ work: { payday: Number(value) } })}
              options={Array.from({ length: 31 }, (_, index) => ({ value: index + 1, label: String(index + 1) }))}
              popupMatchSelectWidth={false}
              aria-label="发薪日"
            />
            <span className="cd-unit-text">日</span>
          </div>
        </div>
        <div className="cd-row is-divided">
          <span className="cd-row-label">
            <Coins size={16} />
            收入
          </span>
          <div className="cd-row-right">
            <Select
              className="cd-pill-select cd-select-income"
              value={settings.incomeMode}
              onChange={changeIncomeMode}
              options={[
                { value: 'monthly', label: '月薪' },
                { value: 'daily', label: '日薪' },
              ]}
              popupMatchSelectWidth={false}
              aria-label="收入方式"
            />
            <div className="cd-money">
              <span>¥</span>
              <InputNumber
                className="cd-money-input"
                min={0}
                precision={0}
                controls={false}
                value={incomeAmount}
                onChange={changeIncomeAmount}
                aria-label="收入金额"
              />
            </div>
          </div>
        </div>
        <div className="cd-income-summary">
          本月工作 {model.monthWorkdays} 天，折合每日 ¥{MONEY.format(model.dailyAvg)}
        </div>
      </section>
    </>
  )

  const lookPanel = (
    <>
      <section className="cd-card">
        <div className="cd-row">
          <span className="cd-row-label">
            <LayoutGrid size={16} />
            显示内容
            <Tooltip title="选择要在倒计时下方显示的数据卡片">
              <Info size={14} className="cd-info-icon" />
            </Tooltip>
          </span>
          <div className="cd-chip-row">
            {SHOW_OPTIONS.map((item) => {
              const active = Boolean(settings.show[item.key])
              return (
                <button
                  type="button"
                  key={item.key}
                  className={`cd-soft-chip ${active ? 'is-on' : ''}`}
                  aria-pressed={active}
                  onClick={() => changeShow(item.key)}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>
        <div className="cd-row is-divided">
          <span className="cd-row-label">
            <Sparkles size={16} />
            形象
          </span>
          <div className="cd-chip-row">
            <button
              type="button"
              className={`cd-mascot-opt ${settings.mascot === 'cat' ? 'is-on' : ''}`}
              aria-pressed={settings.mascot === 'cat'}
              onClick={() => patchConfig({ countdown: { mascot: 'cat' } })}
            >
              <MascotCat className="cd-mascot-mini" />
              元气猫
            </button>
            <button
              type="button"
              className={`cd-mascot-opt ${settings.mascot === 'bird' ? 'is-on' : ''}`}
              aria-pressed={settings.mascot === 'bird'}
              onClick={() => patchConfig({ countdown: { mascot: 'bird' } })}
            >
              <MascotBird className="cd-mascot-mini" />
              加油鸟
            </button>
          </div>
        </div>
      </section>

      <section className="cd-card">
        <div className="cd-row">
          <span className="cd-row-label">
            <ImageIcon size={16} />
            背景
          </span>
          <div className="cd-seg">
            <button type="button" className={bgTab === 'color' ? 'is-on' : ''} onClick={() => switchBgTab('color')}>
              颜色
            </button>
            <button type="button" className={bgTab === 'image' ? 'is-on' : ''} onClick={() => switchBgTab('image')}>
              图片
            </button>
          </div>
        </div>

        {bgTab === 'image' ? (
          <>
            <div
              className="cd-thumbs"
              ref={thumbsRef}
              onPointerDown={onThumbPointerDown}
              onPointerMove={onThumbPointerMove}
              onPointerUp={endThumbDrag}
              onPointerCancel={endThumbDrag}
              onPointerLeave={endThumbDrag}
              onClickCapture={(event) => {
                if (!thumbDragRef.current.moved) return
                thumbDragRef.current.moved = false
                event.preventDefault()
                event.stopPropagation()
              }}
            >
              {COUNTDOWN_BACKGROUNDS.map((item) => {
                const active = presetIndex >= 0 && settings.background.preset === item.key
                return (
                  <button
                    type="button"
                    key={item.key}
                    className={`cd-thumb ${active ? 'is-on' : ''}`}
                    style={{ backgroundImage: `url("${item.image}")` }}
                    onClick={() => selectPreset(item.key)}
                    title={item.label}
                    aria-label={item.label}
                  />
                )
              })}
            </div>
            <div className="cd-image-row">
              <Input
                className="cd-image-input"
                value={imageDraft}
                onChange={(event) => setImageDraft(event.target.value)}
                onPressEnter={handleImageUrl}
                placeholder={
                  isAssetRef(settings.background.image)
                    ? '已使用本地上传图片（可粘贴链接替换）'
                    : '粘贴图片链接（https://...）'
                }
              />
              <Button className="cd-mini-btn" onClick={handleImageUrl}>
                应用
              </Button>
              <Button
                className="cd-mini-btn cd-upload-btn"
                icon={<Upload size={15} />}
                onClick={() => fileRef.current?.click()}
                aria-label="上传本地图片"
                title="上传本地图片"
              />
              {settings.background.image && (
                <Button type="link" className="cd-clear-btn" onClick={clearImage}>
                  清除
                </Button>
              )}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUpload} />
            </div>
          </>
        ) : (
          <div className="cd-colors">
            {BG_COLORS.map((color) => {
              const active = bgTab === 'color' && settings.background.color === color
              return (
                <button
                  type="button"
                  key={color || 'default'}
                  className={`cd-color-dot ${active ? 'is-on' : ''} ${color ? '' : 'is-plain'}`}
                  style={{
                    background: color || 'linear-gradient(135deg, #1f2937 0%, #1f2937 48%, #f8fafc 52%, #f8fafc 100%)',
                  }}
                  onClick={() => selectColor(color)}
                  aria-label={color || '跟随主题'}
                  title={color || '跟随主题'}
                />
              )
            })}
            <label className={`cd-color-dot cd-color-custom ${customBgColor ? 'is-on' : ''}`} title="自定义颜色">
              <input
                type="color"
                value={settings.background.color || '#1f3a5f'}
                onChange={(event) => selectColor(event.target.value)}
              />
            </label>
          </div>
        )}

        <div className="cd-row is-divided">
          <span className="cd-row-label">
            <Layers size={16} />
            蒙版
          </span>
          <div className="cd-mask-row">
            <Slider
              min={0}
              max={100}
              value={settings.mask}
              disabled={bgTab !== 'image'}
              tooltip={{ open: false }}
              onChange={(value) => patchConfig({ countdown: { mask: value } })}
            />
            <span className="cd-mask-value">{settings.mask} %</span>
          </div>
        </div>
      </section>

      <section className="cd-card">
        <div className="cd-row">
          <span className="cd-row-label">
            <Type size={16} />
            字体
          </span>
          <Select
            className="cd-pill-select cd-select-font"
            value={settings.font}
            onChange={(value) => patchConfig({ countdown: { font: value } })}
            options={FONT_OPTIONS.map((item) => ({ value: item.value, label: item.label }))}
            popupMatchSelectWidth={false}
            aria-label="字体"
          />
        </div>
        <div className="cd-row is-divided">
          <span className="cd-row-label">
            <Palette size={16} />
            字体颜色
          </span>
          <div className="cd-text-colors">
            {TEXT_COLORS.map((color) => {
              const active = settings.textColor === color
              return (
                <button
                  type="button"
                  key={color || 'default'}
                  className={`cd-color-dot ${active ? 'is-on' : ''} ${color ? '' : 'is-plain'}`}
                  style={{ background: color || '#ffffff' }}
                  onClick={() => patchConfig({ countdown: { textColor: color } })}
                  aria-label={color || '跟随主题'}
                  title={color || '跟随主题'}
                />
              )
            })}
            <label className={`cd-color-dot cd-color-custom ${customTextColor ? 'is-on' : ''}`} title="自定义字体颜色">
              <input
                type="color"
                value={settings.textColor || '#ffffff'}
                onChange={(event) => patchConfig({ countdown: { textColor: event.target.value } })}
              />
            </label>
          </div>
        </div>
      </section>
    </>
  )

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      title={null}
      closable={false}
      centered
      width={expanded ? 1180 : 1020}
      rootClassName={`cd-config-modal ${expanded ? 'is-expanded' : ''}`}
      styles={{ body: { padding: 0 } }}
    >
      <div className="cd-config">
        <div className="cd-config-preview">
          <div className="cd-preview-head">
            <span className="cd-preview-pill">
              {tab === 'basic' ? <Eye size={15} /> : <LayoutGrid size={15} />}
              {tab === 'basic' ? '组件预览' : '今日概览'}
            </span>
          </div>
          {tab === 'basic' ? (
            <BasicPreview now={now} model={model} settings={settings} />
          ) : (
            <LookPreview
              model={model}
              settings={settings}
              cardStyle={cardStyle}
              presetIndex={presetIndex}
              onCycle={cyclePreset}
              onPickPreset={selectPreset}
            />
          )}
        </div>

        <div className="cd-config-panel">
          <div className="cd-panel-head">
            <div className="cd-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'basic'}
                className={`cd-tab ${tab === 'basic' ? 'is-active' : ''}`}
                onClick={() => setTab('basic')}
              >
                <SlidersHorizontal size={15} />
                基础设置
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'look'}
                className={`cd-tab ${tab === 'look' ? 'is-active' : ''}`}
                onClick={() => setTab('look')}
              >
                <Paintbrush size={15} />
                外观
              </button>
            </div>
            <div className="cd-window-actions">
              <button
                type="button"
                className="cd-round-btn"
                onClick={() => setExpanded((value) => !value)}
                aria-label={expanded ? '还原' : '放大'}
                title={expanded ? '还原' : '放大'}
              >
                {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <button type="button" className="cd-round-btn" onClick={onClose} aria-label="关闭" title="关闭">
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="cd-panel-scroll">{tab === 'basic' ? basicPanel : lookPanel}</div>

          <div className="cd-panel-foot">
            <Button type="primary" block className="cd-done-btn" onClick={onClose}>
              完成
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
