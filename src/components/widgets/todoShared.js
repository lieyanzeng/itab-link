import dayjs from 'dayjs'
import {
  TODO_DEFAULT_LIST_ID,
  TODO_DEFAULT_LIST_NAME,
  TODO_DEFAULT_REMINDER_TIME,
  TODO_REPEATS,
  TODO_REPEAT_KEYS,
  TODO_SORT_KEYS,
} from '../../config/todos'
import { WEEK_SHORT } from '../../utils/format'

/** 今天日期 key（YYYY-MM-DD） */
export function todayKey() {
  return dayjs().format('YYYY-MM-DD')
}

/** 在 YYYY-MM-DD 基础上加减天数 */
export function addDaysKey(dateKey, days) {
  return dayjs(dateKey).add(days, 'day').format('YYYY-MM-DD')
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function normalizeDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return ''
  return dayjs(value).isValid() ? value : ''
}

/** HH:mm 校验：非法 / 空值统一返回空串 */
function normalizeTime(value) {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return ''
  const [hour, minute] = value.split(':').map(Number)
  return hour <= 23 && minute <= 59 ? value : ''
}

function normalizeStamp(value) {
  if (typeof value !== 'string' || !value) return ''
  const time = dayjs(value)
  return time.isValid() ? time.toISOString() : ''
}

/** 读取并规整待办配置：补齐默认清单、过滤非法条目、校正未知清单与排序 / 视图 */
export function readTodoState(config) {
  const raw = config?.todos && typeof config.todos === 'object' ? config.todos : {}
  const lists = [{ id: TODO_DEFAULT_LIST_ID, name: TODO_DEFAULT_LIST_NAME }]
  const seenLists = new Set([TODO_DEFAULT_LIST_ID])
  if (Array.isArray(raw.lists)) {
    raw.lists.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return
      const id = typeof entry.id === 'string' ? entry.id.trim() : ''
      const name = typeof entry.name === 'string' ? entry.name.trim().slice(0, 20) : ''
      if (!id || !name || seenLists.has(id)) return
      seenLists.add(id)
      lists.push({ id, name })
    })
  }

  const now = new Date().toISOString()
  const seenItems = new Set()
  const items = []
  if (Array.isArray(raw.items)) {
    raw.items.forEach((entry, index) => {
      if (!entry || typeof entry !== 'object') return
      const title = typeof entry.title === 'string' ? entry.title.trim().slice(0, 200) : ''
      if (!title) return
      let id = typeof entry.id === 'string' && entry.id ? entry.id : `todo-${index}`
      if (seenItems.has(id)) id = `${id}-${index}`
      seenItems.add(id)
      const createdAt = normalizeStamp(entry.createdAt) || now
      const dueDate = normalizeDate(entry.dueDate)
      const repeat = TODO_REPEAT_KEYS.has(entry.repeat) ? entry.repeat : 'none'
      const remindTime = normalizeTime(entry.remindTime) || TODO_DEFAULT_REMINDER_TIME
      items.push({
        id,
        title,
        note: typeof entry.note === 'string' ? entry.note.slice(0, 1000) : '',
        completed: Boolean(entry.completed),
        completedAt: normalizeStamp(entry.completedAt),
        important: Boolean(entry.important),
        dueDate,
        dueTime: normalizeTime(entry.dueTime),
        repeat: dueDate ? repeat : 'none',
        remind: Boolean(entry.remind) && Boolean(dueDate),
        remindTime,
        remindedKey: typeof entry.remindedKey === 'string' ? entry.remindedKey : '',
        listId: seenLists.has(entry.listId) ? entry.listId : TODO_DEFAULT_LIST_ID,
        createdAt,
        updatedAt: normalizeStamp(entry.updatedAt) || createdAt,
        deletedAt: normalizeStamp(entry.deletedAt),
      })
    })
  }

  return {
    items,
    lists,
    sort: TODO_SORT_KEYS.has(raw.sort) ? raw.sort : 'smart',
    view: raw.view === 'grid' ? 'grid' : 'list',
  }
}

/** 未删除且未完成 */
export function isActiveTodo(todo) {
  return Boolean(todo) && !todo.deletedAt && !todo.completed
}

/** 侧栏 / 顶部计数：全部待办 / 今天 / 未来七天 / 重要 / 已完成 / 回收站与各清单 */
export function todoCounts(items, today) {
  const end = addDaysKey(today, 6)
  const counts = { all: 0, today: 0, next7: 0, important: 0, completed: 0, trash: 0, lists: {} }
  items.forEach((item) => {
    if (item.deletedAt) {
      counts.trash += 1
      return
    }
    if (item.completed) {
      counts.completed += 1
      return
    }
    counts.all += 1
    if (item.dueDate && item.dueDate <= today) counts.today += 1
    if (item.dueDate && item.dueDate >= today && item.dueDate <= end) counts.next7 += 1
    if (item.important) counts.important += 1
    counts.lists[item.listId] = (counts.lists[item.listId] || 0) + 1
  })
  return counts
}

