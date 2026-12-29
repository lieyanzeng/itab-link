import { lazy, Suspense, useMemo, useState } from 'react'
import { Check, Flag, Plus, SquareCheckBig } from 'lucide-react'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import { useLazyMounted } from '../../utils/lazy'
import {
  dueMeta,
  pendingTodos,
  readTodoState,
  todayKey,
} from './todoShared'
import '@/styles/TodoWidget.css'

const TodoModal = lazy(() => import('./TodoModal'))

/**
 * 布局 → 内容计划（1x1 = 56×56 迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 蓝色图标磁贴；2x1 / 1x2 图标 + 待办摘要；
 * 2x2 方卡「待办事项(n)」+ 精简待办列表；4x2 宽卡左侧计数与新增按钮 + 右侧待办列表。
 */
function todoPlan(size) {
  const key = size?.visual || size?.key || ''
  if (key === 'mini') return { view: 'mini' }
  if (key === 'bar') return { view: 'bar' }
  if (key === 'column') return { view: 'column' }
  if (key === '1x1') return { view: 'card' }
  return { view: 'wide' }
}

/** 小组件精简待办行：勾选完成（阻止冒泡，不打开弹窗），点击其余区域打开弹窗 */
function TodoMiniRow({ todo, today, showDue, onToggle }) {
  const due = showDue ? dueMeta(todo.dueDate, today, todo.dueTime) : null
  return (
    <li className="todo-mini-row">
      <button
        type="button"
        className="todo-mini-check"
        aria-label={`完成「${todo.title}」`}
        title="标记完成"
        onClick={(event) => {
          event.stopPropagation()
          onToggle(todo.id)
        }}
      >
        <Check />
      </button>
      <span className="todo-mini-title" title={todo.title}>{todo.title}</span>
      {todo.important && <Flag className="todo-mini-flag" aria-label="重要" />}
      {due && <span className={`todo-mini-due is-${due.tone}`}>{due.text}</span>}
    </li>
  )
}

export default function TodoWidget({ delay, size }) {
  const { config, update } = useConfig()
  const [modalOpen, setModalOpen] = useState(false)
  const [focusAdd, setFocusAdd] = useState(false)
  const modalMounted = useLazyMounted(modalOpen)
  const plan = useMemo(() => todoPlan(size), [size])
  const state = useMemo(() => readTodoState(config), [config.todos])
  const today = todayKey()
  const pending = useMemo(() => pendingTodos(state.items, today), [state.items, today])
  const count = pending.length

  const openModal = (add = false) => {
    setFocusAdd(add)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setFocusAdd(false)
  }

  const toggleTodo = (id) => {
    const stamp = new Date().toISOString()
    update((current) => {
      const todos = current.todos || {}
      const items = Array.isArray(todos.items) ? todos.items : []
      return {
        ...current,
        todos: {
          ...todos,
          items: items.map((item) => (
            item.id === id
              ? { ...item, completed: !item.completed, completedAt: !item.completed ? stamp : '', updatedAt: stamp }
              : item
          )),
        },
      }
    })
  }

  return (
    <>
      <Widget
        className={`todo-widget is-${plan.view}`}
        delay={delay}
        size={size}
        onClick={() => openModal(false)}
      >
        {plan.view === 'mini' && (
          <button
            type="button"
            className="todo-mini-launch"
            title="打开待办事项"
            aria-label="打开待办事项"
            onClick={(event) => {
              event.stopPropagation()
              openModal(false)
            }}
          >
            <SquareCheckBig />
          </button>
        )}

        {plan.view === 'bar' && (
          <button
            type="button"
            className="todo-bar"
            title="打开待办事项"
            aria-label="打开待办事项"
            onClick={(event) => {
              event.stopPropagation()
              openModal(false)
            }}
          >
            <span className="todo-tile" aria-hidden="true"><SquareCheckBig /></span>
            <span className="todo-bar-text">
              <strong>待办事项</strong>
              <em>{pending[0] ? pending[0].title : '暂无待办'}</em>
            </span>
            <span className="todo-bar-count">{count}</span>
          </button>
        )}

        {plan.view === 'column' && (
          <button
            type="button"
            className="todo-column"
            title="打开待办事项"
            aria-label="打开待办事项"
            onClick={(event) => {
              event.stopPropagation()
              openModal(false)
            }}
          >
            <span className="todo-tile" aria-hidden="true"><SquareCheckBig /></span>
            <strong>{count}</strong>
            <small>待办</small>
          </button>
        )}

        {plan.view === 'card' && (
          <>
            <div className="todo-card-head">待办事项({count})</div>
            {pending.length ? (
              <ul className="todo-mini-list">
                {pending.slice(0, 3).map((todo) => (
                  <TodoMiniRow key={todo.id} todo={todo} today={today} onToggle={toggleTodo} />
                ))}
              </ul>
            ) : (
              <p className="todo-card-empty">暂无待办</p>
            )}
          </>
        )}

        {plan.view === 'wide' && (
          <div className="todo-wide">
            <div className="todo-wide-side">
              <div className="todo-wide-count">{count}</div>
              <div className="todo-wide-label">待办事项</div>
              <button
                type="button"
                className="todo-fab"
                title="添加待办"
                aria-label="添加待办"
                onClick={(event) => {
                  event.stopPropagation()
                  openModal(true)
                }}
              >
                <Plus />
              </button>
            </div>
            <div className="todo-wide-main">
              {pending.length ? (
                <ul className="todo-mini-list">
                  {pending.slice(0, 4).map((todo) => (
                    <TodoMiniRow key={todo.id} todo={todo} today={today} showDue onToggle={toggleTodo} />
                  ))}
                </ul>
              ) : (
                <p className="todo-wide-empty">暂无待办</p>
              )}
            </div>
          </div>
        )}
      </Widget>

      {modalMounted && (
        <Suspense fallback={null}>
          <TodoModal open={modalOpen} focusAdd={focusAdd} onClose={closeModal} />
        </Suspense>
      )}
    </>
  )
}
