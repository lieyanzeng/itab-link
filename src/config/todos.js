/** 待办事项常量：默认清单、排序方式与视图模式，配置默认值与组件共用 */

export const TODO_DEFAULT_LIST_ID = 'list-default'
export const TODO_DEFAULT_LIST_NAME = '待办事项'
export const TODO_DEFAULT_LISTS = [{ id: TODO_DEFAULT_LIST_ID, name: TODO_DEFAULT_LIST_NAME }]

/** 排序方式：智能排序 / 按到期日 / 按创建时间 / 按标题 */
export const TODO_SORTS = [
  { key: 'smart', label: '智能排序' },
  { key: 'due', label: '按到期日' },
  { key: 'created', label: '按创建时间' },
  { key: 'title', label: '按标题' },
]

export const TODO_SORT_KEYS = new Set(TODO_SORTS.map((item) => item.key))

/** 清单内容展示方式：list 列表 / grid 网格 */
export const TODO_VIEW_MODES = ['list', 'grid']
