import { useEffect, useMemo, useState } from 'react'
import { Modal } from 'antd'
import {
  AimOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  CompressOutlined,
  DeleteOutlined,
  ExpandOutlined,
  PlusOutlined,
  ReloadOutlined,
  RightOutlined,
  SearchOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import WeatherIcon from './WeatherIcon'
import { searchPlaces } from '../services/weather'
import '@/styles/WeatherDetailModal.css'

const HOUR_WIDTH = 52
const PLOT_HEIGHT = 104
const PLOT_TOP = 44
const PLOT_BOTTOM = 96

const MODES = [
  { key: 'weather', label: '天气状况' },
  { key: 'rain', label: '降水量' },
  { key: 'wind', label: '风速' },
]

/** 夜间缺少对应天气类型时，把晴天 / 多云图标换成月亮版本 */
function displayIcon(icon, isDay) {
  if (isDay) return icon
  if (icon === 'sun') return 'night'
  if (icon === 'partly') return 'partly-night'
  return icon
}

function formatPublished(iso) {
  const date = iso ? new Date(iso) : new Date()
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value) => String(value).padStart(2, '0')
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 拼接「省份 · 城市」；直辖市等省市同名时只显示一次（如「北京市」） */
function formatPlace(data, fallback) {
  if (!data) return fallback
  const region = data.live ? data.region : ''
  const city = data.city || ''
  if (!region || !city) return region || city
  if (region === city) return city
  if (region.includes(city)) return region
  if (city.includes(region)) return city
  return `${region} · ${city}`
}

/** 侧栏城市卡片标题：定位城市标注「我的位置」，普通城市附带省份（省市同名时省略） */
function formatCityTitle(item) {
  if (item.located) return `我的位置${item.city ? ` · ${item.city}` : ''}`
  const region = item.region || ''
  const sameRegion = !region || region === item.city || region.includes(item.city) || item.city.includes(region)
  return `${item.city}${sameRegion ? '' : ` · ${region}`}`
}

/** 判断两个城市条目是否相同（用于搜索结果去重） */
function isSamePlace(a, b) {
  if (!a || !b) return false
  const nameA = String(a.city || a.name || '').trim()
  const nameB = String(b.city || b.name || '').trim()
  if (!nameA || nameA !== nameB) return false
  const regA = String(a.region || '').trim()
  const regB = String(b.region || '').trim()
  return !regA || !regB || regA === regB || regA.includes(regB) || regB.includes(regA)
}

function LeafGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 4C11 4 5 9 4 17c0 1 .4 2 1 3 7-1 14-4 15-16z" />
      <path d="M5 20c2-5 5-8 10-10" />
    </svg>
  )
}

