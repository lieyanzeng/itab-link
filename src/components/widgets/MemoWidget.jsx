import { useEffect, useMemo, useRef, useState } from 'react'
import { App, Modal, Popconfirm } from 'antd'
import {
  CloseCircleFilled,
  DeleteOutlined,
  ExpandAltOutlined,
  FileTextOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import '@/styles/MemoWidget.css'

/**
 * 布局 → 内容计划（1x1 = 56×56 图标大小迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 只留备忘录图标；2x1 横条显示单条摘要，1x2 竖条显示图标与标题；
 * 2x2 / 4x2 对齐参考「备忘录」：保留顶部「备忘录」标题头 + 添加按钮，下方直接展示笔记列表。
 */
function memoPlan(size) {
  const key = size?.visual || size?.key || ''
  const base = {
    view: 'list',
    title: true,
    search: false,
    add: true,
    time: false,
    preview: false,
    footer: false,
    expand: false,
    count: false,
    items: 3,
    mini: false,
    bar: false,
    column: false,
  }
  if (key === 'mini') return { ...base, view: 'tile', title: false, add: false, count: false, items: 0, mini: true }
  if (key === 'bar') return { ...base, view: 'bar', title: false, add: false, count: false, items: 1, bar: true }
  if (key === 'column') return { ...base, view: 'tile', title: false, add: false, count: false, items: 0, column: true }
  if (key === '1x1' || key === '2x1') return base
  return { ...base, view: 'split', search: true, time: true, preview: true, footer: true, expand: true, count: true, items: 99 }
}

/** 列表里的时间：YYYY/MM/DD HH:mm */
function listTime(value) {
  const time = dayjs(value)
  return time.isValid() ? time.format('YYYY/MM/DD HH:mm') : ''
}

/** 编辑区底部时间戳：YYYY-MM-DD HH:mm:ss */
function fullTime(value) {
  const time = dayjs(value)
  return time.isValid() ? time.format('YYYY-MM-DD HH:mm:ss') : '—'
}

/** 列表摘要：压缩换行与多余空白，空内容给出占位 */
function excerpt(text) {
  return (text || '').replace(/\s+/g, ' ').trim() || '暂无内容'
}

/** 按关键词过滤备忘录（标题 + 正文，忽略大小写） */
function filterMemos(list, keyword) {
  const value = keyword.trim().toLowerCase()
  if (!value) return list
  return list.filter((item) => `${item.title || ''}\n${item.content || ''}`.toLowerCase().includes(value))
}

/** 备忘录列表：双栏侧栏与纯列表布局共用 */
function MemoList({ items, activeId, time, preview, limit, onPick }) {
  return (
    <div className="memo-list">
      {items.slice(0, limit).map((item) => (
        <button
          type="button"
          key={item.id}
          className={`memo-item${item.id === activeId ? ' is-active' : ''}`}
          onClick={() => onPick(item.id)}
        >
          <span className="memo-item-title">{item.title || '无标题'}</span>
          {time && <span className="memo-item-time">{listTime(item.updatedAt)}</span>}
          {preview && <span className="memo-item-preview">{excerpt(item.content)}</span>}
        </button>
      ))}
    </div>
  )
}

/** 搜索框：用原生输入控件替代 antd Input，避免把表单运行时带进首屏主包 */
function MemoSearch({ value, placeholder, ariaLabel, onChange }) {
  return (
    <div className="memo-search">
      <SearchOutlined className="memo-search-icon" />
      <input
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button type="button" className="memo-search-clear" aria-label="清空搜索" onClick={() => onChange('')}>
          <CloseCircleFilled />
        </button>
      )}
    </div>
  )
}

