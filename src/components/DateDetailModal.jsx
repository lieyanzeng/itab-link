import { useEffect, useMemo, useRef, useState } from 'react'
import { Modal, Switch } from 'antd'
import {
  Calendar,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  X,
} from 'lucide-react'
import dayjs from 'dayjs'
import ThemeSwitch from './ThemeSwitch'
import { readTodoState } from './widgets/todoShared'
import { useConfig } from '../store/ConfigContext'
import { dayAlmanac, dayLabel, festivalsInYear } from '../services/almanac'
import { addWorkdays, countWorkdays, holidayOf, nextHoliday } from '../config/holidays'
import { TODO_DEFAULT_LIST_ID } from '../config/todos'
import { WEEK_SHORT } from '../utils/format'
import '@/styles/DateDetailModal.css'

/** 月历表头（周一为一周起点） */
const MONTH_WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

/** 工具页左侧菜单 */
const TOOL_TABS = [
  { key: 'diff', label: '日期差计算' },
  { key: 'workday', label: '工作日计算' },
  { key: 'festival', label: '节日大全' },
]

/** 节假日下拉选项 */
const HOLIDAY_MODES = [
  { value: 'show', label: '显示节假日' },
  { value: 'hide', label: '不显示节假日' },
]

/** 节日大全类型筛选 */
const FESTIVAL_KINDS = [
  { value: 'all', label: '全部' },
  { value: 'solar', label: '公历' },
  { value: 'lunar', label: '农历' },
  { value: 'term', label: '节气' },
]

const FESTIVAL_KIND_LABEL = { solar: '公历', lunar: '农历', term: '节气', solarterm: '节气' }

const pad2 = (value) => String(value).padStart(2, '0')

/** 日期输入：透明原生 date 控件叠在自定义显示层上，保证 YYYY-MM-DD 的统一文案与点击选日 */
function DateField({ value, onChange }) {
  const valid = Boolean(value) && dayjs(value).isValid()
  return (
    <label className="dp-date">
      <Calendar />
      <span className={`dp-date-text${valid ? '' : ' is-empty'}`}>
        {valid ? dayjs(value).format('YYYY-MM-DD') : '选择日期'}
      </span>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker?.()
          } catch (error) {
            // 部分浏览器不支持或未授权时忽略，仍可聚焦后手动输入
          }
        }}
      />
    </label>
  )
}

/** 数字步进器：减 / 值 / 加 */
function DayStepper({ value, min = 0, max = 9999, onChange }) {
  return (
    <div className="dp-stepper">
      <button
        type="button"
        aria-label="减少"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus />
      </button>
      <span>{value}</span>
      <button
        type="button"
        aria-label="增加"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus />
      </button>
    </div>
  )
}

/**
 * 日历弹窗：日历视图（月历 + 当日详情 / 黄历）与工具视图（日期差 / 工作日 / 节日大全）。
 * 跟随全局主题（浅色为参考图的白卡浅灰底，深色由 body[data-theme='dark'] 变量适配），
 * 「显示待办 / 节假日 / 农历」偏好写回 config.calendar 持久化。
 */