function ModeGlyph({ type, size = 22 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  if (type === 'rain') {
    return (
      <svg {...common}>
        <path d="M12 3.5c3.2 4 5.2 6.6 5.2 9.3a5.2 5.2 0 1 1-10.4 0c0-2.7 2-5.3 5.2-9.3z" />
      </svg>
    )
  }
  if (type === 'wind') {
    return (
      <svg {...common}>
        <path d="M3 8h10.5a2.5 2.5 0 1 0-2.4-3.2" />
        <path d="M3 12h15a2.5 2.5 0 1 1-2.4 3.2" />
        <path d="M3 16h7.5" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M7.5 17.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.5 1.2 3.6 3.6 0 0 1-.6 6.8z" />
    </svg>
  )
}

/**
 * 天气详情弹窗：参考天气 App 的蓝底毛玻璃卡片。
 * 支持右侧天气列表：保存多个城市、搜索添加、定位当前城市、切换与删除。
 * 纯展示弹窗（搜索与列表交互由父组件写回配置），固定蓝白配色，不受页面深浅主题影响。
 */
export default function WeatherDetailModal({
  open,
  data,
  loading,
  locating,
  city,
  cities = [],
  activeId = '',
  summaries = {},
  onClose,
  onSearchCity,
  onAddCity,
  onSelectCity,
  onRemoveCity,
  onLocate,
  onRefresh,
}) {
  const [modeKey, setModeKey] = useState('weather')
  const [draft, setDraft] = useState('')
  const [maximized, setMaximized] = useState(false)
  const [showList, setShowList] = useState(true)
  const [listQuery, setListQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [suggestLoading, setSuggestLoading] = useState(false)
  const [suggestError, setSuggestError] = useState('')

  useEffect(() => {
    if (!open) return
    setDraft('')
    setModeKey('weather')
    setMaximized(false)
    setShowList(true)
    setListQuery('')
    setSuggestions([])
    setSuggestLoading(false)
    setSuggestError('')
  }, [open])

  /** 天气列表搜索：输入停顿后请求城市候选，用于添加新城市 */
  useEffect(() => {
    if (!open) return undefined
    const keyword = listQuery.trim()
    if (!keyword) {
      setSuggestions([])
      setSuggestLoading(false)
      setSuggestError('')
      return undefined
    }
    let alive = true
    setSuggestLoading(true)
    setSuggestError('')
    const timer = window.setTimeout(() => {
      searchPlaces(keyword, 6)
        .then((list) => {
          if (!alive) return
          setSuggestions(list)
          setSuggestLoading(false)
        })
        .catch(() => {
          if (!alive) return
          setSuggestions([])
          setSuggestError('搜索暂不可用，按回车重试')
          setSuggestLoading(false)
        })
    }, 320)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [listQuery, open])

  const today = data?.days?.[0]
  const hourly = data?.hourly || []
  const days = data?.days || []

  /** 当前折线指标：天气模式看温度、降水模式看降水量、风模式看风速 */
  const metric = useMemo(() => {
    if (modeKey === 'rain') {
      return { values: hourly.map((item) => item.precip ?? 0), format: (value) => `${Number(value).toFixed(1)}mm` }
    }
    if (modeKey === 'wind') {
      return { values: hourly.map((item) => item.windSpeed ?? 0), format: (value) => `${Math.round(value)}km/h` }
    }
    return { values: hourly.map((item) => item.temp ?? 0), format: (value) => `${Math.round(value)}°` }
  }, [hourly, modeKey])

  /** 把数值序列映射到折线图坐标（固定列宽，容器横向滚动） */
  const chart = useMemo(() => {
    const { values } = metric
    if (!values.length) return { xs: [], ys: [], points: '' }
    const min = Math.min(...values)
    const max = Math.max(...values)
    const span = max - min
    const xs = values.map((_, index) => index * HOUR_WIDTH + HOUR_WIDTH / 2)
    const ys = values.map((value) => {
      if (span === 0) return (PLOT_TOP + PLOT_BOTTOM) / 2
      return PLOT_BOTTOM - ((value - min) / span) * (PLOT_BOTTOM - PLOT_TOP)
    })
    return { xs, ys, points: xs.map((x, index) => `${x},${ys[index].toFixed(1)}`).join(' ') }
  }, [metric])

  const keyword = listQuery.trim()
  const filteredCities = useMemo(() => {
    if (!keyword) return cities
    const lower = keyword.toLowerCase()
    return cities.filter((item) =>
      `${item.city} ${item.region || ''} ${item.located ? '我的位置' : ''}`.toLowerCase().includes(lower),
    )
  }, [cities, keyword])

  const suggestionList = useMemo(() => {
    if (!keyword) return []
    return suggestions.filter((place) => !cities.some((item) => isSamePlace(item, place)))
  }, [cities, keyword, suggestions])

  const showSuggestBox = Boolean(keyword) && (suggestLoading || Boolean(suggestError) || suggestionList.length > 0)

  const collapseOnNarrow = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches) setShowList(false)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const next = draft.trim()
    if (!next) return
    const ok = await onSearchCity?.(next)
    if (ok !== false) setDraft('')
  }

  const handleListSubmit = async (event) => {
    event.preventDefault()
    const next = listQuery.trim()
    if (!next) return
    if (suggestionList.length) {
      handlePickSuggestion(suggestionList[0])
      return
    }
    if (filteredCities.length) {
      handleSelectCity(filteredCities[0].id)
      setListQuery('')
      return
    }
    if (suggestLoading) return
    const ok = await onSearchCity?.(next)
    if (ok !== false) {
      setListQuery('')
      collapseOnNarrow()
    }
  }

  const handlePickSuggestion = (place) => {
    onAddCity?.(place)
    setListQuery('')
    setSuggestions([])
    collapseOnNarrow()
  }

  const handleSelectCity = (id) => {
    onSelectCity?.(id)
    collapseOnNarrow()
  }

  /** 弹窗头部滚动时也转发给内容滚动区，保证滚轮只在弹窗内部生效 */
  const handleModalWheel = (event) => {
    if (event.ctrlKey || !event.deltaY) return
    if (event.target instanceof Element && event.target.closest('.wd-cities')) return
    const scroller = event.currentTarget.querySelector('.wd-scroll')
    if (!scroller || scroller.contains(event.target)) return
    if (scroller.scrollHeight <= scroller.clientHeight + 1) return
    scroller.scrollTop += event.deltaY
  }

  const place = formatPlace(data, city)

  const metrics = data
    ? [
        { label: '温度', value: `${today?.min ?? '--'}°~${today?.max ?? '--'}°` },
        { label: '湿度', value: `${data.humidity ?? '--'}%` },
        { label: '气压', value: `${data.pressure ?? '--'}hPa` },
        { label: '降水', value: `${data.precipitation ?? 0}mm` },
        { label: '日出', value: data.sunrise || '--:--' },
        { label: '日落', value: data.sunset || '--:--' },
      ]
    : []

  const renderWindowButtons = () => (
    <>
      <button
        type="button"
        className="wd-icon-btn"
        onClick={() => setMaximized((value) => !value)}
        aria-label={maximized ? '还原弹窗' : '最大化弹窗'}
        title={maximized ? '还原' : '最大化'}
      >
        {maximized ? <CompressOutlined /> : <ExpandOutlined />}
      </button>
      <button type="button" className="wd-icon-btn is-close" onClick={onClose} aria-label="关闭天气详情" title="关闭">
        <CloseOutlined />
      </button>
    </>
  )

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={maximized ? 'min(1440px, calc(100vw - 48px))' : 1040}
      rootClassName="weather-detail-modal"
      styles={{ body: { padding: 0 } }}
    >
      <div className={`wd${showList ? ' has-list' : ''}`} onWheel={handleModalWheel}>
        <div className="wd-main">
          <header className="wd-head">
            <div className="wd-head-info">
              <span className="wd-place">{place}</span>
              {data?.text && <span className="wd-cond">{data.text}</span>}
              <span className="wd-published">发布于:{formatPublished(data?.updatedAt)}</span>
              {!loading && data && !data.live && <span className="wd-demo-tag">演示数据</span>}
              {loading && data && <span className="wd-updating">更新中…</span>}
            </div>
            <div className="wd-head-actions">
              <form className="wd-search" onSubmit={handleSubmit}>
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="输入城市、乡镇"
                  aria-label="搜索城市"
                />
                <button
                  type="button"
                  className={`wd-locate${locating ? ' is-busy' : ''}`}
                  onClick={onLocate}
                  disabled={locating}
                  aria-label="定位当前城市"
                  title="定位当前城市"
                >
                  <AimOutlined spin={locating} />
                </button>
                <button type="submit" aria-label="搜索城市" title="搜索城市">
                  <SearchOutlined />
                </button>
              </form>
              <button
                type="button"
                className={`wd-icon-btn wd-list-btn${showList ? ' is-active' : ''}`}
                onClick={() => setShowList((value) => !value)}
                aria-label={showList ? '收起天气列表' : '展开天气列表'}
                aria-expanded={showList}
                title={showList ? '收起天气列表' : '天气列表'}
              >
                <UnorderedListOutlined />
              </button>
              {!showList && renderWindowButtons()}
            </div>
          </header>

          {!data ? (
            <div className="wd-loading">
              <span className="wd-spinner" />
              <span>正在加载天气…</span>
            </div>
          ) : (
            <div className="wd-scroll">
              <section className="wd-now">
                <div className="wd-now-main">
                  <div className="wd-now-temp">
                    {data.temp}
                    <span>°</span>
                  </div>
                  <div className="wd-now-side">
                    {data.air && (
                      <div className="wd-air">
                        <LeafGlyph />
                        <strong>{data.air.text}</strong>
                        <span>/{data.air.aqi}</span>
                      </div>
                    )}
                    <div className="wd-now-text">
                      <WeatherIcon type={displayIcon(data.icon, data.isDay)} size={22} />
                      <span>{data.text}</span>
                      {data.windText && (
                        <>
                          <i className="wd-now-divider" />
                          <span>{data.windText}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {data.air?.advice && <p className="wd-advice">{data.air.advice}</p>}

                <div className="wd-metrics">
                  {metrics.map((item) => (
                    <div className="wd-metric" key={item.label}>
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                  ))}
                </div>
              </section>

              <section className="wd-panel">
                <div className="wd-panel-head">
                  <span className="wd-panel-title">
                    <ClockCircleOutlined /> 天气状况
                  </span>
                  <div className="wd-modes" role="tablist" aria-label="逐小时指标">
                    {MODES.map((mode) => (
                      <button
                        type="button"
                        key={mode.key}
                        role="tab"
                        aria-selected={modeKey === mode.key}
                        className={`wd-mode ${modeKey === mode.key ? 'is-active' : ''}`}
                        onClick={() => setModeKey(mode.key)}
                        title={mode.label}
                        aria-label={mode.label}
                      >
                        <ModeGlyph type={mode.key} size={16} />
                      </button>
                    ))}
                  </div>
                </div>

                {hourly.length > 0 ? (
                  <div className="wd-hours-scroll">
                    <div className="wd-hours-track" style={{ width: `${hourly.length * HOUR_WIDTH}px` }}>
                      <div className="wd-hours-times">
                        {hourly.map((item, index) => (
                          <span className="wd-hour-cell" key={`time-${index}`}>
                            {item.hourLabel}
                          </span>
                        ))}
                      </div>
                      <div className="wd-hours-icons">
                        {hourly.map((item, index) => (
                          <span className="wd-hour-cell" key={`icon-${index}`}>
                            {modeKey === 'weather' ? (
                              <WeatherIcon type={displayIcon(item.icon, item.isDay)} size={28} />
                            ) : (
                              <ModeGlyph type={modeKey} size={22} />
                            )}
                          </span>
                        ))}
                      </div>
                      <div className="wd-hours-plot" style={{ height: `${PLOT_HEIGHT}px` }}>
                        <svg width={hourly.length * HOUR_WIDTH} height={PLOT_HEIGHT} aria-hidden="true">
                          <polyline
                            points={chart.points}
                            fill="none"
                            stroke="rgba(255, 255, 255, 0.85)"
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />
                          {chart.ys.map((y, index) => (
                            <circle key={index} cx={chart.xs[index]} cy={y} r="2.6" fill="#ffffff" />
                          ))}
                        </svg>
                        {metric.values.map((value, index) => (
                          <span
                            key={index}
                            className="wd-hour-value"
                            style={{ left: `${chart.xs[index]}px`, top: `${chart.ys[index]}px` }}
                          >
                            {metric.format(value)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="wd-empty">暂无逐小时天气数据</p>
                )}
              </section>

              <section className="wd-panel">
                <div className="wd-panel-head">
                  <span className="wd-panel-title">
                    <CalendarOutlined /> 7日天气预报
                  </span>
                </div>
                <div className="wd-days">
                  {days.map((day, index) => (
                    <div className={`wd-day ${index === 0 ? 'is-today' : ''}`} key={day.date || day.label}>
                      <span className="wd-day-name">{day.label}</span>
                      <span className="wd-day-date">{(day.date || '').slice(5)}</span>
                      <span className="wd-day-cond">
                        <WeatherIcon type={day.icon} size={22} />
                        <span>{day.text}</span>
                      </span>
                      <span className="wd-day-temp">
                        <strong>{day.min}°</strong>
                        <span>~</span>
                        <strong>{day.max}°</strong>
                      </span>
                      <span className="wd-day-extra">降水 {day.precip ?? 0}mm</span>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="wd-foot">
                <span>{data.live ? '天气数据来自 Open-Meteo' : '当前为演示数据：网络不可用或未匹配到该城市'}</span>
                <button type="button" className="wd-refresh-link" onClick={onRefresh} disabled={loading}>
                  <ReloadOutlined spin={loading} /> {loading ? '更新中…' : '刷新天气'}
                </button>
              </footer>
            </div>
          )}
        </div>

        {showList && (
          <aside className="wd-cities" aria-label="天气列表">
            <div className="wd-cities-head">
              <span className="wd-cities-title">天气列表</span>
              <div className="wd-cities-win">
                <button
                  type="button"
                  className="wd-icon-btn wd-cities-collapse"
                  onClick={() => setShowList(false)}
                  aria-label="收起天气列表"
                  title="收起天气列表"
                >
                  <RightOutlined />
                </button>
                {renderWindowButtons()}
              </div>
            </div>

            <form className="wd-cities-search" onSubmit={handleListSubmit}>
              <input
                value={listQuery}
                onChange={(event) => setListQuery(event.target.value)}
                placeholder="输入城市、乡镇"
                aria-label="搜索或添加城市"
                spellCheck={false}
              />
            </form>

            <div className="wd-cities-body">
              {showSuggestBox && (
                <div className="wd-city-suggest">
                  <span className="wd-suggest-title">添加城市</span>
                  {suggestLoading && <div className="wd-city-hint">搜索中…</div>}
                  {!suggestLoading && suggestError && <div className="wd-city-hint">{suggestError}</div>}
                  {!suggestLoading &&
                    !suggestError &&
                    suggestionList.map((item) => {
                      const region = item.region && !item.region.includes(item.city) && !item.city.includes(item.region) ? item.region : ''
                      const country = item.country && item.country !== '中国' ? item.country : ''
                      const subtitle = [region, country]
                        .filter((value, index, arr) => value && arr.indexOf(value) === index)
                        .join(' · ')
                      return (
                        <button
                          type="button"
                          key={`${item.city}-${item.latitude}-${item.longitude}`}
                          className="wd-suggest-item"
                          onClick={() => handlePickSuggestion(item)}
                          aria-label={`添加 ${item.city}`}
                        >
                          <span className="wd-suggest-name">
                            {item.city}
                            <small>{subtitle || '添加并查看天气'}</small>
                          </span>
                          <PlusOutlined />
                        </button>
                      )
                    })}
                </div>
              )}

              {filteredCities.map((item) => {
                const info = summaries?.[item.id]
                const active = item.id === activeId
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    className={`wd-city-card${active ? ' is-active' : ''}`}
                    onClick={() => handleSelectCity(item.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        handleSelectCity(item.id)
                      }
                    }}
                    aria-pressed={active}
                    aria-label={`查看 ${item.city} 天气`}
                  >
                    <span className="wd-city-name">{formatCityTitle(item)}</span>
                    <div className="wd-city-main">
                      <span className="wd-city-cond">
                        <WeatherIcon type={displayIcon(info?.icon || 'partly', info?.isDay ?? true)} size={22} />
                        <span>{info?.text || '加载中…'}</span>
                      </span>
                      <span className="wd-city-temp">{info ? `${info.temp}°` : '--°'}</span>
                    </div>
                    <span className="wd-city-range">
                      最高 {info?.max ?? '--'}° 最低 {info?.min ?? '--'}°
                    </span>
                    <button
                      type="button"
                      className="wd-city-del"
                      onClick={(event) => {
                        event.stopPropagation()
                        onRemoveCity?.(item.id)
                      }}
                      onKeyDown={(event) => event.stopPropagation()}
                      aria-label={`删除 ${item.city}`}
                      title="删除城市"
                    >
                      <DeleteOutlined />
                    </button>
                  </div>
                )
              })}

              {keyword && !filteredCities.length && !showSuggestBox && (
                <div className="wd-city-hint">未找到该城市，按回车重试</div>
              )}
            </div>
          </aside>
        )}
      </div>
    </Modal>
  )
}