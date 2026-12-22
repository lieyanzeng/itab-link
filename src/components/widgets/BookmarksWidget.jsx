import { useMemo, useState } from 'react'
import { App, AutoComplete, Form, Input, Modal, Popconfirm } from 'antd'
import { CloseOutlined, PlusOutlined } from '@ant-design/icons'
import Widget from '../Widget'
import { useConfig } from '../../store/ConfigContext'
import { faviconUrl, letterGradient, normalizeUrl, siteLetter } from '../../utils/format'

export default function BookmarksWidget({ delay }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const [category, setCategory] = useState('全部')
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()

  const bookmarks = config.bookmarks || []
  const categories = useMemo(
    () => ['全部', ...Array.from(new Set(bookmarks.map((item) => item.category).filter(Boolean)))],
    [bookmarks],
  )
  const active = categories.includes(category) ? category : '全部'
  const list = active === '全部' ? bookmarks : bookmarks.filter((item) => item.category === active)

  const handleAdd = async () => {
    try {
      const values = await form.validateFields()
      const url = normalizeUrl(values.url)
      const name = (values.name || '').trim() || new URL(url).hostname.replace(/^www\./, '')
      update((current) => ({
        ...current,
        bookmarks: [
          ...current.bookmarks,
          {
            id: `bm-${Date.now().toString(36)}`,
            name,
            url,
            category: (values.category || '常用').trim() || '常用',
          },
        ],
      }))
      message.success(`已添加「${name}」`)
      form.resetFields()
      setOpen(false)
    } catch (error) {
      if (error?.errorFields) return
      message.error('网址格式不正确')
    }
  }

  const handleRemove = (id, name) => {
    update((current) => ({ ...current, bookmarks: current.bookmarks.filter((item) => item.id !== id) }))
    message.success(`已移除「${name}」`)
  }

  return (
    <Widget
      className="bookmarks-widget"
      title="网页收藏"
      delay={delay}
      extra={
        <>
          <span className="widget-count">
            {list.length} / {bookmarks.length}
          </span>
          <button type="button" className="widget-add" onClick={() => setOpen(true)} aria-label="添加收藏">
            <PlusOutlined />
          </button>
        </>
      }
    >
      <div className="chips">
        {categories.map((item) => (
          <button
            type="button"
            key={item}
            className={`chip ${active === item ? 'is-active' : ''}`}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="bm-grid">
        {list.map((item) => (
          <a className="bm-item" key={item.id} href={item.url} target="_self" rel="noreferrer">
            <span className="bm-icon">
              <img
                src={faviconUrl(item.url)}
                alt=""
                loading="lazy"
                onError={(event) => {
                  event.currentTarget.style.display = 'none'
                  const fallback = event.currentTarget.nextSibling
                  if (fallback) fallback.style.display = 'flex'
                }}
              />
              <span className="bm-letter" style={{ background: letterGradient(item.name) }}>
                {siteLetter(item.name, item.url)}
              </span>
            </span>
            <span className="bm-name">{item.name}</span>
            <Popconfirm
              title={`移除「${item.name}」？`}
              okText="移除"
              cancelText="取消"
              onConfirm={() => handleRemove(item.id, item.name)}
            >
              <button
                type="button"
                className="bm-del"
                aria-label="移除收藏"
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                }}
              >
                <CloseOutlined />
              </button>
            </Popconfirm>
          </a>
        ))}

      </div>

      <Modal
        title="添加网页收藏"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={handleAdd}
        okText="保存"
        cancelText="取消"
        width={420}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" preserve={false} requiredMark={false} className="bm-form">
          <Form.Item name="name" label="名称">
            <Input placeholder="例如：掘金（留空自动取域名）" maxLength={20} />
          </Form.Item>
          <Form.Item
            name="url"
            label="网址"
            rules={[{ required: true, message: '请输入网址' }]}
          >
            <Input placeholder="https://juejin.cn" autoFocus />
          </Form.Item>
          <Form.Item name="category" label="分类" initialValue={active === '全部' ? '常用' : active}>
            <AutoComplete
              options={categories.filter((item) => item !== '全部').map((item) => ({ value: item }))}
              placeholder="选择已有分类或直接输入新分类"
            />
          </Form.Item>
        </Form>
      </Modal>
    </Widget>
  )
}