export default function DateDetailModal({ open, value, onClose }) {
  const { config, patchConfig } = useConfig()
  const showTodo = Boolean(config.calendar?.showTodo)
  const showHoliday = config.calendar?.showHoliday !== false
  const showLunar = config.calendar?.showLunar !== false

  const [mode, setMode] = useState('calendar')
  const [tool, setTool] = useState('diff')
  const [active, setActive] = useState(() => dayjs().startOf('day'))
  const [viewMonth, setViewMonth] = useState(() => dayjs().startOf('month'))
  /** 翻月方向：is-next / is-prev，驱动月历网格滑入动画；手动选年月时为空不播动画 */
  const [monthDir, setMonthDir] = useState('')
  /** 工具条弹出面板：'' | 'year' | 'month' | 'holiday' */
  const [picker, setPicker] = useState('')
  const [detailOpen, setDetailOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(true)
  const [wide, setWide] = useState(false)
  /** 当天待办区块：展开状态与输入框内容 */
  const [todoOpen, setTodoOpen] = useState(true)
  const [todoInput, setTodoInput] = useState('')

  /** 日期差 / 日期加减 */
  const [diffStart, setDiffStart] = useState(() => dayjs().format('YYYY-MM-DD'))
  const [diffEnd, setDiffEnd] = useState(() => dayjs().format('YYYY-MM-DD'))
  const [addStart, setAddStart] = useState(() => dayjs().format('YYYY-MM-DD'))
  const [addDays, setAddDays] = useState(1)
  /** 工作日计算 */
  const [workStart, setWorkStart] = useState(() => dayjs().format('YYYY-MM-DD'))
  const [workEnd, setWorkEnd] = useState(() => dayjs().format('YYYY-MM-DD'))
  const [workAddStart, setWorkAddStart] = useState(() => dayjs().format('YYYY-MM-DD'))
  const [workAddCount, setWorkAddCount] = useState(1)
  /** 节日大全 */
  const [festYear, setFestYear] = useState(() => dayjs().year())
  const [festKind, setFestKind] = useState('all')

  const pickerRef = useRef(null)
  const todoInputRef = useRef(null)

  const today = useMemo(() => dayjs().startOf('day'), [open])

  useEffect(() => {
    if (!open) return
    const initial = dayjs(value).startOf('day')
    const todayStr = dayjs().format('YYYY-MM-DD')
    setActive(initial)
    setViewMonth(initial.startOf('month'))
    setMonthDir('')
    setMode('calendar')
    setTool('diff')
    setPicker('')
    setDetailOpen(false)
    setMoreOpen(true)
    setWide(false)
    setTodoOpen(true)
    setTodoInput('')
    setDiffStart(todayStr)
    setDiffEnd(todayStr)
    setAddStart(todayStr)
    setAddDays(1)
    setWorkStart(todayStr)
    setWorkEnd(todayStr)
    setWorkAddStart(todayStr)
    setWorkAddCount(1)
    setFestYear(initial.year())
    setFestKind('all')
  }, [open, value])

  useEffect(() => {
    if (!picker) return undefined
    const handleDown = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) setPicker('')
    }
    document.addEventListener('mousedown', handleDown)
    return () => document.removeEventListener('mousedown', handleDown)
  }, [picker])

  const stamp = active.valueOf()
  const detail = useMemo(() => dayAlmanac(active.toDate()), [stamp])
  const isToday = stamp === today.valueOf()
  const upcoming = useMemo(() => nextHoliday(active.toDate()), [stamp])

  /** 月历 6 行 × 7 列，从当月 1 号所在周的周一开始 */
  const monthDays = useMemo(() => {
    const first = viewMonth.startOf('month')
    const start = first.subtract((first.day() + 6) % 7, 'day')
    return Array.from({ length: 42 }, (_, index) => start.add(index, 'day'))
  }, [viewMonth])

  /** 待办数据：读取规整后的待办条目（与待办小组件共用 config.todos） */
  const todoState = useMemo(() => readTodoState(config), [config])
  const activeKey = active.format('YYYY-MM-DD')

  /** 日历格蓝点索引：开启「显示待办」时标记有未完成待办的日期 */
  const pendingTodoDays = useMemo(() => {
    if (!showTodo) return null
    const days = new Set()
    todoState.items.forEach((item) => {
      if (item.deletedAt || item.completed || !item.dueDate) return
      days.add(item.dueDate)
    })
    return days
  }, [todoState.items, showTodo])

  const hasTodo = (day) => Boolean(pendingTodoDays && pendingTodoDays.has(day.format('YYYY-MM-DD')))

  /** 当天待办：到期日为选中日期，未完成在前、已完成在后 */
  const dayTodos = useMemo(() => {
    if (!showTodo) return []
    return todoState.items
      .filter((item) => !item.deletedAt && item.dueDate === activeKey)
      .sort((a, b) => Number(a.completed) - Number(b.completed) || (a.createdAt || '').localeCompare(b.createdAt || ''))
  }, [todoState.items, showTodo, activeKey])

  const doneTodoCount = dayTodos.filter((item) => item.completed).length

  /** 写回待办条目：保留 todos 其他字段，仅替换 items 数组（深合并时数组整体覆盖） */
  const saveTodos = (updater) => {
    patchConfig({ todos: { items: updater(todoState.items) } })
  }

  const addTodo = () => {
    const title = todoInput.trim()
    if (!title) return
    const stamp = new Date().toISOString()
    const todo = {
      id: `todo-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      title: title.slice(0, 200),
      note: '',
      completed: false,
      completedAt: '',
      important: false,
      dueDate: activeKey,
      listId: todoState.lists[0]?.id || TODO_DEFAULT_LIST_ID,
      createdAt: stamp,
      updatedAt: stamp,
      deletedAt: '',
    }
    saveTodos((items) => [...items, todo])
    setTodoInput('')
  }

  const toggleTodo = (id) => {
    const stamp = new Date().toISOString()
    saveTodos((items) =>
      items.map((item) =>
        item.id === id
          ? { ...item, completed: !item.completed, completedAt: !item.completed ? stamp : '', updatedAt: stamp }
          : item,
      ),
    )
  }

  /** 删除待办：标记 deletedAt 进入回收站（与待办弹窗同一套回收站数据） */
  const removeTodo = (id) => {
    const stamp = new Date().toISOString()
    saveTodos((items) => items.map((item) => (item.id === id ? { ...item, deletedAt: stamp, updatedAt: stamp } : item)))
  }

  const focusTodoInput = () => {
    setTodoOpen(true)
    requestAnimationFrame(() => todoInputRef.current?.focus())
  }

  const shiftMonth = (delta) => {
    setMonthDir(delta > 0 ? 'is-next' : 'is-prev')
    setViewMonth((current) => current.add(delta, 'month'))
  }

  const selectDay = (day) => {
    const next = day.startOf('day')
    setActive(next)
    if (next.year() !== viewMonth.year() || next.month() !== viewMonth.month()) {
      setMonthDir(next.isAfter(viewMonth, 'month') ? 'is-next' : 'is-prev')
      setViewMonth(next.startOf('month'))
    }
  }

  const pickYear = (year) => {
    setViewMonth(viewMonth.year(year))
    setMonthDir('')
    setPicker('')
  }

  const pickMonth = (month) => {
    setViewMonth(viewMonth.month(month))
    setMonthDir('')
    setPicker('')
  }

  /** 年份面板：当前显示年份前 5 年至后 6 年，共 12 年 */
  const yearOptions = useMemo(() => {
    const base = viewMonth.year() - 5
    return Array.from({ length: 12 }, (_, index) => base + index)
  }, [viewMonth])

  /** 自然日间隔（绝对值） */
  const diffDays = useMemo(() => {
    const from = dayjs(diffStart)
    const to = dayjs(diffEnd)
    if (!from.isValid() || !to.isValid()) return 0
    return Math.abs(to.startOf('day').diff(from.startOf('day'), 'day'))
  }, [diffStart, diffEnd])

  /** 日期加减结果 */
  const addResult = useMemo(() => {
    const from = dayjs(addStart)
    if (!from.isValid()) return null
    return from.startOf('day').add(addDays, 'day')
  }, [addStart, addDays])

  /** 工作日间隔（含首尾） */
  const workDays = useMemo(() => {
    const from = dayjs(workStart)
    const to = dayjs(workEnd)
    if (!from.isValid() || !to.isValid()) return 0
    return countWorkdays(from.toDate(), to.toDate())
  }, [workStart, workEnd])

  /** 工作日推算结果（不含起始日当天） */
  const workAddResult = useMemo(() => {
    const from = dayjs(workAddStart)
    if (!from.isValid()) return null
    return addWorkdays(from.toDate(), workAddCount)
  }, [workAddStart, workAddCount])

  /** 节日大全：按年份与类型筛选 */
  const festivalItems = useMemo(() => {
    const list = festivalsInYear(festYear)
    if (festKind === 'all') return list
    if (festKind === 'term') return list.filter((item) => item.kind === 'term' || item.kind === 'solarterm')
    return list.filter((item) => item.kind === festKind)
  }, [festYear, festKind])

  const resetDiff = () => {
    const todayStr = dayjs().format('YYYY-MM-DD')
    setDiffStart(todayStr)
    setDiffEnd(todayStr)
  }

  const resetAdd = () => {
    setAddStart(dayjs().format('YYYY-MM-DD'))
    setAddDays(1)
  }

  const resetWork = () => {
    const todayStr = dayjs().format('YYYY-MM-DD')
    setWorkStart(todayStr)
    setWorkEnd(todayStr)
  }

  const resetWorkAdd = () => {
    setWorkAddStart(dayjs().format('YYYY-MM-DD'))
    setWorkAddCount(1)
  }

  const renderCalendarView = () => (
    <div className="dp-body">
      <section className="dp-card dp-cal">
        <div className="dp-toolbar" ref={pickerRef}>
          <div className="dp-pop-anchor">
            <button
              type="button"
              className={`dp-pill${picker === 'year' ? ' is-open' : ''}`}
              aria-label="选择年份"
              onClick={() => setPicker((current) => (current === 'year' ? '' : 'year'))}
            >
              <Calendar />
              <span>{viewMonth.format('YYYY')}</span>
            </button>
            {picker === 'year' && (
              <div className="dp-pop is-year">
                <div className="dp-pop-grid">
                  {yearOptions.map((year) => (
                    <button
                      key={year}
                      type="button"
                      className={year === viewMonth.year() ? 'is-active' : ''}
                      onClick={() => pickYear(year)}
                    >
                      {year}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button type="button" className="dp-nav" aria-label="上个月" onClick={() => shiftMonth(-1)}>
            <ChevronLeft />
          </button>

          <div className="dp-pop-anchor">
            <button
              type="button"
              className={`dp-pill${picker === 'month' ? ' is-open' : ''}`}
              aria-label="选择月份"
              onClick={() => setPicker((current) => (current === 'month' ? '' : 'month'))}
            >
              <Calendar />
              <span>{viewMonth.format('M')}</span>
            </button>
            {picker === 'month' && (
              <div className="dp-pop is-month">
                <div className="dp-pop-grid">
                  {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                    <button
                      key={month}
                      type="button"
                      className={month === viewMonth.month() + 1 ? 'is-active' : ''}
                      onClick={() => pickMonth(month - 1)}
                    >
                      {month} 月
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button type="button" className="dp-nav" aria-label="下个月" onClick={() => shiftMonth(1)}>
            <ChevronRight />
          </button>

          <div className="dp-pop-anchor">
            <button
              type="button"
              className={`dp-pill dp-select${picker === 'holiday' ? ' is-open' : ''}`}
              aria-label="节假日显示"
              onClick={() => setPicker((current) => (current === 'holiday' ? '' : 'holiday'))}
            >
              <span>{showHoliday ? '节假日' : '不显示'}</span>
              <ChevronDown />
            </button>
            {picker === 'holiday' && (
              <div className="dp-pop is-menu">
                {HOLIDAY_MODES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`dp-pop-item${(item.value === 'show') === showHoliday ? ' is-active' : ''}`}
                    onClick={() => {
                      patchConfig({ calendar: { showHoliday: item.value === 'show' } })
                      setPicker('')
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="dp-lunar-switch" title="显示农历与节气">
            <Switch
              size="small"
              checked={showLunar}
              onChange={(checked) => patchConfig({ calendar: { showLunar: checked } })}
            />
          </label>
        </div>

        <div className="dp-weekdays">
          {MONTH_WEEKDAYS.map((name, index) => (
            <span key={name} className={index >= 5 ? 'is-weekend' : ''}>
              {name}
            </span>
          ))}
        </div>

        {/* 以月份为 key 重挂载网格：翻月按方向重播滑入淡入动画 */}
        <div className={`dp-grid${monthDir ? ` ${monthDir}` : ''}`} key={viewMonth.format('YYYY-MM')}>
          {monthDays.map((day) => {
            const label = showLunar ? dayLabel(day.toDate()) : null
            const holidayState = showHoliday ? holidayOf(day.toDate()) : { isRest: false, isWork: false }
            const classes = ['dp-cell']
            if (day.month() !== viewMonth.month()) classes.push('is-outside')
            if (day.day() === 0 || day.day() === 6) classes.push('is-weekend')
            if (day.isSame(today, 'day')) classes.push('is-today')
            if (day.isSame(active, 'day')) classes.push('is-selected')
            if (holidayState.isRest) classes.push('is-rest')
            if (holidayState.isWork) classes.push('is-work')
            return (
              <button
                type="button"
                key={day.format('YYYY-MM-DD')}
                className={classes.join(' ')}
                onClick={() => selectDay(day)}
              >
                <span className="dp-cell-flags">
                  {day.isSame(today, 'day') && (
                    <span className="dp-flag is-today" title="今天">
                      <CalendarCheck />
                    </span>
                  )}
                  {holidayState.isRest && <span className="dp-flag is-rest">休</span>}
                  {holidayState.isWork && <span className="dp-flag is-work">班</span>}
                </span>
                <span className="dp-cell-num">{pad2(day.date())}</span>
                {label && <span className={`dp-cell-sub is-${label.kind}`}>{label.text}</span>}
                {hasTodo(day) && <span className="dp-cell-todo" title="有未完成待办" />}
              </button>
            )
          })}
        </div>
      </section>

      <aside className="dp-card dp-detail">
        <div className="dp-detail-top">
          <span className="dp-detail-day">{active.format('DD')}</span>
          <div className="dp-detail-info">
            <strong>
              {active.format('YYYY年M月')} · {WEEK_SHORT[active.day()]}
            </strong>
            <span>
              {detail.lunarText ? `农历${detail.lunarText}` : '农历不可用'}
              {isToday ? ' · 今天' : ''}
            </span>
          </div>
        </div>

        <div className="dp-detail-ganzhi">
          {detail.yearName}({detail.zodiac})年 {detail.monthName}月 {detail.dayName}日
        </div>
        <div className="dp-detail-meta">
          <span>第 {detail.weekOfYear} 周</span>
          <span>全年第 {detail.dayOfYear} 天</span>
        </div>

        {upcoming && (
          <div className="dp-holiday-row">
            <span>
              {upcoming.name}假期 · {upcoming.start.getMonth() + 1}月{upcoming.start.getDate()}日
            </span>
            <em>{upcoming.inRange ? `假期第 ${upcoming.dayIndex} 天` : `还有 ${upcoming.days} 天`}</em>
          </div>
        )}

        {showTodo && (
          <>
            <div className="dp-divider" />
            <section className="dp-section dp-todo-section">
              <div className="dp-todo-head">
                <h4>当天待办</h4>
                <span className="dp-todo-count">
                  已完成 {doneTodoCount}/{dayTodos.length}
                </span>
                <span className="dp-todo-head-actions">
                  <button
                    type="button"
                    className="dp-icon-btn"
                    aria-label={todoOpen ? '收起待办' : '展开待办'}
                    title={todoOpen ? '收起' : '展开'}
                    onClick={() => setTodoOpen((current) => !current)}
                  >
                    {todoOpen ? <ChevronUp /> : <ChevronDown />}
                  </button>
                  <button
                    type="button"
                    className="dp-icon-btn"
                    aria-label="添加待办"
                    title="添加待办"
                    onClick={focusTodoInput}
                  >
                    <Plus />
                  </button>
                </span>
              </div>
              {todoOpen && (
                <div className="dp-todo-body">
                  <input
                    ref={todoInputRef}
                    className="dp-todo-input"
                    value={todoInput}
                    maxLength={200}
                    placeholder="添加待办，按回车保存"
                    onChange={(event) => setTodoInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        addTodo()
                      } else if (event.key === 'Escape') {
                        event.stopPropagation()
                        setTodoInput('')
                        event.currentTarget.blur()
                      }
                    }}
                  />
                  {dayTodos.length > 0 && (
                    <ul className="dp-todo-list">
                      {dayTodos.map((todo) => (
                        <li key={todo.id} className={`dp-todo-item${todo.completed ? ' is-done' : ''}`}>
                          <button
                            type="button"
                            className="dp-todo-check"
                            aria-label={todo.completed ? `标记「${todo.title}」未完成` : `完成「${todo.title}」`}
                            onClick={() => toggleTodo(todo.id)}
                          >
                            <Check />
                          </button>
                          <span className="dp-todo-title" title={todo.title}>
                            {todo.title}
                          </span>
                          <button
                            type="button"
                            className="dp-todo-del"
                            aria-label={`删除「${todo.title}」`}
                            title="删除"
                            onClick={() => removeTodo(todo.id)}
                          >
                            <X />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          </>
        )}

        <div className="dp-divider" />

        <section className="dp-section">
          <h4>黄历</h4>
          <div className="dp-advice">
            <span className="dp-advice-tag is-yi">宜</span>
            <p className={detailOpen ? '' : 'is-clamp'}>{detail.duty.yi.join('、')}</p>
          </div>
          <div className="dp-advice">
            <span className="dp-advice-tag is-ji">忌</span>
            <p className={detailOpen ? '' : 'is-clamp'}>{detail.duty.ji.join('、')}</p>
          </div>
          <button type="button" className="dp-link" onClick={() => setDetailOpen((current) => !current)}>
            {detailOpen ? '收起' : '查看全部'}
          </button>
          {detailOpen && (
            <div className="dp-extra">
              <dl className="dp-dirs">
                <div>
                  <dt>喜神方位</dt>
                  <dd>{detail.directions.joy}</dd>
                </div>
                <div>
                  <dt>阳贵神方位</dt>
                  <dd>{detail.directions.nobleYang}</dd>
                </div>
                <div>
                  <dt>阴贵神方位</dt>
                  <dd>{detail.directions.nobleYin}</dd>
                </div>
                <div>
                  <dt>福神方位</dt>
                  <dd>{detail.directions.fortune}</dd>
                </div>
                <div>
                  <dt>财神方位</dt>
                  <dd>{detail.directions.wealth}</dd>
                </div>
              </dl>
              <p className="dp-note">黄历为本地算法推算，宜忌取建除十二值神的通用条目。</p>
            </div>
          )}
        </section>

        <div className="dp-divider" />

        <section className="dp-section">
          <button
            type="button"
            className="dp-more-head"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((current) => !current)}
          >
            <h4>更多历法信息</h4>
            {moreOpen ? <ChevronUp /> : <ChevronDown />}
          </button>
          {moreOpen && (
            <dl className="dp-facts">
              <div>
                <dt>星座</dt>
                <dd>{detail.constellation}</dd>
              </div>
              <div>
                <dt>月相</dt>
                <dd>{detail.moonPhase || '—'}</dd>
              </div>
              <div>
                <dt>物候</dt>
                <dd>{detail.pentad.name}</dd>
              </div>
              <div>
                <dt>生肖</dt>
                <dd>{detail.zodiac}</dd>
              </div>
              <div>
                <dt>值神</dt>
                <dd>{detail.duty.name}</dd>
              </div>
              {detail.solarTerm && (
                <div>
                  <dt>节气</dt>
                  <dd>{detail.solarTerm}</dd>
                </div>
              )}
              {detail.festivals.length > 0 && (
                <div>
                  <dt>节日</dt>
                  <dd>{detail.festivals.join('、')}</dd>
                </div>
              )}
            </dl>
          )}
        </section>
      </aside>
    </div>
  )

  const renderDiffTool = () => (
    <div className="dp-tool-cols">
      <div className="dp-tool-col">
        <h4 className="dp-tool-title">自然日间隔计算：</h4>
        <div className="dp-field">
          <span className="dp-field-label">开始时间</span>
          <DateField value={diffStart} onChange={setDiffStart} />
        </div>
        <div className="dp-field">
          <span className="dp-field-label">结束时间</span>
          <DateField value={diffEnd} onChange={setDiffEnd} />
        </div>
        <div className="dp-result">
          <span className="dp-result-label">相差天数</span>
          <strong>{diffDays}</strong>
          <span className="dp-result-unit">天</span>
        </div>
        <button type="button" className="dp-reset" onClick={resetDiff}>
          重置
        </button>
      </div>

      <div className="dp-tool-col">
        <h4 className="dp-tool-title">日期加减计算：</h4>
        <div className="dp-field">
          <span className="dp-field-label">开始时间</span>
          <DateField value={addStart} onChange={setAddStart} />
        </div>
        <div className="dp-field">
          <span className="dp-field-label">间隔天数</span>
          <DayStepper value={addDays} min={0} max={9999} onChange={setAddDays} />
        </div>
        <div className="dp-result">
          <span className="dp-result-label">结果</span>
          <strong className="is-date">
            {addResult ? `${addResult.format('YYYY年M月D日')} ${WEEK_SHORT[addResult.day()]}` : '—'}
          </strong>
        </div>
        <button type="button" className="dp-reset" onClick={resetAdd}>
          重置
        </button>
      </div>
    </div>
  )

  const renderWorkdayTool = () => (
    <div className="dp-tool-cols">
      <div className="dp-tool-col">
        <h4 className="dp-tool-title">工作日间隔计算：</h4>
        <div className="dp-field">
          <span className="dp-field-label">开始时间</span>
          <DateField value={workStart} onChange={setWorkStart} />
        </div>
        <div className="dp-field">
          <span className="dp-field-label">结束时间</span>
          <DateField value={workEnd} onChange={setWorkEnd} />
        </div>
        <div className="dp-result">
          <span className="dp-result-label">工作日</span>
          <strong>{workDays}</strong>
          <span className="dp-result-unit">天</span>
        </div>
        <p className="dp-tool-tip">含首尾两天，已排除周末与法定节假日，计入调休上班日。</p>
        <button type="button" className="dp-reset" onClick={resetWork}>
          重置
        </button>
      </div>

      <div className="dp-tool-col">
        <h4 className="dp-tool-title">工作日推算：</h4>
        <div className="dp-field">
          <span className="dp-field-label">开始时间</span>
          <DateField value={workAddStart} onChange={setWorkAddStart} />
        </div>
        <div className="dp-field">
          <span className="dp-field-label">增加工作日</span>
          <DayStepper value={workAddCount} min={0} max={999} onChange={setWorkAddCount} />
        </div>
        <div className="dp-result">
          <span className="dp-result-label">结果</span>
          <strong className="is-date">
            {workAddResult
              ? `${dayjs(workAddResult).format('YYYY年M月D日')} ${WEEK_SHORT[workAddResult.getDay()]}`
              : '—'}
          </strong>
        </div>
        <p className="dp-tool-tip">从开始时间次日起顺推，跳过周末与法定节假日，计入调休上班日。</p>
        <button type="button" className="dp-reset" onClick={resetWorkAdd}>
          重置
        </button>
      </div>
    </div>
  )

  const renderFestivalTool = () => (
    <div className="dp-fest">
      <div className="dp-fest-head">
        <div className="dp-fest-year">
          <button type="button" className="dp-nav" aria-label="上一年" onClick={() => setFestYear((year) => year - 1)}>
            <ChevronLeft />
          </button>
          <strong>{festYear} 年</strong>
          <button type="button" className="dp-nav" aria-label="下一年" onClick={() => setFestYear((year) => year + 1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="dp-fest-kinds" role="tablist" aria-label="节日类型">
          {FESTIVAL_KINDS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={festKind === item.value}
              className={`dp-fest-kind-btn${festKind === item.value ? ' is-active' : ''}`}
              onClick={() => setFestKind(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="dp-fest-grid">
        {festivalItems.map((item) => {
          const date = dayjs(item.date).startOf('day')
          const diff = date.diff(today, 'day')
          return (
            <button
              key={`${item.name}-${item.kind}-${item.date.getTime()}`}
              type="button"
              className={`dp-fest-item${date.isSame(active, 'day') ? ' is-active' : ''}`}
              onClick={() => {
                setActive(date)
                setViewMonth(date.startOf('month'))
                setMonthDir('')
                setMode('calendar')
              }}
            >
              <span className={`dp-fest-tag is-${item.kind}`}>{FESTIVAL_KIND_LABEL[item.kind]}</span>
              <span className="dp-fest-info">
                <strong>{item.name}</strong>
                <small>
                  {date.format('M月D日')} · {WEEK_SHORT[date.day()]}
                </small>
              </span>
              <span className="dp-fest-diff">
                {diff === 0 ? '今天' : diff > 0 ? `还有 ${diff} 天` : '已过'}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )

  const renderToolsView = () => (
    <div className="dp-tools">
      <aside className="dp-card dp-tool-side">
        <nav className="dp-tool-nav" aria-label="日历工具">
          {TOOL_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`dp-tool-tab${tool === item.key ? ' is-active' : ''}`}
              onClick={() => setTool(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="dp-tool-theme">
          <span>深浅色</span>
          <ThemeSwitch />
        </div>
      </aside>

      <section className="dp-card dp-tool-main">
        {tool === 'diff' && renderDiffTool()}
        {tool === 'workday' && renderWorkdayTool()}
        {tool === 'festival' && renderFestivalTool()}
      </section>
    </div>
  )

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={wide ? 1160 : 1000}
      rootClassName="date-detail-modal"
      styles={{ body: { padding: 0 } }}
    >
      <div className={`dp${wide ? ' is-wide' : ''}`}>
        <header className="dp-head">
          <div className="dp-head-title">
            <span className="dp-logo">
              <CalendarDays />
            </span>
            <span>日历</span>
          </div>

          <div className="dp-seg" role="tablist" aria-label="日历与工具">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'calendar'}
              className={mode === 'calendar' ? 'is-active' : ''}
              onClick={() => setMode('calendar')}
            >
              日历
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'tools'}
              className={mode === 'tools' ? 'is-active' : ''}
              onClick={() => setMode('tools')}
            >
              工具
            </button>
          </div>

          <div className="dp-head-actions">
            <label className="dp-todo-switch">
              <span>显示待办</span>
              <Switch
                size="small"
                checked={showTodo}
                onChange={(checked) => patchConfig({ calendar: { showTodo: checked } })}
              />
            </label>
            <button
              type="button"
              className="dp-round-btn"
              aria-label={wide ? '还原窗口' : '放大窗口'}
              title={wide ? '还原窗口' : '放大窗口'}
              onClick={() => setWide((current) => !current)}
            >
              {wide ? <Minimize2 /> : <Maximize2 />}
            </button>
            <button type="button" className="dp-round-btn is-close" aria-label="关闭" title="关闭" onClick={onClose}>
              <X />
            </button>
          </div>
        </header>

        {mode === 'calendar' ? renderCalendarView() : renderToolsView()}
      </div>
    </Modal>
  )
}