/** 备忘录编辑区：标题 + 正文 + 底部时间戳，失焦或停止输入后自动保存 */
function MemoEditor({ memo, footer, modal = false, focus = false, onFocusDone, onSave, onDelete }) {
  const [title, setTitle] = useState(memo.title || '')
  const [content, setContent] = useState(memo.content || '')
  const titleRef = useRef(null)
  const saveRef = useRef(onSave)
  const focusDoneRef = useRef(onFocusDone)
  saveRef.current = onSave
  focusDoneRef.current = onFocusDone

  /** 切换备忘录或外部（如展开窗口）保存后，把草稿同步为最新内容 */
  useEffect(() => {
    setTitle(memo.title || '')
    setContent(memo.content || '')
  }, [memo.id, memo.updatedAt])

  /** 新建后自动聚焦标题输入框 */
  useEffect(() => {
    if (!focus) return
    titleRef.current?.focus()
    focusDoneRef.current?.()
  }, [focus, memo.id])

  const commit = () => {
    const nextTitle = title.trim()
    if (nextTitle === (memo.title || '') && content === (memo.content || '')) return
    saveRef.current(memo.id, { title: nextTitle, content })
    if (nextTitle !== title) setTitle(nextTitle)
  }

  /** 停止输入 600ms 后自动保存，未失焦也不会丢内容 */
  useEffect(() => {
    const nextTitle = title.trim()
    if (nextTitle === (memo.title || '') && content === (memo.content || '')) return undefined
    const timer = setTimeout(() => {
      saveRef.current(memo.id, { title: nextTitle, content })
    }, 600)
    return () => clearTimeout(timer)
  }, [title, content, memo.id, memo.title, memo.content])

  return (
    <div className={`memo-editor${modal ? ' is-window' : ''}`}>
      <div className="memo-title-row">
        <input
          ref={titleRef}
          className="memo-title-input"
          value={title}
          maxLength={80}
          placeholder="无标题"
          aria-label="备忘录标题"
          onChange={(event) => setTitle(event.target.value)}
          onBlur={commit}
        />
        <Popconfirm
          title="删除这条备忘录？"
          okText="删除"
          cancelText="取消"
          onConfirm={() => onDelete(memo.id)}
        >
          <button type="button" className="memo-del" aria-label="删除备忘录" title="删除备忘录">
            <DeleteOutlined />
          </button>
        </Popconfirm>
      </div>
      <textarea
        className="memo-content-input"
        value={content}
        placeholder="写点什么…"
        aria-label="备忘录内容"
        spellCheck={false}
        onChange={(event) => setContent(event.target.value)}
        onBlur={commit}
      />
      {footer && (
        <div className="memo-foot">
          最后编辑：{fullTime(memo.updatedAt)}，创建：{fullTime(memo.createdAt)}
        </div>
      )}
    </div>
  )
}