/** 按视图筛选：view 为 all / today / next7 / important / completed / trash / list:<id> */
export function filterTodos(items, view, today) {
  const end = addDaysKey(today, 6)
  if (view === 'trash') return items.filter((item) => item.deletedAt)
  if (view === 'completed') return items.filter((item) => !item.deletedAt && item.completed)
  const active = items.filter(isActiveTodo)
  if (view === 'today') return active.filter((item) => item.dueDate && item.dueDate <= today)
  if (view === 'next7') return active.filter((item) => item.dueDate && item.dueDate >= today && item.dueDate <= end)
  if (view === 'important') return active.filter((item) => item.important)
  if (typeof view === 'string' && view.startsWith('list:')) {
    const listId = view.slice(5)
    return active.filter((item) => item.listId === listId)
  }
  return active
}

/** 搜索全部未删除待办（标题 + 备注，忽略大小写） */
export function searchTodos(items, keyword) {
  const value = String(keyword || '').trim().toLowerCase()
  if (!value) return []
  return items.filter((item) => !item.deletedAt && `${item.title}\n${item.note}`.toLowerCase().includes(value))
}

function dueSortValue(todo) {
  if (!todo.dueDate) return '9999-12-31 99:99'
  return `${todo.dueDate} ${todo.dueTime || '99:99'}`
}

/** 排序：智能排序（未完成优先 → 重要优先 → 到期日升序 → 创建时间倒序）/ 到期日 / 创建时间 / 标题 */
export function sortTodos(list, sort, today) {
  const result = [...list]
  if (sort === 'created') {
    return result.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
  }
  if (sort === 'title') {
    return result.sort((a, b) => a.title.localeCompare(b.title, 'zh-Hans-CN'))
  }
  if (sort === 'due') {
    return result.sort((a, b) => {
      const dueCompare = dueSortValue(a).localeCompare(dueSortValue(b))
      if (dueCompare !== 0) return dueCompare
      if (a.important !== b.important) return a.important ? -1 : 1
      return (b.createdAt || '').localeCompare(a.createdAt || '')
    })
  }
  return result.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1
    if (a.important !== b.important) return a.important ? -1 : 1
    const dueCompare = dueSortValue(a).localeCompare(dueSortValue(b))
    if (dueCompare !== 0) return dueCompare
    return (b.createdAt || '').localeCompare(a.createdAt || '')
  })
}

/** 小组件展示用：未完成待办按智能排序 */
export function pendingTodos(items, today) {
  return sortTodos(items.filter(isActiveTodo), 'smart', today)
}

/** 到期日短文案与语气：逾期 / 今天 / 明天 / 周X / 日期；设置时间时追加 HH:mm */
export function dueMeta(dueDate, today, dueTime = '') {
  if (!dueDate) return null
  const date = dayjs(dueDate)
  if (!date.isValid()) return null
  const diff = date.startOf('day').diff(dayjs(today).startOf('day'), 'day')
  const time = normalizeTime(dueTime) ? ` ${dueTime}` : ''
  if (diff < 0) return { text: `逾期 ${-diff} 天${time}`, tone: 'overdue' }
  if (diff === 0) return { text: `今天${time}`, tone: 'today' }
  if (diff === 1) return { text: `明天${time}`, tone: 'soon' }
  if (diff <= 6) return { text: `${WEEK_SHORT[date.day()]}${time}`, tone: 'soon' }
  if (date.year() === dayjs(today).year()) return { text: `${date.format('M月D日')}${time}`, tone: 'normal' }
  return { text: `${date.format('YYYY年M月D日')}${time}`, tone: 'normal' }
}

/** 详情面板完整到期日文案：YYYY年M月D日 周X（可选追加 HH:mm） */
export function dueFullText(dueDate, dueTime = '') {
  const date = dayjs(dueDate)
  if (!date.isValid()) return ''
  const time = normalizeTime(dueTime) ? ` ${dueTime}` : ''
  return `${date.format('YYYY年M月D日')} ${WEEK_SHORT[date.day()]}${time}`
}

/** 时间戳短文案：YYYY-MM-DD HH:mm */
export function stampText(value) {
  const time = dayjs(value)
  return time.isValid() ? time.format('YYYY-MM-DD HH:mm') : '—'
}

/**
 * 在当前视图新增待办时的归属：
 * 今天 → 截止今天；未来七天 → 截止明天；重要 → 标记重要；自定义清单 → 归属该清单；
 * 已完成 / 回收站 → 新建到默认清单并切回该清单，保证新增后立即可见。
 */
