import { memo, useMemo, useRef, useState } from 'react'
import { Dropdown } from 'antd'
import { ClockCircleOutlined, FireOutlined, SearchOutlined } from '@ant-design/icons'
import { HOT_WORDS, SEARCH_ENGINES } from '../config/defaults'
import { useConfig } from '../store/ConfigContext'
import { looksLikeUrl, normalizeUrl } from '../utils/format'

function SearchBar() {
  const { config, update } = useConfig()
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef(null)

  const engine = SEARCH_ENGINES.find((item) => item.key === config.search.engine) || SEARCH_ENGINES[0]
  const history = config.search.history || []

  const suggestions = useMemo(() => {
    const keyword = value.trim()
    const fromHistory = history
      .filter((item) => !keyword || item.includes(keyword))
      .slice(0, 4)
      .map((text) => ({ type: 'history', text }))
    const fromHot = HOT_WORDS.filter((item) => !keyword || item.includes(keyword))
      .slice(0, keyword ? 4 : 6)
      .map((text) => ({ type: 'hot', text }))
    return [...fromHistory, ...fromHot].filter((item) => item.text !== keyword).slice(0, 8)
  }, [value, history])

  const showPanel = focused && suggestions.length > 0

  const switchEngine = (key) => update({ search: { ...config.search, engine: key } })

  const submit = (raw) => {
    const keyword = (raw ?? value).trim()
    if (!keyword) {
      inputRef.current?.focus()
      return
    }
    const nextHistory = [keyword, ...history.filter((item) => item !== keyword)].slice(0, 12)
    update({ search: { ...config.search, history: nextHistory } })

    const target = looksLikeUrl(keyword)
      ? normalizeUrl(keyword)
      : engine.url.includes('%s')
        ? engine.url.replace('%s', encodeURIComponent(keyword))
        : engine.url + encodeURIComponent(keyword)

    setFocused(false)
    window.location.href = target
  }

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' && suggestions.length) {
      event.preventDefault()
      setActiveIndex((index) => (index + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp' && suggestions.length) {
      event.preventDefault()
      setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      submit(activeIndex >= 0 ? suggestions[activeIndex].text : undefined)
    } else if (event.key === 'Escape') {
      setFocused(false)
      inputRef.current?.blur()
    }
  }

  const menuItems = SEARCH_ENGINES.map((item) => ({
    key: item.key,
    label: (
      <span className="engine-option">
        <span className="engine-short" style={{ background: item.color }}>
          {item.short}
        </span>
        {item.name}
        {item.key === engine.key && <span className="engine-check">当前</span>}
      </span>
    ),
  }))

  return (
    <div className="search-wrap">
      <div className={`search-box ${focused ? 'is-focused' : ''}`}>
        <Dropdown
          menu={{ items: menuItems, onClick: ({ key }) => switchEngine(key), selectedKeys: [engine.key] }}
          trigger={['click']}
          placement="bottomLeft"
        >
          <button type="button" className="engine-trigger" aria-label="切换搜索引擎">
            <span className="engine-badge" style={{ background: engine.color }}>
              {engine.short}
            </span>
            <span className="engine-name">{engine.name}</span>
          </button>
        </Dropdown>

        <input
          ref={inputRef}
          className="search-input"
          value={value}
          placeholder={`在 ${engine.name} 中搜索，或输入网址`}
          onChange={(event) => {
            setValue(event.target.value)
            setActiveIndex(-1)
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 140)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
        />

        {value ? (
          <button type="button" className="search-clear" onClick={() => { setValue(''); inputRef.current?.focus() }}>
            清除
          </button>
        ) : null}

        <button type="button" className="search-submit" onClick={() => submit()} aria-label="搜索">
          <SearchOutlined />
        </button>
      </div>

      {showPanel && (
        <div className="search-panel">
          {suggestions.map((item, index) => (
            <button
              type="button"
              key={`${item.type}-${item.text}`}
              className={`suggest-item ${index === activeIndex ? 'is-active' : ''}`}
              onMouseDown={(event) => {
                event.preventDefault()
                submit(item.text)
              }}
              onMouseEnter={() => setActiveIndex(index)}
            >
              <span className="suggest-icon">
                {item.type === 'history' ? <ClockCircleOutlined /> : <FireOutlined />}
              </span>
              <span className="suggest-text">{item.text}</span>
              <span className="suggest-tag">{item.type === 'history' ? '历史' : '热词'}</span>
            </button>
          ))}
        </div>
      )}

      <div className="engine-row">
        {SEARCH_ENGINES.slice(0, 6).map((item) => (
          <button
            type="button"
            key={item.key}
            className={`engine-pill ${item.key === engine.key ? 'is-active' : ''}`}
            onClick={() => switchEngine(item.key)}
          >
            <span className="engine-dot" style={{ background: item.color }} />
            {item.name}
          </button>
        ))}
      </div>
    </div>
  )
}

export default memo(SearchBar)