export default function MemoWidget({ delay, size }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const plan = useMemo(() => memoPlan(size), [size])
  const memos = Array.isArray(config.memos) ? config.memos : []

  const [activeId, setActiveId] = useState('')
  const [query, setQuery] = useState('')
  const [windowQuery, setWindowQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [focusId, setFocusId] = useState('')

  const activeMemo = memos.find((item) => item.id === activeId) || memos[0] || null
  const widgetList = useMemo(() => (plan.search ? filterMemos(memos, query) : memos), [memos, plan.search, query])
  const windowList = useMemo(() => filterMemos(memos, windowQuery), [memos, windowQuery])

  const saveMemo = (id, patch) => {
    const stamp = new Date().toISOString()
    update((current) => ({
      ...current,
      memos: (current.memos || []).map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: stamp } : item,
      ),
    }))
  }

  const createMemo = ({ openWindow = false } = {}) => {
    const stamp = new Date().toISOString()
    const id = `memo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    const next = { id, title: '', content: '', createdAt: stamp, updatedAt: stamp }
    update((current) => ({ ...current, memos: [next, ...(current.memos || [])] }))
    setActiveId(id)
    setFocusId(id)
    setQuery('')
    setWindowQuery('')
    if (openWindow) setModalOpen(true)
    return id
  }

  const deleteMemo = (id) => {
    const target = memos.find((item) => item.id === id)
    update((current) => ({ ...current, memos: (current.memos || []).filter((item) => item.id !== id) }))
    if (activeMemo?.id === id) setActiveId('')
    message.success(`已删除「${target?.title || '无标题'}」`)
  }

  const openWindow = () => {
    setWindowQuery('')
    setModalOpen(true)
  }

  /** 极小卡 / 单行卡：有内容直接打开窗口，没有内容先新建再打开 */
  const handleOpen = () => {
    if (!memos.length) {
      createMemo({ openWindow: true })
      return
    }
    openWindow()
  }

  /** 列表视图点击条目直接进窗口编辑；双栏视图只切换当前选中 */
  const handlePick = (id) => {
    setActiveId(id)
    if (plan.view !== 'split') openWindow()
  }

  const handleFocusDone = () => setFocusId('')

  const emptyNode = (onCreate) => (
    <div className="memo-empty">
      <span className="memo-badge is-lg" aria-hidden="true">
        <FileTextOutlined />
      </span>
      <p>还没有备忘录</p>
      <button type="button" className="memo-empty-btn" onClick={onCreate}>
        <PlusOutlined />
        <span>新建备忘录</span>
      </button>
    </div>
  )

  const titleNode = (
    <>
      <span className="memo-badge" aria-hidden="true">
        <FileTextOutlined />
      </span>
      <span>备忘录</span>
    </>
  )

  let extra = null
  if (plan.view === 'split' && (plan.count || plan.expand)) {
    extra = (
      <>
        {plan.count && <span className="widget-count">{memos.length} 条</span>}
        {plan.expand && (
          <button type="button" className="widget-add" title="展开窗口" aria-label="展开备忘录" onClick={openWindow}>
            <ExpandAltOutlined />
          </button>
        )}
      </>
    )
  } else if (plan.view === 'list' && (plan.count || plan.add)) {
    extra = (
      <>
        {plan.count && <span className="widget-count">{memos.length} 条</span>}
        {plan.add && (
          <button
            type="button"
            className="widget-add"
            title="新建备忘录"
            aria-label="新建备忘录"
            onClick={() => createMemo({ openWindow: true })}
          >
            <PlusOutlined />
          </button>
        )}
      </>
    )
  }

  return (
    <Widget
      className="memo-widget"
      title={plan.title ? titleNode : ''}
      extra={extra}
      delay={delay}
      size={size}
    >
      {plan.view === 'tile' && (
        <button type="button" className="memo-tile" title="打开备忘录" onClick={handleOpen}>
          <span className="memo-badge" aria-hidden="true">
            <FileTextOutlined />
          </span>
          <span className="memo-tile-title">{activeMemo ? activeMemo.title || '无标题' : '新建'}</span>
        </button>
      )}

      {plan.view === 'bar' && (
        <button type="button" className="memo-bar" title="打开备忘录" onClick={handleOpen}>
          <span className="memo-badge" aria-hidden="true">
            <FileTextOutlined />
          </span>
          <span className="memo-bar-text">
            <strong>{activeMemo ? activeMemo.title || '无标题' : '新建备忘录'}</strong>
            <em>{activeMemo ? excerpt(activeMemo.content) : '点击开始记录'}</em>
          </span>
        </button>
      )}

      {plan.view === 'list' && (
        <div className="memo-list-view">
          {plan.search && (
            <MemoSearch
              value={query}
              placeholder="搜索"
              ariaLabel="搜索备忘录"
              onChange={setQuery}
            />
          )}
          {widgetList.length ? (
            <MemoList
              items={widgetList}
              activeId={activeMemo?.id}
              time={plan.time}
              preview={plan.preview}
              limit={plan.items}
              onPick={handlePick}
            />
          ) : query.trim() ? (
            <p className="memo-empty-text">没有匹配的备忘录</p>
          ) : plan.title ? (
            emptyNode(() => createMemo({ openWindow: true }))
          ) : (
            <div className="memo-empty is-mini">
              <button
                type="button"
                className="memo-add"
                title="新建备忘录"
                aria-label="新建备忘录"
                onClick={() => createMemo({ openWindow: true })}
              >
                <PlusOutlined />
              </button>
              <span>新建</span>
            </div>
          )}
        </div>
      )}

      {plan.view === 'split' && (
        <div className="memo-split">
          <div className="memo-side">
            <div className={`memo-side-head${plan.search ? '' : ' is-add-only'}`}>
              {plan.search && (
                <MemoSearch
                  value={query}
                  placeholder="搜索"
                  ariaLabel="搜索备忘录"
                  onChange={setQuery}
                />
              )}
              <button
                type="button"
                className={`memo-add${plan.search ? '' : ' is-block'}`}
                title="新建备忘录"
                aria-label="新建备忘录"
                onClick={() => createMemo()}
              >
                <PlusOutlined />
                {!plan.search && <span>新建</span>}
              </button>
            </div>
            {widgetList.length ? (
              <MemoList
                items={widgetList}
                activeId={activeMemo?.id}
                time={plan.time}
                preview={plan.preview}
                limit={plan.items}
                onPick={handlePick}
              />
            ) : (
              <p className="memo-empty-text">{query.trim() ? '没有匹配的备忘录' : '暂无备忘录'}</p>
            )}
          </div>
          {activeMemo ? (
            <MemoEditor
              key={activeMemo.id}
              memo={activeMemo}
              footer={plan.footer}
              focus={focusId === activeMemo.id}
              onFocusDone={handleFocusDone}
              onSave={saveMemo}
              onDelete={deleteMemo}
            />
          ) : (
            emptyNode(() => createMemo())
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        width={920}
        centered
        rootClassName="memo-modal"
        title={
          <span className="memo-modal-title">
            <span className="memo-badge is-lg" aria-hidden="true">
              <FileTextOutlined />
            </span>
            <span>备忘录</span>
          </span>
        }
      >
        <div className="memo-window">
          <div className="memo-side">
            <div className="memo-side-head">
              <MemoSearch
                value={windowQuery}
                placeholder="搜索备忘录"
                ariaLabel="搜索备忘录"
                onChange={setWindowQuery}
              />
              <button
                type="button"
                className="memo-add"
                title="新建备忘录"
                aria-label="新建备忘录"
                onClick={() => createMemo()}
              >
                <PlusOutlined />
              </button>
            </div>
            {windowList.length ? (
              <MemoList
                items={windowList}
                activeId={activeMemo?.id}
                time
                preview={false}
                limit={999}
                onPick={(id) => setActiveId(id)}
              />
            ) : (
              <p className="memo-empty-text">{windowQuery.trim() ? '没有匹配的备忘录' : '暂无备忘录'}</p>
            )}
          </div>
          {activeMemo ? (
            <MemoEditor
              key={`window-${activeMemo.id}`}
              memo={activeMemo}
              footer
              modal
              focus={focusId === activeMemo.id}
              onFocusDone={handleFocusDone}
              onSave={saveMemo}
              onDelete={deleteMemo}
            />
          ) : (
            emptyNode(() => createMemo())
          )}
        </div>
      </Modal>
    </Widget>
  )
}