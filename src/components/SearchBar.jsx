import { memo, useMemo, useRef, useState } from 'react'
import { Dropdown } from 'antd'
import { Clock, Flame, Plus, Search } from 'lucide-react'
import { HOT_WORDS, resolveSearchBar } from '../config/defaults'
import { useConfig } from '../store/ConfigContext'
import { looksLikeUrl, normalizeUrl } from '../utils/format'
import { buildSearchUrl, getAllEngines, isBuiltinEngine, resolveEngine } from '../utils/searchEngines'

const ENGINE_MANAGE_KEY = '__manage_search_engine__'

function SearchBar({ onOpenSettings }) {
  const { config, patchConfig } = useConfig()
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const [engineOpen, setEngineOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef(null)

  const engines = useMemo(() => getAllEngines(config.search.customEngines), [config.search.customEngines])
  const engine = resolveEngine(engines, config.search.engine)
  const bar = resolveSearchBar(config.search)
  const history = bar.showHistory ? config.search.history || [] : []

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

  const switchEngine = (key) => patchConfig({ search: { engine: key } })

  const submit = (raw) => {
    const keyword = (raw ?? value).trim()
    if (!keyword) {
      inputRef.current?.focus()
      return
    }
    if (bar.showHistory) {
      const nextHistory = [keyword, ...history.filter((item) => item !== keyword)].slice(0, 12)
      patchConfig({ search: { history: nextHistory } })
    }

    const target = looksLikeUrl(keyword) ? normalizeUrl(keyword) : buildSearchUrl(engine, keyword)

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

  const menuItems = [
    ...engines.map((item) => ({
      key: item.key,
      label: (
        <span className="engine-option">
          <span className="engine-short" style={{ background: item.color }}>
            {item.short}
          </span>
          {item.name}
          {!isBuiltinEngine(item.key) && <span className="engine-custom-tag">自定义</span>}
          {item.key === engine.key && <span className="engine-check">当前</span>}
        </span>
      ),
    })),
    { type: 'divider' },
    {
      key: ENGINE_MANAGE_KEY,
      label: (
        <span className="engine-manage">
          <Plus />
          添加 / 管理搜索引擎
        </span>
      ),
    },
  ]

  return (
    <div className="search-wrap">
      <div
        className={`search-box ${focused ? 'is-focused' : ''}`}
        style={{
          '--sb-height': `${bar.height}px`,
          '--sb-radius': `${bar.radius}px`,
          '--sb-opacity': bar.opacity,
        }}
      >
        <Dropdown
          open={engineOpen}
          onOpenChange={setEngineOpen}
          menu={{
            items: menuItems,
            onClick: ({ key }) => {
              setEngineOpen(false)
              if (key === ENGINE_MANAGE_KEY) onOpenSettings?.('search')
              else switchEngine(key)
            },
            selectedKeys: [engine.key],
          }}
          trigger={['click']}
          placement="bottomLeft"
        >
          <button type="button" className="engine-trigger" aria-label="切换搜索引擎">
            {/* 以引擎 key 重挂载：切换时徽标与名称重播轻弹滑入动画 */}
            <span className="engine-badge" key={`badge-${engine.key}`} style={{ background: engine.color }}>
              {engine.short}
            </span>
            <span className="engine-name" key={`name-${engine.key}`}>
              {engine.name}
            </span>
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
          <Search />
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
                {item.type === 'history' ? <Clock /> : <Flame />}
              </span>
              <span className="suggest-text">{item.text}</span>
              <span className="suggest-tag">{item.type === 'history' ? '历史' : '热词'}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default memo(SearchBar)
