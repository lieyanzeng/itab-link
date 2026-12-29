import { useEffect, useMemo, useState } from 'react'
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
import { holidayOf } from '../config/holidays'
import { WEEK_SHORT } from '../utils/format'
import '@/styles/DueDatePicker.css'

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
 * - 时间行可设置 HH:mm（antd TimePicker）；重复 / 到期提醒行按参考图作禁用占位；
 * - 底部「今天 / 明天 / 清除」快捷操作；深浅主题自动适配。
 *
 * 受控值：value 为 YYYY-MM-DD（空串表示未设置），time 为 HH:mm（可选）；
 * onChange 回传 { date, time }，清除时两者均为空串。
 */
export default function DueDatePicker({
  value = '',
  time = '',
  onChange,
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

  const open = openProp === undefined ? innerOpen : openProp
  const selectedDay = isValidDateKey(value) ? dayjs(value) : null
  const today = dayjs().startOf('day')
  const todayStr = today.format('YYYY-MM-DD')
  const hasValue = Boolean(selectedDay)

  const setOpen = (next) => {
    if (openProp === undefined) setInnerOpen(next)
    onOpenChange?.(next)
  }

  /** 打开时把面板定位到已选日期（未选则回到当月），关闭时收起时间编辑态 */
  useEffect(() => {
    if (!open) {
      setTimeEditing(false)
      return
    }
    setPanelDate(selectedDay ? selectedDay.startOf('day') : dayjs())
    // selectedDay 由 value 派生，只在弹层打开瞬间同步一次即可
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const shiftPanel = (unit, amount) => {
    setPanelDate((prev) => prev.add(amount, unit))
  }

  const handleOpenChange = (next) => {
    if (disabled) return
    setOpen(next)
    if (!next) setTimeEditing(false)
  }

  const handleSelect = (date) => {
    if (!date) return
    onChange?.({ date: date.format('YYYY-MM-DD'), time })
    setOpen(false)
    setTimeEditing(false)
  }

  const handleTimeChange = (date) => {
    console.log('[tdp] time change', date ? date.format('HH:mm') : null)
    const nextTime = date ? date.format('HH:mm') : ''
    // 只设置时间未选日期时，自动以今天作为到期日，避免出现“只有时间没有日期”
    onChange?.({ date: selectedDay ? value : todayStr, time: nextTime })
  }

  const quickPick = (offset) => {
    onChange?.({ date: today.add(offset, 'day').format('YYYY-MM-DD'), time })
    setOpen(false)
    setTimeEditing(false)
  }

  const handleClear = () => {
    onChange?.({ date: '', time: '' })
    setOpen(false)
    setTimeEditing(false)
  }

  const timeValue = useMemo(() => parseTime(time), [time])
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
                      console.log('[tdp] time openChange', next, document.activeElement?.className)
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
                    getPopupContainer={(trigger) => trigger.closest('.tdp-panel') || document.body}
                    classNames={{ popup: { root: 'tdp-time-popup' } }}
                    onChange={handleTimeChange}
                  />
                ) : (
                  <button type="button" className="tdp-link" title="设置时间" onClick={() => setTimeEditing(true)}>
                    <span className={time ? '' : 'is-empty'}>{time || '未设置'}</span>
                    <ChevronRight />
                  </button>
                )}
              </span>
            </div>
          )}

          {showRepeat && (
            <div className="tdp-row is-disabled" aria-disabled="true">
              <span className="tdp-row-label">
                <Repeat />
                <span>重复</span>
              </span>
              <span className="tdp-select">
                <span>不重复</span>
                <ChevronDown />
              </span>
            </div>
          )}

          {showReminder && (
            <div className="tdp-row is-disabled" aria-disabled="true">
              <span className="tdp-row-label">
                <Bell />
                <span>到期提醒</span>
              </span>
              <span className="tdp-reminder">
                <span>当天 09:00</span>
                <span className="tdp-switch" aria-hidden="true" />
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
