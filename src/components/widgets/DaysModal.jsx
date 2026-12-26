import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { App, Modal, Switch } from 'antd'
import {
  AimOutlined,
  AppstoreOutlined,
  CalendarOutlined,
  CloseOutlined,
  ContainerOutlined,
  DeleteOutlined,
  EditOutlined,
  FlagOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  GiftOutlined,
  HeartOutlined,
  HomeOutlined,
  MoreOutlined,
  PlusOutlined,
  RightOutlined,
} from '@ant-design/icons'
import { useConfig } from '../../store/ConfigContext'
import { DAY_CATEGORIES, DAY_REPEATS, DAY_UNITS } from '../../config/days'
import {
  computeEvent,
  eventVerb,
  findCategory,
  readEvents,
  repeatLabel,
  unitValue,
} from './daysShared'
import '@/styles/DaysModal.css'

/** 分类图标键 → antd 图标组件 */
const CATEGORY_ICONS = {
  heart: HeartOutlined,
  gift: GiftOutlined,
  home: HomeOutlined,
  work: ContainerOutlined,
  target: AimOutlined,
  flag: FlagOutlined,
}

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'upcoming', label: '即将到来' },
  { key: 'past', label: '已过去' },
]

/** 弹窗列表与详情共用的深色渐变底（模拟参考图里的星空月球背景） */
const CARD_BACKDROP = 'radial-gradient(58% 85% at 58% 46%, rgba(104, 146, 196, 0.55) 0%, rgba(30, 52, 82, 0.35) 42%, rgba(7, 12, 20, 0) 72%), linear-gradient(135deg, #0b1220 0%, #16263d 52%, #080d16 100%)'

