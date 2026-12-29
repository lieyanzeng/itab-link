import { useEffect, useMemo, useRef, useState } from 'react'
import { DatePicker, TimePicker } from 'antd'
import dayjs from 'dayjs'
import {
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Repeat,
} from 'lucide-react'
import { TODO_DEFAULT_REMINDER_TIME, TODO_REPEATS } from '../config/todos'
import { holidayOf } from '../config/holidays'
import { WEEK_SHORT } from '../utils/format'
import '@/styles/DueDatePicker.css'

/** 到期提醒默认值：关闭 + 当天 09:00 */
const DEFAULT_REMINDER = { enabled: false, time: TODO_DEFAULT_REMINDER_TIME }

/** YYYY-MM-DD 校验：非法值按未选择处理 */
function isValidDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && dayjs(value).isValid()
}

/** HH:mm → dayjs（TimePicker 受控值）；非法 / 空返回 null */
function parseTime(value) {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return null
  const [hour, minute] = value.split(':').map(Number)
  if (hour > 23 || minute > 59) return null
  return dayjs().hour(hour).minute(minute).second(0).millisecond(0)
}

/** 详情触发器里的完整日期文案：YYYY年M月D日 周X */
function formatDateText(value) {
  const date = dayjs(value)
  return date.isValid() ? `${date.format('YYYY年M月D日')} ${WEEK_SHORT[date.day()]}` : ''
}

/**
 * 公共到期日选择器：基于 antd DatePicker + TimePicker 封装。
 * - 触发器形态：variant="field" 表单输入框 / variant="icon" 仅日历图标按钮；
 * - 弹出面板：自定义年月标题与上一年 / 上一月 / 下一月 / 下一年、周一开头的日期网格、
 *   法定节假日「休」与调休「班」角标、今天 / 选中高亮；
 * - 时间行可设置 HH:mm（antd TimePicker）；重复行可选「不重复 / 每天 / 周一至周五 / 每周 / 每月 / 每年」；
 *   到期提醒行可开关并调整「当天 HH:mm」（antd TimePicker）；
 * - 底部「今天 / 明天 / 清除」快捷操作；深浅主题自动适配。
 *
 * 受控值：value 为 YYYY-MM-DD（空串表示未设置），time 为 HH:mm（可选）；
 * repeat 为重复方式 value，reminder 为 { enabled, time }；
 * onChange 回传 { date, time }，清除时两者均为空串并同步清空重复 / 关闭提醒。
 */
