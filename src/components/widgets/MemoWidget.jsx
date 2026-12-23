import { useEffect, useMemo, useRef, useState } from 'react'
import { App, Input, Modal, Popconfirm } from 'antd'
import {
  DeleteOutlined,
  ExpandAltOutlined,
  FileTextOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'

/**
 * 布局 → 内容计划：
 * 1x1 只留最新一条标题；2x1 单行摘要；1x2 / 2x2 / 2x3 只展示列表（点击进窗口编辑）；
 * 4x2 / 4x3 紧凑双栏（收起搜索与底部时间戳）；6x3 完整双栏（搜索、时间、时间戳）；
 * 旧配置的「通栏一行」（cols 12 / rows 1）保留完整双栏并补充列表摘要。
 */
function memoPlan(size) {
  const cols = size?.cols ?? 4
  const rows = size?.rows ?? 3
  const base = {
    view: 'split',
    title: true,
    search: true,
    add: true,
    time: true,
    preview: false,
    footer: true,
    expand: true,
    count: true,
    items: 99,
  }
  /** 旧配置的「通栏一行」（cols 12 / rows 1）实际宽度充足，直接展示完整双栏 */
  if (rows <= 1 && cols >= 5) return { ...base, preview: true }
  if (cols <= 1 && rows <= 1) {
    return { ...base, view: 'tile', title: false, search: false, add: false, time: false, footer: false, expand: false, count: false, items: 1 }
  }
  if (rows <= 1) {
    return { ...base, view: 'bar', title: false, search: false, add: false, time: false, footer: false, expand: false, count: false, items: 1 }
  }
  if (cols <= 1) {
    return { ...base, view: 'list', title: false, search: false, add: false, time: false, footer: false, expand: false, count: false, items: 3 }
  }
  if (cols <= 2 && rows <= 2) {
    return { ...base, view: 'list', title: true, search: false, add: true, time: false, footer: false, expand: false, count: false, items: 4 }
  }
  if (cols <= 2) {
    return { ...base, view: 'list', title: true, search: true, add: true, time: true, footer: false, expand: false, count: false, items: 5 }
  }
  if (rows <= 2) {
    return { ...base, view: 'split', search: false, time: false, footer: false, expand: true, count: false, items: 3 }
  }
  if (cols <= 4) {
    return { ...base, view: 'split', search: false, time: false, footer: false, expand: true, count: false, items: 8 }
  }
  return base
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
        <Input
          ref={titleRef}
          className="memo-title-input"
          variant="borderless"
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
      <Input.TextArea
        className="memo-content-input"
        variant="borderless"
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
            <Input
              className="memo-search"
              value={query}
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索"
              aria-label="搜索备忘录"
              onChange={(event) => setQuery(event.target.value)}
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
                <Input
                  className="memo-search"
                  value={query}
                  allowClear
                  prefix={<SearchOutlined />}
                  placeholder="搜索"
                  aria-label="搜索备忘录"
                  onChange={(event) => setQuery(event.target.value)}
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
              <Input
                className="memo-search"
                value={windowQuery}
                allowClear
                prefix={<SearchOutlined />}
                placeholder="搜索备忘录"
                aria-label="搜索备忘录"
                onChange={(event) => setWindowQuery(event.target.value)}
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