export default function DaysModal({ open, onClose }) {
  const { config, patchConfig } = useConfig()
  const { message, modal } = App.useApp()
  const [category, setCategory] = useState('all')
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState('')
  const [unit, setUnit] = useState('day')
  /** null 关闭表单；{ mode: 'new' } 新建；{ mode: 'edit', id } 编辑 */
  const [editing, setEditing] = useState(null)
  const [wide, setWide] = useState(false)
  const [today, setToday] = useState(() => dayjs().startOf('day'))

  useEffect(() => {
    if (!open) return
    setToday(dayjs().startOf('day'))
    setCategory('all')
    setFilter('all')
    setUnit('day')
    setEditing(null)
    const list = readEvents(config)
    const first = list.find((item) => item.pinned) || list[0]
    setSelectedId(first?.id || '')
  }, [open])

  const events = useMemo(() => readEvents(config), [config])
  const items = useMemo(() => events.map((event) => computeEvent(event, today)), [events, today])

  const categoryCount = useMemo(() => {
    const counts = { all: events.length }
    DAY_CATEGORIES.forEach((item) => {
      counts[item.key] = events.filter((event) => event.category === item.key).length
    })
    return counts
  }, [events])

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        if (category !== 'all' && item.event.category !== category) return false
        if (filter === 'upcoming') return item.kind !== 'past'
        if (filter === 'past') return item.kind === 'past'
        return true
      }),
    [items, category, filter],
  )
  const featured = filtered.filter((item) => item.event.pinned)
  const list = filtered.filter((item) => !item.event.pinned)
  const selected = items.find((item) => item.event.id === selectedId) || null

  const saveEvents = (next) => patchConfig({ days: { events: next } })

  const updateEvent = (id, patch) => {
    saveEvents(events.map((event) => (event.id === id ? { ...event, ...patch } : event)))
  }

  const changePinned = (event, checked) => {
    updateEvent(event.id, { pinned: checked })
    message.success(checked ? `已置顶「${event.title}」` : `已取消置顶「${event.title}」`)
  }

  const changeSolo = (event, checked) => {
    updateEvent(event.id, { solo: checked })
    message.success(checked ? `已为「${event.title}」生成独立组件` : `已取消「${event.title}」的独立组件`)
  }

  const startNew = () => {
    setEditing({
      mode: 'new',
      draft: {
        title: '',
        date: today.format('YYYY-MM-DD'),
        category: category === 'all' ? '纪念日' : category,
        repeat: 'none',
        pinned: false,
        solo: false,
      },
    })
  }

  const startEdit = (item) => {
    const { event } = item
    setEditing({
      mode: 'edit',
      id: event.id,
      draft: {
        title: event.title || '',
        date: event.date || today.format('YYYY-MM-DD'),
        category: event.category || '其他',
        repeat: event.repeat || 'none',
        pinned: Boolean(event.pinned),
        solo: Boolean(event.solo),
      },
    })
  }

  const changeDraft = (patch) => {
    setEditing((prev) => (prev ? { ...prev, draft: { ...prev.draft, ...patch } } : prev))
  }

  const saveDraft = (event) => {
    event.preventDefault()
    if (!editing) return
    const { draft, mode, id } = editing
    const title = draft.title.trim()
    if (!title) {
      message.warning('请输入标题')
      return
    }
    if (!draft.date || !dayjs(draft.date).isValid()) {
      message.warning('请选择目标日')
      return
    }
    const nextEvent = { ...draft, title }
    if (mode === 'new') {
      const created = { id: `day-${Date.now().toString(36)}`, ...nextEvent }
      saveEvents([...events, created])
      setSelectedId(created.id)
      message.success(`已添加「${title}」`)
    } else {
      saveEvents(events.map((item) => (item.id === id ? { ...item, ...nextEvent, id } : item)))
      setSelectedId(id)
      message.success(`已更新「${title}」`)
    }
    setEditing(null)
  }

  const removeEvent = (event) => {
    modal.confirm({
      title: '删除倒数日',
      content: `确定删除「${event.title}」吗？`,
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => {
        const next = events.filter((item) => item.id !== event.id)
        saveEvents(next)
        if (selectedId === event.id) setSelectedId(next[0]?.id || '')
        setEditing(null)
        message.success(`已删除「${event.title}」`)
      },
    })
  }

  const renderRow = (item) => {
    const cat = findCategory(item.event.category)
    const Icon = CATEGORY_ICONS[cat.icon] || FlagOutlined
    return (
      <button
        type="button"
        key={item.event.id}
        className={`dm-row${selectedId === item.event.id ? ' is-active' : ''}`}
        onClick={() => {
          setSelectedId(item.event.id)
          setEditing(null)
        }}
      >
        <span className="dm-row-icon" style={{ color: cat.color, background: cat.soft }}>
          <Icon />
        </span>
        <span className="dm-row-info">
          <strong>{item.event.title}</strong>
          <small>{item.dateText}</small>
        </span>
        <span className={`dm-row-days is-${item.kind}`}>
          {eventVerb(item.kind)}
          <b>{item.days}</b>天
        </span>
        <RightOutlined className="dm-row-arrow" />
      </button>
    )
  }

  const renderHero = (item) => (
    <button
      type="button"
      key={item.event.id}
      className="dm-hero"
      style={{ backgroundImage: CARD_BACKDROP }}
      onClick={() => {
        setSelectedId(item.event.id)
        setEditing(null)
      }}
    >
      <span className="dm-hero-label">
        {item.event.title}
        <em>{eventVerb(item.kind)}</em>
      </span>
      <span className="dm-hero-value">
        {item.days}
        <small>天</small>
      </span>
      <span className="dm-hero-date">{item.dateText}</span>
    </button>
  )

  const renderDetail = (item) => {
    const { event } = item
    const unitItem = DAY_UNITS.find((entry) => entry.value === unit) || DAY_UNITS[0]
    return (
      <>
        <div className="dm-detail-hero" style={{ backgroundImage: CARD_BACKDROP }} />
        <div className="dm-detail-body">
          <div className="dm-detail-title">
            {event.title}
            <em>{eventVerb(item.kind)}</em>
          </div>
          <div className="dm-detail-value">
            {unitValue(item, unit, today)}
            <small>{unitItem.label}</small>
          </div>
          <div className="dm-detail-date">{item.dateText}</div>

          <div className="dm-seg" role="tablist" aria-label="时间单位">
            {DAY_UNITS.map((entry) => (
              <button
                type="button"
                key={entry.value}
                role="tab"
                aria-selected={unit === entry.value}
                className={`dm-seg-btn${unit === entry.value ? ' is-active' : ''}`}
                onClick={() => setUnit(entry.value)}
              >
                {entry.label}
              </button>
            ))}
          </div>

          <dl className="dm-meta">
            <div>
              <dt>目标日</dt>
              <dd>{item.dateText}</dd>
            </div>
            <div>
              <dt>重复</dt>
              <dd>{repeatLabel(event.repeat)}</dd>
            </div>
            <div>
              <dt>置顶</dt>
              <dd>
                <Switch
                  size="small"
                  checked={Boolean(event.pinned)}
                  onChange={(checked) => changePinned(event, checked)}
                />
              </dd>
            </div>
            <div>
              <dt>此事件生成独立组件</dt>
              <dd>
                <Switch
                  size="small"
                  checked={Boolean(event.solo)}
                  onChange={(checked) => changeSolo(event, checked)}
                />
              </dd>
            </div>
          </dl>
        </div>
        <div className="dm-detail-foot">
          <button type="button" className="dm-btn-edit" onClick={() => startEdit(item)}>
            <EditOutlined />
            <span>编辑</span>
          </button>
          <button type="button" className="dm-btn-del" aria-label="删除" onClick={() => removeEvent(event)}>
            <DeleteOutlined />
          </button>
        </div>
      </>
    )
  }

  const renderForm = () => {
    const { draft, mode } = editing
    return (
      <form className="dm-form" onSubmit={saveDraft}>
        <div className="dm-form-head">{mode === 'new' ? '新建倒数日' : '编辑倒数日'}</div>
        <label className="dm-field">
          <span>标题</span>
          <input
            name="day-title"
            value={draft.title}
            maxLength={20}
            placeholder="例如：妈妈的生日"
            onChange={(event) => changeDraft({ title: event.target.value })}
          />
        </label>
        <label className="dm-field">
          <span>目标日</span>
          <input
            name="day-date"
            type="date"
            value={draft.date}
            onChange={(event) => changeDraft({ date: event.target.value })}
          />
        </label>
        <label className="dm-field">
          <span>分类</span>
          <select
            name="day-category"
            value={draft.category}
            onChange={(event) => changeDraft({ category: event.target.value })}
          >
            {DAY_CATEGORIES.map((item) => (
              <option key={item.key} value={item.key}>
                {item.key}
              </option>
            ))}
          </select>
        </label>
        <label className="dm-field">
          <span>重复</span>
          <select
            name="day-repeat"
            value={draft.repeat}
            onChange={(event) => changeDraft({ repeat: event.target.value })}
          >
            {DAY_REPEATS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <div className="dm-field-row">
          <span>置顶</span>
          <Switch size="small" checked={draft.pinned} onChange={(checked) => changeDraft({ pinned: checked })} />
        </div>
        <div className="dm-field-row">
          <span>此事件生成独立组件</span>
          <Switch size="small" checked={draft.solo} onChange={(checked) => changeDraft({ solo: checked })} />
        </div>
        <div className="dm-form-actions">
          <button type="submit" className="dm-btn-save">
            保存
          </button>
          <button type="button" className="dm-btn-cancel" onClick={() => setEditing(null)}>
            取消
          </button>
        </div>
      </form>
    )
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={wide ? 1280 : 1060}
      rootClassName="days-modal"
      styles={{ body: { padding: 0 } }}
    >
      <div className="dm" onDragStart={(event) => event.stopPropagation()}>
        <header className="dm-head">
          <div className="dm-head-title">
            <span className="dm-logo">
              <CalendarOutlined />
            </span>
            <span>倒数日</span>
          </div>
          <div className="dm-head-actions">
            <button
              type="button"
              className="dm-win-btn"
              aria-label={wide ? '还原窗口' : '放大窗口'}
              title={wide ? '还原窗口' : '放大窗口'}
              onClick={() => setWide((value) => !value)}
            >
              {wide ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
            </button>
            <button type="button" className="dm-win-btn" aria-label="关闭弹窗" title="关闭" onClick={onClose}>
              <CloseOutlined />
            </button>
          </div>
        </header>

        <div className="dm-body">
          <aside className="dm-side">
            <nav className="dm-cats" aria-label="分类">
              <button
                type="button"
                className={`dm-cat${category === 'all' ? ' is-active' : ''}`}
                onClick={() => setCategory('all')}
              >
                <span className="dm-cat-icon is-all">
                  <AppstoreOutlined />
                </span>
                <span className="dm-cat-name">全部分类</span>
                <em>{categoryCount.all}</em>
              </button>
              {DAY_CATEGORIES.map((item) => {
                const Icon = CATEGORY_ICONS[item.icon] || FlagOutlined
                return (
                  <button
                    type="button"
                    key={item.key}
                    className={`dm-cat${category === item.key ? ' is-active' : ''}`}
                    onClick={() => setCategory(item.key)}
                  >
                    <span className="dm-cat-icon" style={{ color: item.color }}>
                      <Icon />
                    </span>
                    <span className="dm-cat-name">{item.key}</span>
                    <em>{categoryCount[item.key] || 0}</em>
                  </button>
                )
              })}
            </nav>
            <button type="button" className="dm-more" aria-label="更多" title="更多">
              <MoreOutlined />
            </button>
          </aside>

          <section className="dm-main">
            <div className="dm-toolbar">
              <div className="dm-tabs" role="tablist" aria-label="事件筛选">
                {FILTERS.map((item) => (
                  <button
                    type="button"
                    key={item.key}
                    role="tab"
                    aria-selected={filter === item.key}
                    className={`dm-tab${filter === item.key ? ' is-active' : ''}`}
                    onClick={() => setFilter(item.key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button type="button" className="dm-new" onClick={startNew}>
                <PlusOutlined />
                <span>新建 倒数日</span>
              </button>
            </div>

            <div className="dm-scroll">
              {featured.map(renderHero)}
              {list.map(renderRow)}
              {!featured.length && !list.length && (
                <div className="dm-empty">
                  <p>当前分类下暂无倒数日</p>
                  <button type="button" className="dm-empty-btn" onClick={startNew}>
                    新建一个
                  </button>
                </div>
              )}
            </div>
          </section>

          <aside className="dm-detail">
            {editing ? renderForm() : selected ? renderDetail(selected) : (
              <div className="dm-detail-empty">选择或新建一个倒数日查看详情</div>
            )}
          </aside>
        </div>
      </div>
    </Modal>
  )
}