export default function DueDatePicker({
  value = '',
  time = '',
  onChange,
  repeat = 'none',
  onRepeatChange,
  reminder = DEFAULT_REMINDER,
  onReminderChange,
  open: openProp,
  onOpenChange,
  placeholder = '选择日期',
  disabled = false,
  variant = 'field',
  className = '',
  popupClassName = '',
  showTime = true,
  showRepeat = true,
  showReminder = true,
  todayLabel = '今天',
  tomorrowLabel = '明天',
  clearLabel = '清除',
}) {
  const [innerOpen, setInnerOpen] = useState(false)
  const [panelDate, setPanelDate] = useState(() => (isValidDateKey(value) ? dayjs(value) : dayjs()))
  const [timeEditing, setTimeEditing] = useState(false)
  const [reminderEditing, setReminderEditing] = useState(false)
  const [repeatOpen, setRepeatOpen] = useState(false)
  /** 记录最近一次按下是否发生在时间浮层内：时间 / 提醒浮层挂在 body 上，需避免被日期弹层误判为外部点击 */
  const pointerInTimeRef = useRef(false)

  const open = openProp === undefined ? innerOpen : openProp
  const selectedDay = isValidDateKey(value) ? dayjs(value) : null
  const today = dayjs().startOf('day')
  const todayStr = today.format('YYYY-MM-DD')
  const hasValue = Boolean(selectedDay)
  const repeatValue = TODO_REPEATS.some((item) => item.value === repeat) ? repeat : 'none'
  const repeatText = TODO_REPEATS.find((item) => item.value === repeatValue)?.label || '不重复'
  const reminderTime = parseTime(reminder?.time) ? reminder.time : TODO_DEFAULT_REMINDER_TIME
  const reminderEnabled = Boolean(reminder?.enabled)

  const resetPopups = () => {
    setTimeEditing(false)
    setReminderEditing(false)
    setRepeatOpen(false)
  }

  const setOpen = (next) => {
    if (openProp === undefined) setInnerOpen(next)
    onOpenChange?.(next)
  }

  /** 打开时把面板定位到已选日期（未选则回到当月），关闭时收起所有浮层 */
  useEffect(() => {
    if (!open) {
      setTimeEditing(false)
      setReminderEditing(false)
      setRepeatOpen(false)
      return
    }
    setPanelDate(selectedDay ? selectedDay.startOf('day') : dayjs())
    // selectedDay 由 value 派生，只在弹层打开瞬间同步一次即可
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    const handlePointerDown = (event) => {
      const target = event.target
      pointerInTimeRef.current = target instanceof Element && Boolean(target.closest('.tdp-time-popup'))
    }
    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => document.removeEventListener('pointerdown', handlePointerDown, true)
  }, [])

  /** 点击重复下拉以外的区域时收起菜单 */
  useEffect(() => {
    if (!repeatOpen) return undefined
    const handlePointerDown = (event) => {
      const target = event.target
      if (target instanceof Element && target.closest('.tdp-repeat')) return
      setRepeatOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => document.removeEventListener('pointerdown', handlePointerDown, true)
  }, [repeatOpen])

  const shiftPanel = (unit, amount) => {
    setPanelDate((prev) => prev.add(amount, unit))
  }

  const handleOpenChange = (next) => {
    if (disabled) return
    // 点击时间 / 提醒浮层（挂在 body）时保持日期弹层开启；浮层自身负责选择与关闭
    if (!next && (timeEditing || reminderEditing) && pointerInTimeRef.current) return
    setOpen(next)
    if (!next) resetPopups()
  }

  const handleSelect = (date) => {
    if (!date) return
    onChange?.({ date: date.format('YYYY-MM-DD'), time })
    setOpen(false)
    resetPopups()
  }

  const handleTimeChange = (date) => {
    const nextTime = date ? date.format('HH:mm') : ''
    // 只设置时间未选日期时，自动以今天作为到期日，避免出现“只有时间没有日期”
    onChange?.({ date: selectedDay ? value : todayStr, time: nextTime })
  }

  const quickPick = (offset) => {
    onChange?.({ date: today.add(offset, 'day').format('YYYY-MM-DD'), time })
    setOpen(false)
    resetPopups()
  }

  const handleClear = () => {
    onChange?.({ date: '', time: '' })
    // 日期被清除后，重复与到期提醒失去依附，同步复位
    if (repeatValue !== 'none') onRepeatChange?.('none')
    if (reminderEnabled) onReminderChange?.({ enabled: false, time: reminderTime })
    setOpen(false)
    resetPopups()
  }

  /** 选择重复方式：未选日期时自动把到期日设为今天，保证重复规则有起点 */
  const handleRepeatChange = (next) => {
    setRepeatOpen(false)
    onRepeatChange?.(next)
    if (next !== 'none' && !selectedDay) {
      onChange?.({ date: todayStr, time })
    }
  }

  /** 到期提醒开关：开启但未选日期时自动以今天作为到期日 */
  const handleReminderToggle = () => {
    const next = { enabled: !reminderEnabled, time: reminderTime }
    onReminderChange?.(next)
    if (next.enabled && !selectedDay) {
      onChange?.({ date: todayStr, time })
    }
  }

  const handleReminderTimeChange = (date) => {
    console.log('[tdp] remind change', date ? date.format('HH:mm') : null, 'enabled=', reminderEnabled)
    onReminderChange?.({
      enabled: reminderEnabled,
      time: date ? date.format('HH:mm') : reminderTime,
    })
  }

  const timeValue = useMemo(() => parseTime(time), [time])
  const reminderTimeValue = useMemo(() => parseTime(reminderTime), [reminderTime])
  const displayText = hasValue
    ? `${formatDateText(value)}${time ? ` ${time}` : ''}`
    : ''

  /** 日期单元格：替换 antd 默认数字，补充法定节假日「休」/ 调休「班」角标 */
  const renderCell = (current, info) => {
    if (info.type !== 'date') return info.originNode
    const state = holidayOf(current.toDate())
    const badge = state.isRest ? '休' : state.isWork ? '班' : ''
    return (
      <span className={`tdp-cell${badge ? ' has-badge' : ''}`}>
        {badge && <i className={`tdp-badge${state.isRest ? ' is-rest' : ' is-work'}`}>{badge}</i>}
        <span className="tdp-day">{current.date()}</span>
      </span>
    )
  }

  /** 自定义弹出面板：头部 + antd 日期网格 + 时间 / 重复 / 提醒 + 快捷底部 */
  const renderPanel = (originPanel) => (
    <div className="tdp-panel">
      <div className="tdp-head">
        <div className="tdp-nav-group">
          <button
            type="button"
            className="tdp-nav"
            title="上一年"
            aria-label="上一年"
            onClick={() => shiftPanel('year', -1)}
          >
            <ChevronsLeft />
          </button>
          <button
            type="button"
            className="tdp-nav"
            title="上一月"
            aria-label="上一月"
            onClick={() => shiftPanel('month', -1)}
          >
            <ChevronLeft />
          </button>
        </div>
        <div className="tdp-title" aria-live="polite">
          {panelDate.format('YYYY 年 M 月')}
        </div>
        <div className="tdp-nav-group">
          <button
            type="button"
            className="tdp-nav"
            title="下一月"
            aria-label="下一月"
            onClick={() => shiftPanel('month', 1)}
          >
            <ChevronRight />
          </button>
          <button
            type="button"
            className="tdp-nav"
            title="下一年"
            aria-label="下一年"
            onClick={() => shiftPanel('year', 1)}
          >
            <ChevronsRight />
          </button>
        </div>
      </div>

      <div className="tdp-cal">{originPanel}</div>

      {(showTime || showRepeat || showReminder) && (
        <div className="tdp-extra">
          {showTime && (
            <div className={`tdp-row tdp-time-row${timeEditing ? ' is-editing' : ''}`}>
              <span className="tdp-row-label">
                <Clock />
                <span>时间</span>
              </span>
              <span className="tdp-row-value">
                {timeEditing ? (
                  <TimePicker
                    open={timeEditing}
                    onOpenChange={(next) => {
                      if (!next) setTimeEditing(false)
                    }}
                    value={timeValue}
                    format="HH:mm"
                    minuteStep={5}
                    allowClear
                    showNow={false}
                    size="small"
                    placeholder="选择时间"
                    placement="topRight"
                    classNames={{ popup: { root: 'tdp-time-popup' } }}
                    onChange={handleTimeChange}
                  />
                ) : (
                  <button
                    type="button"
                    className="tdp-link"
                    title="设置时间"
                    onClick={() => {
                      setTimeEditing(true)
                      setReminderEditing(false)
                      setRepeatOpen(false)
                    }}
                  >
                    <span className={time ? '' : 'is-empty'}>{time || '未设置'}</span>
                    <ChevronRight />
                  </button>
                )}
              </span>
            </div>
          )}

          {showRepeat && (
            <div className="tdp-row tdp-repeat-row">
              <span className="tdp-row-label">
                <Repeat />
                <span>重复</span>
              </span>
              <span className="tdp-repeat">
                <button
                  type="button"
                  className={`tdp-select${repeatOpen ? ' is-open' : ''}${repeatValue !== 'none' ? ' has-value' : ''}`}
                  title="选择重复方式"
                  aria-haspopup="listbox"
                  aria-expanded={repeatOpen}
                  onClick={() => {
                    setRepeatOpen((value) => !value)
                    setTimeEditing(false)
                    setReminderEditing(false)
                  }}
                >
                  <span>{repeatText}</span>
                  <ChevronDown />
                </button>
                {repeatOpen && (
                  <div className="tdp-repeat-menu" role="listbox" aria-label="重复方式">
                    {TODO_REPEATS.map((item) => (
                      <button
                        type="button"
                        key={item.value}
                        role="option"
                        aria-selected={repeatValue === item.value}
                        className={`tdp-repeat-option${repeatValue === item.value ? ' is-active' : ''}`}
                        onClick={() => handleRepeatChange(item.value)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </span>
            </div>
          )}

          {showReminder && (
            <div className={`tdp-row tdp-remind-row${reminderEnabled ? ' is-on' : ' is-off'}`}>
              <span className="tdp-row-label">
                <Bell />
                <span>到期提醒</span>
              </span>
              <span className="tdp-reminder">
                {reminderEditing ? (
                  <TimePicker
                    open={reminderEditing}
                    onOpenChange={(next) => {
                      if (!next) setReminderEditing(false)
                    }}
                    value={reminderTimeValue}
                    format="HH:mm"
                    minuteStep={5}
                    allowClear={false}
                    showNow={false}
                    size="small"
                    placeholder="提醒时间"
                    placement="topRight"
                    classNames={{ popup: { root: 'tdp-time-popup tdp-remind-popup' } }}
                    onChange={handleReminderTimeChange}
                  />
                ) : (
                  <button
                    type="button"
                    className="tdp-reminder-time"
                    title={reminderEnabled ? '修改提醒时间' : '开启提醒后可修改时间'}
                    disabled={!reminderEnabled}
                    onClick={() => {
                      setReminderEditing(true)
                      setTimeEditing(false)
                      setRepeatOpen(false)
                    }}
                  >
                    当天 {reminderTime}
                  </button>
                )}
                <button
                  type="button"
                  role="switch"
                  aria-checked={reminderEnabled}
                  aria-label={reminderEnabled ? '关闭到期提醒' : '开启到期提醒'}
                  className={`tdp-switch${reminderEnabled ? ' is-on' : ''}`}
                  onClick={handleReminderToggle}
                />
              </span>
            </div>
          )}
        </div>
      )}

      <div className="tdp-foot">
        <button type="button" onClick={() => quickPick(0)}>{todayLabel}</button>
        <button type="button" onClick={() => quickPick(1)}>{tomorrowLabel}</button>
        <button type="button" className="is-clear" onClick={handleClear}>{clearLabel}</button>
      </div>
    </div>
  )

  const triggerClass = [
    'tdp-trigger',
    `is-${variant}`,
    hasValue ? 'has-value' : '',
    disabled ? 'is-disabled' : '',
    className,
  ].filter(Boolean).join(' ')

  return (
    <div className={triggerClass}>
      <DatePicker
        open={disabled ? false : open}
        onOpenChange={handleOpenChange}
        value={selectedDay}
        onChange={handleSelect}
        picker="date"
        pickerValue={panelDate}
        onPickerValueChange={(date) => {
          if (date && date.isValid()) setPanelDate(date)
        }}
        allowClear={false}
        showToday={false}
        inputReadOnly
        disabled={disabled}
        placeholder={placeholder}
        format={() => displayText || placeholder}
        suffixIcon={<CalendarDays />}
        placement="bottomRight"
        cellRender={renderCell}
        panelRender={renderPanel}
        classNames={{ popup: { root: `tdp-popup${popupClassName ? ` ${popupClassName}` : ''}` } }}
      />
    </div>
  )
}
