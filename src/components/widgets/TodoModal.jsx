import { useEffect, useMemo, useRef, useState } from 'react'
import { App, Modal } from 'antd'
import {
  ArrowUpDown,
  Bell,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronDown,
  CircleCheck,
  CirclePlus,
  CircleX,
  Flag,
  FolderOpen,
  Inbox,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react'
import { useConfig } from '../../store/ConfigContext'
import { TODO_DEFAULT_LIST_ID, TODO_SORTS } from '../../config/todos'
import DueDatePicker from '../DueDatePicker'
import {
  completeTodos,
  dueMeta,
  filterTodos,
  makeTodoId,
  readTodoState,
  repeatLabel,
  requestNotificationPermission,
  resolveAddTarget,
  searchTodos,
  sortTodos,
  stampText,
  todoCounts,
  todayKey,
} from './todoShared'
import '@/styles/TodoModal.css'

/** 左侧分类导航：key 同时是筛选视图 */
const NAV_ITEMS = [
  { key: 'all', label: '全部待办', icon: Inbox },
  { key: 'today', label: '今天', icon: CalendarDays },
  { key: 'next7', label: '未来七天', icon: CalendarRange },
  { key: 'important', label: '重要', icon: Flag },
  { key: 'completed', label: '已完成', icon: CircleCheck },
  { key: 'trash', label: '回收站', icon: Trash2 },
]

const VIEW_TITLES = {
  all: '全部待办',
  today: '今天',
  next7: '未来七天',
  important: '重要',
  completed: '已完成',
  trash: '回收站',
}

function emptyText(view, searching) {
  if (searching) return '没有找到匹配的待办'
  if (view === 'today') return '今天暂无待办'
  if (view === 'next7') return '未来七天暂无待办'
  if (view === 'important') return '暂无重要待办'
  if (view === 'completed') return '暂无已完成待办'
  if (view === 'trash') return '回收站是空的'
  return '暂无待办，输入内容后按回车添加'
}

/** 空状态插画：浅灰纸箱与便签（颜色走 CSS 变量，随深浅主题切换） */
function TodoEmptyIllo() {
  return (
    <svg className="td-illo" viewBox="0 0 200 150" aria-hidden="true">
      <ellipse className="td-illo-shadow" cx="104" cy="136" rx="62" ry="8" />
      <path className="td-illo-back" d="M62 68 L86 38 L142 48 L130 84 Z" />
      <path className="td-illo-paper-a" d="M72 48 L108 26 L130 64 L96 84 Z" />
      <path className="td-illo-line" d="M86 48 L108 37 M91 58 L113 47" />
      <path className="td-illo-paper-b" d="M103 40 L136 46 L140 80 L108 86 Z" />
      <path className="td-illo-line" d="M112 54 L130 57 M113 63 L131 66" />
      <path className="td-illo-top" d="M58 68 L112 54 L160 68 L100 84 Z" />
      <path className="td-illo-left" d="M58 68 L100 84 L96 130 L64 118 Z" />
      <path className="td-illo-front" d="M100 84 L160 68 L156 118 L96 130 Z" />
      <path className="td-illo-side" d="M160 68 L168 75 L164 122 L156 118 Z" />
      <path className="td-illo-flap" d="M58 68 L100 84 L96 96 L54 80 Z" />
      <path className="td-illo-flap-2" d="M100 84 L160 68 L164 82 L104 98 Z" />
      <path className="td-illo-edge" d="M100 84 L100 130 M96 130 L156 118" />
    </svg>
  )
}

/** 列表行内的完成勾选按钮 */
function CheckButton({ todo, onToggle }) {
  return (
    <button
      type="button"
      className={`td-check${todo.completed ? ' is-done' : ''}`}
      aria-label={todo.completed ? `取消完成「${todo.title}」` : `完成「${todo.title}」`}
      title={todo.completed ? '取消完成' : '标记完成'}
      onClick={(event) => {
        event.stopPropagation()
        onToggle(todo)
      }}
    >
      <Check />
    </button>
  )
}

/** 列表视图的待办行 */
function TodoRow({
  todo,
  today,
  lists,
  showList,
  editing,
  selected,
  onToggleSelect,
  onToggleComplete,
  onToggleImportant,
  onOpen,
  onDelete,
  onRestore,
  onPurge,
}) {
  const trashed = Boolean(todo.deletedAt)
  const due = dueMeta(todo.dueDate, today, todo.dueTime)
  const list = lists.find((item) => item.id === todo.listId)
  const pick = () => (editing ? onToggleSelect(todo.id) : onOpen(todo.id))
  return (
    <div className={`td-item${todo.completed ? ' is-done' : ''}${trashed ? ' is-trashed' : ''}${editing && selected ? ' is-selected' : ''}`}>
      {editing ? (
        <button
          type="button"
          className={`td-select${selected ? ' is-checked' : ''}`}
          aria-label={selected ? `取消选择「${todo.title}」` : `选择「${todo.title}」`}
          aria-pressed={selected}
          onClick={(event) => {
            event.stopPropagation()
            onToggleSelect(todo.id)
          }}
        >
          {selected && <Check />}
        </button>
      ) : trashed ? (
        <span className="td-trash-mark" aria-hidden="true"><Trash2 /></span>
      ) : (
        <CheckButton todo={todo} onToggle={onToggleComplete} />
      )}

      <button type="button" className="td-item-main" onClick={pick}>
        <span className="td-item-title">{todo.title}</span>
        {(due || todo.important || todo.note || (showList && list) || todo.repeat !== 'none' || todo.remind) && (
          <span className="td-item-meta">
            {due && <span className={`td-meta-due is-${due.tone}`}><CalendarDays />{due.text}</span>}
            {showList && list && <span className="td-meta-list"><FolderOpen />{list.name}</span>}
            {todo.repeat !== 'none' && <span className="td-meta-repeat"><Repeat />{repeatLabel(todo.repeat)}</span>}
            {todo.remind && <span className="td-meta-remind"><Bell />{todo.remindTime || '09:00'} 提醒</span>}
            {todo.note && <span className="td-meta-note"><SquarePen />{todo.note}</span>}
            {todo.important && <span className="td-meta-flag"><Flag />重要</span>}
          </span>
        )}
      </button>

      {!editing && (
        <div className="td-item-actions">
          {trashed ? (
            <>
              <button
                type="button"
                className="td-row-action"
                title="恢复"
                aria-label={`恢复「${todo.title}」`}
                onClick={(event) => {
                  event.stopPropagation()
                  onRestore(todo)
                }}
              >
                <RotateCcw />
              </button>
              <button
                type="button"
                className="td-row-action is-danger"
                title="彻底删除"
                aria-label={`彻底删除「${todo.title}」`}
                onClick={(event) => {
                  event.stopPropagation()
                  onPurge(todo)
                }}
              >
                <Trash2 />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`td-row-action${todo.important ? ' is-important' : ''}`}
                title={todo.important ? '取消重要' : '标记为重要'}
                aria-label={todo.important ? `取消重要「${todo.title}」` : `标记「${todo.title}」为重要`}
                aria-pressed={todo.important}
                onClick={(event) => {
                  event.stopPropagation()
                  onToggleImportant(todo)
                }}
              >
                <Flag />
              </button>
              <button
                type="button"
                className="td-row-action is-danger"
                title="移到回收站"
                aria-label={`删除「${todo.title}」`}
                onClick={(event) => {
                  event.stopPropagation()
                  onDelete(todo)
                }}
              >
                <Trash2 />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** 网格视图的待办卡片 */
function TodoCard({
  todo,
  today,
  lists,
  showList,
  editing,
  selected,
  onToggleSelect,
  onToggleComplete,
  onToggleImportant,
  onOpen,
  onDelete,
  onRestore,
  onPurge,
}) {
  const trashed = Boolean(todo.deletedAt)
  const due = dueMeta(todo.dueDate, today, todo.dueTime)
  const list = lists.find((item) => item.id === todo.listId)
  const pick = () => (editing ? onToggleSelect(todo.id) : onOpen(todo.id))
  return (
    <div className={`td-card${todo.completed ? ' is-done' : ''}${trashed ? ' is-trashed' : ''}${editing && selected ? ' is-selected' : ''}`}>
      <div className="td-card-top">
        {editing ? (
          <button
            type="button"
            className={`td-select${selected ? ' is-checked' : ''}`}
            aria-label={selected ? `取消选择「${todo.title}」` : `选择「${todo.title}」`}
            aria-pressed={selected}
            onClick={(event) => {
              event.stopPropagation()
              onToggleSelect(todo.id)
            }}
          >
            {selected && <Check />}
          </button>
        ) : trashed ? (
          <span className="td-trash-mark" aria-hidden="true"><Trash2 /></span>
        ) : (
          <CheckButton todo={todo} onToggle={onToggleComplete} />
        )}
        <button type="button" className="td-card-main" onClick={pick}>
          <span className="td-card-title">{todo.title}</span>
          {todo.note && <span className="td-card-note">{todo.note}</span>}
        </button>
      </div>

      {(due || (showList && list) || todo.repeat !== 'none' || todo.remind || !editing) && (
        <div className="td-card-foot">
          {due && <span className={`td-meta-due is-${due.tone}`}><CalendarDays />{due.text}</span>}
          {showList && list && <span className="td-meta-list"><FolderOpen />{list.name}</span>}
          {todo.repeat !== 'none' && <span className="td-meta-repeat"><Repeat />{repeatLabel(todo.repeat)}</span>}
          {todo.remind && <span className="td-meta-remind"><Bell />{todo.remindTime || '09:00'}</span>}
          {!editing && (
            <div className="td-card-actions">
              {trashed ? (
                <>
                  <button
                    type="button"
                    className="td-row-action"
                    title="恢复"
                    aria-label={`恢复「${todo.title}」`}
                    onClick={(event) => {
                      event.stopPropagation()
                      onRestore(todo)
                    }}
                  >
                    <RotateCcw />
                  </button>
                  <button
                    type="button"
                    className="td-row-action is-danger"
                    title="彻底删除"
                    aria-label={`彻底删除「${todo.title}」`}
                    onClick={(event) => {
                      event.stopPropagation()
                      onPurge(todo)
                    }}
                  >
                    <Trash2 />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className={`td-row-action${todo.important ? ' is-important' : ''}`}
                    title={todo.important ? '取消重要' : '标记为重要'}
                    aria-label={todo.important ? `取消重要「${todo.title}」` : `标记「${todo.title}」为重要`}
                    aria-pressed={todo.important}
                    onClick={(event) => {
                      event.stopPropagation()
                      onToggleImportant(todo)
                    }}
                  >
                    <Flag />
                  </button>
                  <button
                    type="button"
                    className="td-row-action is-danger"
                    title="移到回收站"
                    aria-label={`删除「${todo.title}」`}
                    onClick={(event) => {
                      event.stopPropagation()
                      onDelete(todo)
                    }}
                  >
                    <Trash2 />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** 右侧待办详情面板：查看 / 编辑标题、备注、到期日、清单与重要标记；回收站内可恢复或彻底删除 */
function TodoDetail({ todo, lists, onClose, onSave, onDelete, onRestore, onPurge }) {
  const trashed = Boolean(todo.deletedAt)
  const [title, setTitle] = useState(todo.title)
  const [note, setNote] = useState(todo.note)
  const [dueDate, setDueDate] = useState(todo.dueDate)
  const [dueTime, setDueTime] = useState(todo.dueTime || '')
  const [repeat, setRepeat] = useState(todo.repeat || 'none')
  const [reminder, setReminder] = useState({ enabled: Boolean(todo.remind), time: todo.remindTime || '09:00' })
  const [important, setImportant] = useState(todo.important)
  const [listId, setListId] = useState(todo.listId)

  useEffect(() => {
    setTitle(todo.title)
    setNote(todo.note)
    setDueDate(todo.dueDate)
    setDueTime(todo.dueTime || '')
    setRepeat(todo.repeat || 'none')
    setReminder({ enabled: Boolean(todo.remind), time: todo.remindTime || '09:00' })
    setImportant(todo.important)
    setListId(todo.listId)
  }, [todo.id, todo.updatedAt, todo.title, todo.note, todo.dueDate, todo.dueTime, todo.repeat, todo.remind, todo.remindTime, todo.important, todo.listId])

  const changeReminder = (next) => {
    setReminder(next)
  }

  const submit = (event) => {
    event.preventDefault()
    onSave({ title, note, dueDate, dueTime, repeat, reminder, important, listId })
  }

  return (
    <aside className="td-detail" role="dialog" aria-label="待办详情">
      <header className="td-detail-head">
        <span>待办详情</span>
        <button type="button" className="td-icon-btn" aria-label="关闭详情" title="关闭详情" onClick={onClose}>
          <X />
        </button>
      </header>
      <form className="td-detail-body" onSubmit={submit}>
        {trashed && <div className="td-detail-trash">此待办在回收站中，恢复后可继续编辑。</div>}

        <label className="td-field">
          <span>标题</span>
          <input
            className="td-detail-title"
            value={title}
            maxLength={200}
            disabled={trashed}
            placeholder="待办标题"
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>

        <label className="td-field">
          <span>备注</span>
          <textarea
            className="td-detail-note"
            value={note}
            rows={4}
            maxLength={1000}
            disabled={trashed}
            placeholder="添加备注…"
            onChange={(event) => setNote(event.target.value)}
          />
        </label>

        <div className="td-field">
          <span>截止日期</span>
          <div className="td-date-row">
            <DueDatePicker
              variant="field"
              value={dueDate}
              time={dueTime}
              repeat={repeat}
              reminder={reminder}
              disabled={trashed}
              placeholder="选择日期"
              onChange={({ date, time }) => {
                setDueDate(date)
                setDueTime(time)
              }}
              onRepeatChange={setRepeat}
              onReminderChange={changeReminder}
            />
            {dueDate && !trashed && (
              <button
                type="button"
                className="td-clear-date"
                title="清除日期"
                aria-label="清除截止日期"
                onClick={() => {
                  setDueDate('')
                  setDueTime('')
                  setRepeat('none')
                  setReminder((prev) => ({ ...prev, enabled: false }))
                }}
              >
                <X />
              </button>
            )}
          </div>
          {(repeat !== 'none' || reminder.enabled) && (
            <div className="td-repeat-summary">
              {repeat !== 'none' && <span><Repeat />{repeatLabel(repeat)}</span>}
              {reminder.enabled && <span><Bell />当天 {reminder.time || '09:00'} 提醒</span>}
            </div>
          )}
        </div>

        <label className="td-field">
          <span>所属清单</span>
          <select value={listId} disabled={trashed} onChange={(event) => setListId(event.target.value)}>
            {lists.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>

        <div className="td-field-row">
          <span>标记为重要</span>
          <button
            type="button"
            className={`td-flag-toggle${important ? ' is-active' : ''}`}
            disabled={trashed}
            aria-pressed={important}
            onClick={() => setImportant((value) => !value)}
          >
            <Flag />
            <span>{important ? '重要' : '普通'}</span>
          </button>
        </div>

        <div className="td-detail-meta">
          创建于 {stampText(todo.createdAt)}
          {todo.completedAt ? ` · 完成于 ${stampText(todo.completedAt)}` : ''}
        </div>

        {!trashed && (
          <button type="submit" className="td-primary-btn">保存修改</button>
        )}

        <div className="td-detail-actions">
          {trashed ? (
            <>
              <button type="button" className="td-secondary-btn is-primary" onClick={() => onRestore(todo)}>
                <RotateCcw />
                恢复
              </button>
              <button type="button" className="td-secondary-btn is-danger" onClick={() => onPurge(todo)}>
                <Trash2 />
                彻底删除
              </button>
            </>
          ) : (
            <button type="button" className="td-secondary-btn is-danger" onClick={() => onDelete(todo)}>
              <Trash2 />
              移到回收站
            </button>
          )}
        </div>
      </form>
    </aside>
  )
}

export default function TodoModal({ open, focusAdd = false, onClose }) {
  const { config, update } = useConfig()
  const { message, modal } = App.useApp()
  const state = useMemo(() => readTodoState(config), [config.todos])
  const { items, lists, sort, view: viewMode } = state
  const today = todayKey()
  const defaultList = lists[0]

  const [view, setView] = useState('all')
  const [query, setQuery] = useState('')
  const [wide, setWide] = useState(false)
  const [draft, setDraft] = useState('')
  const [draftDue, setDraftDue] = useState('')
  const [draftTime, setDraftTime] = useState('')
  const [draftRepeat, setDraftRepeat] = useState('none')
  const [draftReminder, setDraftReminder] = useState({ enabled: false, time: '09:00' })
  const [draftImportant, setDraftImportant] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [detailId, setDetailId] = useState('')
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [composingList, setComposingList] = useState(false)
  const [listName, setListName] = useState('')
  const [listMenuId, setListMenuId] = useState('')
  const [renamingListId, setRenamingListId] = useState('')
  const [renameDraft, setRenameDraft] = useState('')
  const addInputRef = useRef(null)
  const composeInputRef = useRef(null)
  const renameInputRef = useRef(null)

  /** 每次打开回到「全部待办」，清空草稿与浮层；从小组件加号进入时自动聚焦新增输入框 */
  useEffect(() => {
    if (!open) return undefined
    setView('all')
    setQuery('')
    setWide(false)
    setDraft('')
    setDraftDue('')
    setDraftTime('')
    setDraftRepeat('none')
    setDraftReminder({ enabled: false, time: '09:00' })
    setDraftImportant(false)
    setDetailId('')
    setEditing(false)
    setSelected(new Set())
    setComposingList(false)
    setListName('')
    setListMenuId('')
    setRenamingListId('')
    setRenameDraft('')
    setSortOpen(false)
    setSettingsOpen(false)
    if (!focusAdd) return undefined
    const timer = window.setTimeout(() => addInputRef.current?.focus(), 120)
    return () => window.clearTimeout(timer)
  }, [open, focusAdd])

  useEffect(() => {
    if (composingList) composeInputRef.current?.focus()
  }, [composingList])

  useEffect(() => {
    if (renamingListId) renameInputRef.current?.focus()
  }, [renamingListId])

  /** 点击浮层外部收起排序 / 设置 / 清单菜单 */
  useEffect(() => {
    if (!sortOpen && !settingsOpen && !listMenuId) return undefined
    const handlePointerDown = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (sortOpen && target.closest('.td-sort')) return
      if (settingsOpen && target.closest('.td-settings')) return
      if (listMenuId && target.closest('.td-list-row')) return
      setSortOpen(false)
      setSettingsOpen(false)
      setListMenuId('')
    }
    window.addEventListener('pointerdown', handlePointerDown)
    return () => window.removeEventListener('pointerdown', handlePointerDown)
  }, [sortOpen, settingsOpen, listMenuId])

  const counts = useMemo(() => todoCounts(items, today), [items, today])
  const searching = Boolean(query.trim())
  const activeList = view.startsWith('list:') ? lists.find((item) => `list:${item.id}` === view) : null
  const title = searching ? '搜索结果' : (VIEW_TITLES[view] || activeList?.name || '全部待办')
  const showList = searching || view === 'all' || view === 'today' || view === 'next7' || view === 'important' || view === 'completed'

  const visibleTodos = useMemo(() => {
    const keyword = query.trim()
    const base = keyword ? searchTodos(items, keyword) : filterTodos(items, view, today)
    if (!keyword && view === 'trash') {
      return [...base].sort((a, b) => (b.deletedAt || '').localeCompare(a.deletedAt || ''))
    }
    if (!keyword && view === 'completed' && sort === 'smart') {
      return [...base].sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''))
    }
    return sortTodos(base, sort, today)
  }, [items, query, view, sort, today])

  const detailTodo = detailId ? items.find((item) => item.id === detailId) || null : null
  const allSelected = visibleTodos.length > 0 && visibleTodos.every((todo) => selected.has(todo.id))
  const sortLabel = TODO_SORTS.find((item) => item.key === sort)?.label || '智能排序'

  /** 原子更新待办条目：函数式读取最新列表，连续回车新增不会互相覆盖 */
  const commitItems = (updater) => {
    update((current) => {
      const todos = current.todos || {}
      const rawItems = Array.isArray(todos.items) ? todos.items : []
      return { ...current, todos: { ...todos, items: updater(rawItems) } }
    })
  }

  const saveLists = (nextLists) => {
    update((current) => ({ ...current, todos: { ...(current.todos || {}), lists: nextLists } }))
  }

  const setSort = (next) => {
    update((current) => ({ ...current, todos: { ...(current.todos || {}), sort: next } }))
  }

  const setViewMode = (next) => {
    update((current) => ({ ...current, todos: { ...(current.todos || {}), view: next } }))
  }

  const selectView = (next) => {
    setView(next)
    setQuery('')
    setDetailId('')
    setEditing(false)
    setSelected(new Set())
    setSortOpen(false)
    setSettingsOpen(false)
    setListMenuId('')
    setComposingList(false)
    setListName('')
    setRenamingListId('')
    setRenameDraft('')
  }

  const handleQueryChange = (value) => {
    setQuery(value)
    setDetailId('')
    setEditing(false)
    setSelected(new Set())
    setSortOpen(false)
    setSettingsOpen(false)
    setListMenuId('')
  }

  const clearQuery = () => handleQueryChange('')

  const openDetail = (id) => {
    if (editing) return
    setDetailId(id)
    setSortOpen(false)
    setSettingsOpen(false)
    setListMenuId('')
  }

  /** 新增待办：按回车保存，归属清单 / 日期 / 重要按当前视图智能补齐 */
  const addTodo = () => {
    const value = draft.trim()
    if (!value) {
      addInputRef.current?.focus()
      return
    }
    const stamp = new Date().toISOString()
    const target = resolveAddTarget(searching ? 'all' : view, defaultList.id, today, searching)
    const dueDate = draftDue || target.dueDate || ''
    const todo = {
      id: makeTodoId(),
      title: value.slice(0, 200),
      note: '',
      completed: false,
      completedAt: '',
      important: draftImportant || target.important,
      dueDate,
      dueTime: dueDate ? draftTime || '' : '',
      repeat: dueDate ? draftRepeat : 'none',
      remind: Boolean(dueDate && draftReminder.enabled),
      remindTime: draftReminder.time || '09:00',
      remindedKey: '',
      listId: target.listId,
      createdAt: stamp,
      updatedAt: stamp,
      deletedAt: '',
    }
    commitItems((raw) => [todo, ...raw])
    if (todo.remind) requestNotificationPermission()
    setDraft('')
    setDraftDue('')
    setDraftTime('')
    setDraftRepeat('none')
    setDraftReminder({ enabled: false, time: '09:00' })
    setDraftImportant(false)
    if (searching) setQuery('')
    if (target.switchTo) setView(target.switchTo)
    addInputRef.current?.focus()
  }

  const handleAddKeyDown = (event) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault()
      addTodo()
    }
  }

  const changeDraftReminder = (next) => {
    setDraftReminder(next)
  }

  /** 完成 / 取消完成：重复待办完成时自动生成下一次待办，取消完成只恢复当前条 */
  const toggleComplete = (todo) => {
    const stamp = new Date().toISOString()
    if (!todo.completed) {
      commitItems((raw) => completeTodos(raw, [todo.id], today, stamp))
      return
    }
    commitItems((raw) => raw.map((item) => (
      item.id === todo.id ? { ...item, completed: false, completedAt: '', updatedAt: stamp } : item
    )))
  }

  const toggleImportant = (todo) => {
    const stamp = new Date().toISOString()
    commitItems((raw) => raw.map((item) => (
      item.id === todo.id ? { ...item, important: !item.important, updatedAt: stamp } : item
    )))
  }

  const softDelete = (todo) => {
    const stamp = new Date().toISOString()
    commitItems((raw) => raw.map((item) => (
      item.id === todo.id ? { ...item, deletedAt: stamp, updatedAt: stamp } : item
    )))
    if (detailId === todo.id) setDetailId('')
    setSelected((prev) => {
      if (!prev.has(todo.id)) return prev
      const next = new Set(prev)
      next.delete(todo.id)
      return next
    })
    message.success(`已将「${todo.title}」移到回收站`)
  }

  const restoreTodo = (todo) => {
    const stamp = new Date().toISOString()
    commitItems((raw) => raw.map((item) => (
      item.id === todo.id ? { ...item, deletedAt: '', updatedAt: stamp } : item
    )))
    if (detailId === todo.id) setDetailId('')
    message.success(`已恢复「${todo.title}」`)
  }

  const purgeTodo = (todo) => {
    modal.confirm({
      title: '彻底删除待办',
      content: `确定彻底删除「${todo.title}」吗？此操作不可恢复。`,
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => {
        commitItems((raw) => raw.filter((item) => item.id !== todo.id))
        if (detailId === todo.id) setDetailId('')
        setSelected((prev) => {
          if (!prev.has(todo.id)) return prev
          const next = new Set(prev)
          next.delete(todo.id)
          return next
        })
        message.success(`已彻底删除「${todo.title}」`)
      },
    })
  }

  const saveDetail = (draftValue) => {
    if (!detailTodo) return false
    const nextTitle = draftValue.title.trim()
    if (!nextTitle) {
      message.warning('待办标题不能为空')
      return false
    }
    const stamp = new Date().toISOString()
    const nextListId = lists.some((item) => item.id === draftValue.listId) ? draftValue.listId : defaultList.id
    const nextDueDate = draftValue.dueDate || ''
    const nextRepeat = nextDueDate ? draftValue.repeat || 'none' : 'none'
    const nextRemind = Boolean(nextDueDate && draftValue.reminder?.enabled)
    const nextRemindTime = draftValue.reminder?.time || '09:00'
    const scheduleChanged = detailTodo.dueDate !== nextDueDate
      || (detailTodo.remindTime || '09:00') !== nextRemindTime
      || Boolean(detailTodo.remind) !== nextRemind
      || (detailTodo.repeat || 'none') !== nextRepeat
    commitItems((raw) => raw.map((item) => (
      item.id === detailTodo.id
        ? {
            ...item,
            title: nextTitle.slice(0, 200),
            note: draftValue.note.trim().slice(0, 1000),
            dueDate: nextDueDate,
            dueTime: nextDueDate ? draftValue.dueTime || '' : '',
            repeat: nextRepeat,
            remind: nextRemind,
            remindTime: nextRemindTime,
            remindedKey: scheduleChanged ? '' : item.remindedKey || '',
            important: Boolean(draftValue.important),
            listId: nextListId,
            updatedAt: stamp,
          }
        : item
    )))
    if (nextRemind && (scheduleChanged || !detailTodo.remind)) requestNotificationPermission()
    message.success('已保存修改')
    return true
  }

  const clearCompleted = () => {
    setSettingsOpen(false)
    if (!counts.completed) return
    modal.confirm({
      title: '清除已完成',
      content: `确定删除 ${counts.completed} 条已完成待办吗？此操作不可恢复。`,
      okText: '清除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => {
        commitItems((raw) => raw.filter((item) => !(item.completed && !item.deletedAt)))
        if (detailTodo?.completed && !detailTodo.deletedAt) setDetailId('')
        setSelected(new Set())
        message.success('已清除已完成待办')
      },
    })
  }

  const emptyTrash = () => {
    setSettingsOpen(false)
    if (!counts.trash) return
    modal.confirm({
      title: '清空回收站',
      content: `确定清空回收站中的 ${counts.trash} 条待办吗？此操作不可恢复。`,
      okText: '清空',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => {
        commitItems((raw) => raw.filter((item) => !item.deletedAt))
        if (detailTodo?.deletedAt) setDetailId('')
        setSelected(new Set())
        message.success('回收站已清空')
      },
    })
  }

  const toggleEditing = () => {
    const next = !editing
    setEditing(next)
    setSelected(new Set())
    if (next) setDetailId('')
    setSortOpen(false)
    setSettingsOpen(false)
    setListMenuId('')
  }

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    setSelected(allSelected ? new Set() : new Set(visibleTodos.map((todo) => todo.id)))
  }

  const batchComplete = () => {
    const ids = new Set(selected)
    if (!ids.size) return
    const stamp = new Date().toISOString()
    commitItems((raw) => completeTodos(raw, ids, today, stamp))
    setSelected(new Set())
    message.success(`已完成 ${ids.size} 项待办`)
  }

  const batchTrash = () => {
    const ids = new Set(selected)
    if (!ids.size) return
    const stamp = new Date().toISOString()
    commitItems((raw) => raw.map((item) => (
      ids.has(item.id) ? { ...item, deletedAt: stamp, updatedAt: stamp } : item
    )))
    setSelected(new Set())
    if (detailId && ids.has(detailId)) setDetailId('')
    message.success(`已将 ${ids.size} 项移到回收站`)
  }

  const batchRestore = () => {
    const ids = new Set(selected)
    if (!ids.size) return
    const stamp = new Date().toISOString()
    commitItems((raw) => raw.map((item) => (
      ids.has(item.id) ? { ...item, deletedAt: '', updatedAt: stamp } : item
    )))
    setSelected(new Set())
    message.success(`已恢复 ${ids.size} 项待办`)
  }

  const batchPurge = () => {
    const ids = new Set(selected)
    if (!ids.size) return
    modal.confirm({
      title: '彻底删除待办',
      content: `确定彻底删除选中的 ${ids.size} 条待办吗？此操作不可恢复。`,
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => {
        commitItems((raw) => raw.filter((item) => !ids.has(item.id)))
        if (detailId && ids.has(detailId)) setDetailId('')
        setSelected(new Set())
        message.success(`已彻底删除 ${ids.size} 条待办`)
      },
    })
  }

  const startComposeList = () => {
    setComposingList(true)
    setListName('')
    setRenamingListId('')
    setListMenuId('')
    setSortOpen(false)
    setSettingsOpen(false)
  }

  const cancelComposeList = () => {
    setComposingList(false)
    setListName('')
  }

  const submitList = (event) => {
    event.preventDefault()
    const name = listName.trim().slice(0, 20)
    if (!name) {
      message.warning('请输入清单名称')
      return
    }
    if (lists.some((item) => item.name === name)) {
      message.warning('已存在同名清单')
      return
    }
    const id = `list-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`
    saveLists([...lists, { id, name }])
    setComposingList(false)
    setListName('')
    selectView(`list:${id}`)
  }

  const startRenameList = (list) => {
    setRenamingListId(list.id)
    setRenameDraft(list.name)
    setListMenuId('')
    setComposingList(false)
    setSortOpen(false)
    setSettingsOpen(false)
  }

  const cancelRenameList = () => {
    setRenamingListId('')
    setRenameDraft('')
  }

  const submitRenameList = (event, list) => {
    event.preventDefault()
    const name = renameDraft.trim().slice(0, 20)
    if (!name) {
      message.warning('请输入清单名称')
      return
    }
    if (lists.some((item) => item.id !== list.id && item.name === name)) {
      message.warning('已存在同名清单')
      return
    }
    saveLists(lists.map((item) => (item.id === list.id ? { ...item, name } : item)))
    cancelRenameList()
    message.success(`已重命名为「${name}」`)
  }

  const removeList = (list) => {
    setListMenuId('')
    modal.confirm({
      title: '删除清单',
      content: `删除「${list.name}」后，其中的待办会移回「${defaultList.name}」。`,
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => {
        const stamp = new Date().toISOString()
        update((current) => {
          const todos = current.todos || {}
          const rawItems = Array.isArray(todos.items) ? todos.items : []
          return {
            ...current,
            todos: {
              ...todos,
              lists: lists.filter((item) => item.id !== list.id),
              items: rawItems.map((item) => (
                item.listId === list.id ? { ...item, listId: TODO_DEFAULT_LIST_ID, updatedAt: stamp } : item
              )),
            },
          }
        })
        if (view === `list:${list.id}`) {
          setView('all')
          setQuery('')
          setDetailId('')
          setEditing(false)
          setSelected(new Set())
        }
        message.success(`已删除清单「${list.name}」`)
      },
    })
  }

  const handleAfterOpenChange = (visible) => {
    if (visible && focusAdd) addInputRef.current?.focus()
  }

  const draftDueInfo = draftDue ? dueMeta(draftDue, today, draftTime) : null

  return (
    <Modal
      open={open}
      onCancel={onClose}
      afterOpenChange={handleAfterOpenChange}
      footer={null}
      closable={false}
      centered
      width={wide ? 'min(1240px, calc(100vw - 32px))' : 1020}
      rootClassName="todo-modal"
      styles={{ body: { padding: 0 } }}
    >
      <div className={`td${wide ? ' is-wide' : ''}`} onDragStart={(event) => event.stopPropagation()}>
        <aside className="td-side">
          <div className="td-brand">
            <span className="td-logo" aria-hidden="true"><Check /></span>
            <span>待办事项</span>
          </div>

          <label className="td-search">
            <Search />
            <input
              value={query}
              placeholder="搜索全部待办"
              aria-label="搜索全部待办"
              onChange={(event) => handleQueryChange(event.target.value)}
            />
            {query && (
              <button type="button" className="td-search-clear" aria-label="清空搜索" onClick={clearQuery}>
                <CircleX />
              </button>
            )}
          </label>

          <div className="td-side-scroll">
            <nav className="td-nav" aria-label="待办分类">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    type="button"
                    key={item.key}
                    className={`td-nav-item${!searching && view === item.key ? ' is-active' : ''}`}
                    onClick={() => selectView(item.key)}
                  >
                    <Icon className={`td-nav-icon is-${item.key}`} />
                    <span>{item.label}</span>
                    <em>{counts[item.key] || 0}</em>
                  </button>
                )
              })}
            </nav>

            <div className="td-side-sep" />

            <div className="td-lists-head">
              <span>我的清单</span>
              <button type="button" className="td-mini-btn" title="新建清单" aria-label="新建清单" onClick={startComposeList}>
                <Plus />
              </button>
            </div>

            {composingList && (
              <form className="td-list-form" onSubmit={submitList}>
                <input
                  ref={composeInputRef}
                  value={listName}
                  maxLength={20}
                  placeholder="清单名称"
                  aria-label="清单名称"
                  onChange={(event) => setListName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault()
                      event.stopPropagation()
                      cancelComposeList()
                    }
                  }}
                />
                <button type="submit" title="创建清单" aria-label="创建清单"><Check /></button>
                <button type="button" title="取消" aria-label="取消新建清单" onClick={cancelComposeList}><X /></button>
              </form>
            )}

            <div className="td-lists">
              {lists.map((list) => {
                const isDefault = list.id === TODO_DEFAULT_LIST_ID
                if (renamingListId === list.id) {
                  return (
                    <form key={list.id} className="td-list-form is-rename" onSubmit={(event) => submitRenameList(event, list)}>
                      <input
                        ref={renameInputRef}
                        value={renameDraft}
                        maxLength={20}
                        aria-label="清单名称"
                        onChange={(event) => setRenameDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') {
                            event.preventDefault()
                            event.stopPropagation()
                            cancelRenameList()
                          }
                        }}
                      />
                      <button type="submit" title="保存名称" aria-label="保存清单名称"><Check /></button>
                      <button type="button" title="取消" aria-label="取消重命名" onClick={cancelRenameList}><X /></button>
                    </form>
                  )
                }
                return (
                  <div key={list.id} className={`td-list-row${!searching && view === `list:${list.id}` ? ' is-active' : ''}`}>
                    <button type="button" className="td-list-btn" onClick={() => selectView(`list:${list.id}`)}>
                      <FolderOpen className="td-list-icon" />
                      <span>{list.name}</span>
                      <em>{counts.lists[list.id] || 0}</em>
                    </button>
                    {!isDefault && (
                      <button
                        type="button"
                        className="td-list-more"
                        title="管理清单"
                        aria-label={`管理清单「${list.name}」`}
                        onClick={(event) => {
                          event.stopPropagation()
                          setListMenuId((current) => (current === list.id ? '' : list.id))
                          setSortOpen(false)
                          setSettingsOpen(false)
                        }}
                      >
                        <MoreHorizontal />
                      </button>
                    )}
                    {listMenuId === list.id && (
                      <div className="td-list-menu" role="menu">
                        <button type="button" role="menuitem" onClick={() => startRenameList(list)}>
                          <SquarePen />
                          重命名
                        </button>
                        <button type="button" role="menuitem" className="is-danger" onClick={() => removeList(list)}>
                          <Trash2 />
                          删除清单
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="td-side-foot">
            <button type="button" className="td-new-list" onClick={startComposeList}>
              <CirclePlus />
              <span>新建清单</span>
            </button>
            <div className="td-settings">
              <button
                type="button"
                className="td-icon-btn"
                title="待办设置"
                aria-label="待办设置"
                aria-expanded={settingsOpen}
                onClick={() => {
                  setSettingsOpen((value) => !value)
                  setSortOpen(false)
                  setListMenuId('')
                }}
              >
                <Settings />
              </button>
              {settingsOpen && (
                <div className="td-settings-pop" role="menu">
                  <div className="td-settings-title">整理与清理</div>
                  <button type="button" role="menuitem" disabled={!counts.completed} onClick={clearCompleted}>
                    <CircleCheck />
                    <span>清除已完成（{counts.completed}）</span>
                  </button>
                  <button type="button" role="menuitem" className="is-danger" disabled={!counts.trash} onClick={emptyTrash}>
                    <Trash2 />
                    <span>清空回收站（{counts.trash}）</span>
                  </button>
                  <p className="td-settings-note">待办数据仅保存在本机浏览器，随配置一起导入导出与备份。</p>
                </div>
              )}
            </div>
          </div>
        </aside>

        <section className="td-main">
          <header className="td-head">
            <div className="td-head-title">
              <h2 title={title}>{title}</h2>
              {editing && <span className="td-selected-count">已选 {selected.size} 项</span>}
            </div>
            <div className="td-head-actions">
              <div className="td-sort">
                <button
                  type="button"
                  className="td-sort-btn"
                  title={`排序方式：${sortLabel}`}
                  aria-haspopup="menu"
                  aria-expanded={sortOpen}
                  onClick={() => {
                    setSortOpen((value) => !value)
                    setSettingsOpen(false)
                    setListMenuId('')
                  }}
                >
                  <ArrowUpDown className="td-sort-mobile-icon" aria-hidden="true" />
                  <span>{sortLabel}</span>
                  <ChevronDown className="td-sort-chevron" />
                </button>
                {sortOpen && (
                  <div className="td-sort-menu" role="menu">
                    {TODO_SORTS.map((item) => (
                      <button
                        type="button"
                        key={item.key}
                        role="menuitemradio"
                        aria-checked={sort === item.key}
                        className={`td-sort-option${sort === item.key ? ' is-active' : ''}`}
                        onClick={() => {
                          setSort(item.key)
                          setSortOpen(false)
                        }}
                      >
                        <span>{item.label}</span>
                        {sort === item.key && <Check />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="td-view-toggle" role="group" aria-label="视图切换">
                <button
                  type="button"
                  className={`td-icon-btn${viewMode === 'grid' ? ' is-active' : ''}`}
                  title="网格视图"
                  aria-label="网格视图"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid />
                </button>
                <button
                  type="button"
                  className={`td-icon-btn${viewMode === 'list' ? ' is-active' : ''}`}
                  title="列表视图"
                  aria-label="列表视图"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                >
                  <List />
                </button>
              </div>

              <button
                type="button"
                className={`td-icon-btn${editing ? ' is-active' : ''}`}
                title={editing ? '退出批量编辑' : '批量编辑'}
                aria-label={editing ? '退出批量编辑' : '批量编辑'}
                aria-pressed={editing}
                onClick={toggleEditing}
              >
                <SquarePen />
              </button>
              <button
                type="button"
                className="td-icon-btn"
                title={wide ? '还原窗口' : '最大化窗口'}
                aria-label={wide ? '还原窗口' : '最大化窗口'}
                onClick={() => setWide((value) => !value)}
              >
                {wide ? <Minimize2 /> : <Maximize2 />}
              </button>
              <button type="button" className="td-icon-btn is-close" title="关闭" aria-label="关闭待办弹窗" onClick={onClose}>
                <X />
              </button>
            </div>
          </header>

          <div className="td-mobile">
            <label className="td-mobile-search">
              <Search />
              <input
                value={query}
                placeholder="搜索全部待办"
                aria-label="搜索全部待办"
                onChange={(event) => handleQueryChange(event.target.value)}
              />
              {query && (
                <button type="button" className="td-search-clear" aria-label="清空搜索" onClick={clearQuery}>
                  <CircleX />
                </button>
              )}
            </label>
            <div className="td-mobile-chips">
              {NAV_ITEMS.map((item) => (
                <button
                  type="button"
                  key={item.key}
                  className={`td-mobile-chip${!searching && view === item.key ? ' is-active' : ''}`}
                  onClick={() => selectView(item.key)}
                >
                  <span>{item.label}</span>
                  <em>{counts[item.key] || 0}</em>
                </button>
              ))}
              {lists.map((list) => (
                <button
                  type="button"
                  key={list.id}
                  className={`td-mobile-chip${!searching && view === `list:${list.id}` ? ' is-active' : ''}`}
                  onClick={() => selectView(`list:${list.id}`)}
                >
                  <span>{list.name}</span>
                  <em>{counts.lists[list.id] || 0}</em>
                </button>
              ))}
            </div>
          </div>

          {editing && (
            <div className="td-batch">
              <span className="td-batch-label">批量操作</span>
              <div className="td-batch-actions">
                <button type="button" className="td-batch-btn" onClick={toggleSelectAll}>
                  {allSelected ? '取消全选' : '全选'}
                </button>
                {view !== 'trash' && view !== 'completed' && (
                  <button type="button" className="td-batch-btn" disabled={!selected.size} onClick={batchComplete}>
                    <Check />
                    完成
                  </button>
                )}
                {view === 'trash' ? (
                  <>
                    <button type="button" className="td-batch-btn" disabled={!selected.size} onClick={batchRestore}>
                      <RotateCcw />
                      恢复
                    </button>
                    <button type="button" className="td-batch-btn is-danger" disabled={!selected.size} onClick={batchPurge}>
                      <Trash2 />
                      彻底删除
                    </button>
                  </>
                ) : (
                  <button type="button" className="td-batch-btn is-danger" disabled={!selected.size} onClick={batchTrash}>
                    <Trash2 />
                    删除
                  </button>
                )}
                <button type="button" className="td-batch-btn" onClick={toggleEditing}>退出编辑</button>
              </div>
            </div>
          )}

          {!editing && (
            <div className="td-add">
              <Plus className="td-add-plus" aria-hidden="true" />
              <input
                ref={addInputRef}
                className="td-add-input"
                value={draft}
                maxLength={200}
                placeholder="添加待办，按回车保存"
                aria-label="添加待办"
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleAddKeyDown}
              />
              {draftDueInfo && (
                <span className={`td-add-chip is-${draftDueInfo.tone}`}>
                  <span>{draftDueInfo.text}</span>
                  <button
                    type="button"
                    title="清除日期"
                    aria-label="清除截止日期"
                    onClick={() => {
                      setDraftDue('')
                      setDraftTime('')
                      setDraftRepeat('none')
                      setDraftReminder((prev) => ({ ...prev, enabled: false }))
                    }}
                  >
                    <X />
                  </button>
                </span>
              )}
              <DueDatePicker
                variant="icon"
                value={draftDue}
                time={draftTime}
                repeat={draftRepeat}
                reminder={draftReminder}
                placeholder="设置截止日期"
                onChange={({ date, time }) => {
                  setDraftDue(date)
                  setDraftTime(time)
                }}
                onRepeatChange={setDraftRepeat}
                onReminderChange={changeDraftReminder}
              />
              <button
                type="button"
                className={`td-add-tool${draftImportant ? ' is-important' : ''}`}
                title={draftImportant ? '取消重要' : '标记为重要'}
                aria-label={draftImportant ? '取消重要' : '标记为重要'}
                aria-pressed={draftImportant}
                onClick={() => setDraftImportant((value) => !value)}
              >
                <Flag />
              </button>
            </div>
          )}

          <div className={`td-content${viewMode === 'grid' ? ' is-grid' : ''}`}>
            {visibleTodos.length ? (
              viewMode === 'grid' ? (
                <div className="td-grid">
                  {visibleTodos.map((todo) => (
                    <TodoCard
                      key={todo.id}
                      todo={todo}
                      today={today}
                      lists={lists}
                      showList={showList}
                      editing={editing}
                      selected={selected.has(todo.id)}
                      onToggleSelect={toggleSelect}
                      onToggleComplete={toggleComplete}
                      onToggleImportant={toggleImportant}
                      onOpen={openDetail}
                      onDelete={softDelete}
                      onRestore={restoreTodo}
                      onPurge={purgeTodo}
                    />
                  ))}
                </div>
              ) : (
                <div className="td-list">
                  {visibleTodos.map((todo) => (
                    <TodoRow
                      key={todo.id}
                      todo={todo}
                      today={today}
                      lists={lists}
                      showList={showList}
                      editing={editing}
                      selected={selected.has(todo.id)}
                      onToggleSelect={toggleSelect}
                      onToggleComplete={toggleComplete}
                      onToggleImportant={toggleImportant}
                      onOpen={openDetail}
                      onDelete={softDelete}
                      onRestore={restoreTodo}
                      onPurge={purgeTodo}
                    />
                  ))}
                </div>
              )
            ) : (
              <div className="td-empty">
                <TodoEmptyIllo />
                <p>{emptyText(view, searching)}</p>
              </div>
            )}
          </div>

          {detailTodo && (
            <TodoDetail
              key={detailTodo.id}
              todo={detailTodo}
              lists={lists}
              onClose={() => setDetailId('')}
              onSave={saveDetail}
              onDelete={softDelete}
              onRestore={restoreTodo}
              onPurge={purgeTodo}
            />
          )}
        </section>
      </div>
    </Modal>
  )
}
