import { useEffect } from 'react'
import { App } from 'antd'
import dayjs from 'dayjs'
import { useConfig } from '../store/ConfigContext'
import { dueMeta, readTodoState, todayKey } from './widgets/todoShared'

/**
 * 待办到期提醒监听：全局挂载一次，每 30 秒检查一次已开启提醒的未完成待办。
 * 到点（当天 remindTime，含已过期但尚未提醒过的）触发应用内通知；
 * 若浏览器已授予通知权限，同时发送系统通知。触发后在条目上记录 remindedKey，避免重复提醒。
 */
export default function TodoReminderWatcher() {
  const { config, update } = useConfig()
  const { notification } = App.useApp()

  useEffect(() => {
    const check = () => {
      const state = readTodoState(config)
      const now = dayjs()
      const due = []
      state.items.forEach((todo) => {
        if (todo.deletedAt || todo.completed || !todo.remind || !todo.dueDate) return
        const time = todo.remindTime || '09:00'
        const key = `${todo.dueDate} ${time}`
        if (todo.remindedKey === key) return
        const remindAt = dayjs(`${todo.dueDate} ${time}`)
        if (!remindAt.isValid() || now.isBefore(remindAt)) return
        due.push({ todo, key })
      })
      if (!due.length) return

      const stamp = new Date().toISOString()
      const keys = new Map(due.map(({ todo, key }) => [todo.id, key]))
      update((current) => {
        const todos = current.todos || {}
        const items = Array.isArray(todos.items) ? todos.items : []
        return {
          ...current,
          todos: {
            ...todos,
            items: items.map((item) => (
              keys.has(item.id)
                ? { ...item, remindedKey: keys.get(item.id), remindedAt: stamp }
                : item
            )),
          },
        }
      })

      const today = todayKey()
      due.forEach(({ todo, key }) => {
        const meta = dueMeta(todo.dueDate, today, todo.dueTime)
        const body = `「${todo.title}」${meta?.text || '已到期'}`
        notification.info({
          key: `todo-remind-${todo.id}-${key}`,
          message: '待办提醒',
          description: body,
          duration: 8,
        })
        try {
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('待办提醒', { body, tag: `itab-todo-${todo.id}-${key}` })
          }
        } catch (error) {
          // 系统通知不可用时保留应用内通知即可
        }
      })
    }

    check()
    const timer = window.setInterval(check, 30000)
    return () => window.clearInterval(timer)
  }, [config, update, notification])

  return null
}