export function resolveAddTarget(view, defaultListId, today, searching = false) {
  if (searching) {
    return { listId: defaultListId, dueDate: '', important: false, switchTo: `list:${defaultListId}` }
  }
  if (view === 'today') return { listId: defaultListId, dueDate: today, important: false, switchTo: '' }
  if (view === 'next7') return { listId: defaultListId, dueDate: addDaysKey(today, 1), important: false, switchTo: '' }
  if (view === 'important') return { listId: defaultListId, dueDate: '', important: true, switchTo: '' }
  if (typeof view === 'string' && view.startsWith('list:')) {
    return { listId: view.slice(5), dueDate: '', important: false, switchTo: '' }
  }
  if (view === 'completed' || view === 'trash') {
    return { listId: defaultListId, dueDate: '', important: false, switchTo: `list:${defaultListId}` }
  }
  return { listId: defaultListId, dueDate: '', important: false, switchTo: '' }
}

/** 重复方式中文文案 */
export function repeatLabel(value) {
  return TODO_REPEATS.find((item) => item.value === value)?.label || '不重复'
}

/** 按年 / 月偏移并钳制到月末（处理 1 月 31 日 + 1 月、2 月 29 日 + 1 年等边界） */
function clampMonthDate(anchor, totalMonths) {
  const year = Math.floor(totalMonths / 12)
  const month = ((totalMonths % 12) + 12) % 12
  const lastDay = new Date(year, month + 1, 0).getDate()
  return dayjs(new Date(year, month, Math.min(anchor.date(), lastDay)))
}

/**
 * 计算重复待办下一次到期日（YYYY-MM-DD）：
 * 从当前到期日向后推进一个周期，并跳过已经过去（含今天）的日期；
 * 每天 / 周一至周五 / 每周 / 每月 / 每年，none 或非法日期返回空串。
 */
export function nextRepeatDate(dueDate, repeat, today) {
  if (!repeat || repeat === 'none') return ''
  const anchor = dayjs(dueDate).isValid() ? dayjs(dueDate).startOf('day') : dayjs(today).startOf('day')
  const todayDate = dayjs(today).startOf('day')
  const isPastOrToday = (cursor) => !cursor.isAfter(todayDate, 'day')

  if (repeat === 'daily') {
    let cursor = anchor.add(1, 'day')
    while (isPastOrToday(cursor)) cursor = cursor.add(1, 'day')
    return cursor.format('YYYY-MM-DD')
  }
  if (repeat === 'weekdays') {
    let cursor = anchor.add(1, 'day')
    while (isPastOrToday(cursor) || cursor.day() === 0 || cursor.day() === 6) cursor = cursor.add(1, 'day')
    return cursor.format('YYYY-MM-DD')
  }
  if (repeat === 'weekly') {
    let cursor = anchor.add(7, 'day')
    while (isPastOrToday(cursor)) cursor = cursor.add(7, 'day')
    return cursor.format('YYYY-MM-DD')
  }
  if (repeat === 'monthly' || repeat === 'yearly') {
    const step = repeat === 'monthly' ? 1 : 12
    const baseMonths = anchor.year() * 12 + anchor.month()
    let count = 1
    let cursor = clampMonthDate(anchor, baseMonths + step * count)
    while (isPastOrToday(cursor)) {
      count += 1
      cursor = clampMonthDate(anchor, baseMonths + step * count)
    }
    return cursor.format('YYYY-MM-DD')
  }
  return ''
}

/** 生成待办 id */
export function makeTodoId() {
  return `todo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

/**
 * 完成一组待办（批量 / 单条共用）：
 * 普通待办直接标记完成；设置了重复的待办在标记完成的同时，按重复规则生成下一条未完成待办。
 */
export function completeTodos(rawItems, ids, today, stamp, createId = makeTodoId) {
  const idSet = ids instanceof Set ? ids : new Set(ids)
  const result = []
  rawItems.forEach((item) => {
    if (!idSet.has(item.id)) {
      result.push(item)
      return
    }
    if (item.completed) {
      result.push(item)
      return
    }
    result.push({ ...item, completed: true, completedAt: stamp, updatedAt: stamp })
    const repeat = item.repeat || 'none'
    if (repeat !== 'none' && !item.deletedAt) {
      const nextDate = nextRepeatDate(item.dueDate, repeat, today)
      if (nextDate) {
        result.push({
          ...item,
          id: createId(),
          completed: false,
          completedAt: '',
          dueDate: nextDate,
          createdAt: stamp,
          updatedAt: stamp,
          deletedAt: '',
          remindedKey: '',
        })
      }
    }
  })
  return result
}

/** 请求浏览器通知权限（仅在首次开启到期提醒时调用；不支持或被拒时静默回退到应用内提醒） */
export function requestNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return
  if (Notification.permission !== 'default') return
  try {
    const result = Notification.requestPermission()
    if (result && typeof result.catch === 'function') result.catch(() => {})
  } catch (error) {
    // 部分环境（如无头浏览器 / 非安全上下文）不支持权限请求，忽略即可
  }
}
