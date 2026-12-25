import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { App, Skeleton } from 'antd'
import { EnvironmentOutlined } from '@ant-design/icons'
import Widget from '../Widget'
import WeatherIcon from '../WeatherIcon'
import { useLazyMounted } from '../../utils/lazy'
import { useConfig } from '../../store/ConfigContext'
import { loadWeather, loadWeatherSummary, locateCity, searchPlaces } from '../../services/weather'
import '@/styles/WeatherWidget.css'

const WeatherDetailModal = lazy(() => import('../WeatherDetailModal'))

const DEFAULT_CITY = { id: 'city-default', city: '北京', region: '', latitude: null, longitude: null, located: false }
const LEGACY_ACTIVE_ID = 'city-active'
const LOCATION_ID = 'my-location'

/**
 * 布局 → 内容计划（1x1 = 56×56 图标大小迷你卡，2x1 = 142×56 横条卡，1x2 = 56×142 竖条卡，
 * 2x2 = 142×142 方卡，4x2 = 314×142 宽卡）：
 * 1x1 只保留温度；2x1 横排城市 / 温度 / 天气；1x2 竖排城市 / 温度 / 天气；
 * 2x2 为蓝色渐变方卡（square）：顶部城市 + 定位图标与天气状况，中部大号温度与天气图标，底部 AQI 与高低温；
 * 4x2 左侧城市 + 定位图标 + 大号温度，右侧天气状况 / 高低温 / AQI，底部六天横排预报。
 */
function weatherPlan(size) {
  const key = size?.visual || size?.key || ''
  const base = { title: false, cityBtn: false, city: true, text: true, range: true, region: true, aqi: false, pin: false, days: 6, stack: false, narrow: false, iconSize: 22, skeletonRows: 3, mini: false, bar: false, column: false, square: false }
  if (key === 'mini') return { ...base, city: false, text: false, range: false, region: false, days: 0, iconSize: 0, skeletonRows: 0, mini: true }
  if (key === 'bar') return { ...base, range: false, region: false, days: 0, iconSize: 18, skeletonRows: 1, bar: true }
  if (key === 'column') return { ...base, range: false, region: false, days: 0, stack: true, narrow: true, iconSize: 20, skeletonRows: 1, column: true }
  if (key === '1x1') return { ...base, region: false, days: 0, iconSize: 20, skeletonRows: 2, square: true }
  if (key === '2x1') return { ...base, region: false, aqi: true, pin: true, days: 6, iconSize: 18, skeletonRows: 2 }
  return { ...base, iconSize: 24 }
}

function asCoord(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function coordsFrom(source) {
  const latitude = asCoord(source?.latitude)
  const longitude = asCoord(source?.longitude)
  return latitude !== null && longitude !== null ? { latitude, longitude } : { latitude: null, longitude: null }
}

function cleanCityEntry(raw, fallbackId) {
  if (!raw || typeof raw !== 'object') return null
  const city = String(raw.city || raw.name || '').trim()
  if (!city) return null
  const coords = coordsFrom(raw)
  return {
    id: String(raw.id || fallbackId),
    city,
    region: String(raw.region || '').trim(),
    ...coords,
    located: Boolean(raw.located),
  }
}

function activeCityFromWeather(weather) {
  const city = String(weather?.city || '').trim() || DEFAULT_CITY.city
  const coords = coordsFrom(weather)
  return {
    id: String(weather?.cityId || LEGACY_ACTIVE_ID),
    city,
    region: String(weather?.region || '').trim(),
    ...coords,
    located: false,
  }
}

function exactCityMatch(a, b) {
  return (
    a.city === b.city &&
    (a.region || '') === (b.region || '') &&
    asCoord(a.latitude) === asCoord(b.latitude) &&
    asCoord(a.longitude) === asCoord(b.longitude)
  )
}

/** 判断两个城市是否相同：名称一致且省份/坐标不冲突（用于添加城市去重） */
function isSamePlace(a, b) {
  if (!a || !b) return false
  const nameA = String(a.city || a.name || '').trim()
  const nameB = String(b.city || b.name || '').trim()
  if (!nameA || nameA !== nameB) return false
  const regA = String(a.region || '').trim()
  const regB = String(b.region || '').trim()
  if (regA && regB && regA !== regB && !regA.includes(regB) && !regB.includes(regA)) return false
  const latA = asCoord(a.latitude)
  const lngA = asCoord(a.longitude)
  const latB = asCoord(b.latitude)
  const lngB = asCoord(b.longitude)
  if (latA !== null && lngA !== null && latB !== null && lngB !== null) {
    return Math.abs(latA - latB) < 0.05 && Math.abs(lngA - lngB) < 0.05
  }
  return true
}

/**
 * 把天气配置规整成城市列表：兼容旧配置（只有 city / region / 经纬度，没有城市列表），
 * 自动把当前城市补进列表，并把「我的位置」排在最前。
 */
function normalizeCities(weather) {
  const active = activeCityFromWeather(weather)
  const list = []
  const seen = new Set()
  if (Array.isArray(weather?.cities)) {
    weather.cities.forEach((raw, index) => {
      const entry = cleanCityEntry(raw, `city-${index}`)
      if (!entry || seen.has(entry.id)) return
      seen.add(entry.id)
      list.push(entry)
    })
  }
  if (!list.length) list.push({ ...active })
  let matched = list.find((item) => item.id === active.id && exactCityMatch(item, active))
  if (!matched) matched = list.find((item) => exactCityMatch(item, active))
  if (!matched) {
    const id = !seen.has(active.id) ? active.id : `city-${Date.now().toString(36)}`
    matched = { ...active, id }
    list.push(matched)
  }
  const ordered = [...list.filter((item) => item.located), ...list.filter((item) => !item.located)]
  return { cities: ordered, activeId: matched.id }
}

function cityEntryFromPlace(place, { located = false, id } = {}) {
  const coords = coordsFrom(place)
  return {
    id: id || `city-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    city: String(place?.city || place?.name || '').trim(),
    region: String(place?.region || '').trim(),
    ...coords,
    located,
  }
}

function summarizeWeather(result) {
  if (!result) return null
  return {
    live: result.live,
    city: result.city,
    temp: result.temp,
    text: result.text,
    icon: result.icon,
    isDay: result.isDay,
    max: result.days?.[0]?.max,
    min: result.days?.[0]?.min,
  }
}

export default function WeatherWidget({ delay, size }) {
  const { config, patchConfig } = useConfig()
  const { message } = App.useApp()
  const weather = config.weather || {}
  const { cities, activeId } = useMemo(() => normalizeCities(weather), [weather])
  const activeCity = useMemo(() => cities.find((item) => item.id === activeId) || cities[0], [cities, activeId])
  const city = activeCity.city
  const region = activeCity.region || ''
  const latitude = activeCity.latitude
  const longitude = activeCity.longitude

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [locating, setLocating] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const detailMounted = useLazyMounted(detailOpen)
  const [reloadKey, setReloadKey] = useState(0)
  const [summaries, setSummaries] = useState({})
  const plan = useMemo(() => weatherPlan(size), [size])
  const citiesRef = useRef(cities)
  const activeIdRef = useRef(activeId)
  const summariesRef = useRef(summaries)
  const dataCityRef = useRef(activeId)
  const summaryRefreshRef = useRef({ open: false, reloadKey: 0 })
  citiesRef.current = cities
  activeIdRef.current = activeId
  summariesRef.current = summaries

  /** 自动定位后保存的经纬度：优先按坐标直接查询，手动城市则走城市名检索 */
  const location = useMemo(
    () => (latitude !== null && longitude !== null ? { latitude, longitude, region } : null),
    [latitude, longitude, region],
  )
  const citiesKey = useMemo(
    () => cities.map((item) => `${item.id}:${item.city}:${item.region}:${item.latitude}:${item.longitude}`).join('|'),
    [cities],
  )

  useEffect(() => {
    let alive = true
    /** 切换到另一座城市时先清空旧数据，避免短暂显示上一座城市的天气 */
    if (dataCityRef.current !== activeId) {
      dataCityRef.current = activeId
      setData(null)
    }
    setLoading(true)
    loadWeather(city, location)
      .then((result) => {
        if (!alive) return
        setData(result)
        const summary = summarizeWeather(result)
        if (summary) {
          setSummaries((prev) => ({ ...prev, [activeId]: summary }))
        }
      })
      .catch(() => {
        if (alive) message.error('天气加载失败')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [city, location, reloadKey, message, activeId])

  /**
   * 天气弹窗打开、刷新天气或切换城市后，确保列表里所有非当前城市都有天气摘要：
   * - 打开弹窗 / 刷新时强制刷新全部非当前城市；
   * - 切换城市后只补拉缺失摘要（例如上一座城市还没加载完就被切走）。
   */
  useEffect(() => {
    if (!detailOpen) {
      summaryRefreshRef.current.open = false
      return undefined
    }
    const tracker = summaryRefreshRef.current
    const force = !tracker.open || tracker.reloadKey !== reloadKey
    tracker.open = true
    tracker.reloadKey = reloadKey
    let alive = true
    cities
      .filter((item) => item.id !== activeId && (force || !summariesRef.current[item.id]))
      .forEach((item) => {
        const targetLocation =
          item.latitude !== null && item.longitude !== null
            ? { latitude: item.latitude, longitude: item.longitude, region: item.region }
            : null
        loadWeatherSummary(item.city, targetLocation).then((summary) => {
          if (!alive) return
          setSummaries((prev) => ({ ...prev, [item.id]: summary }))
        })
      })
    return () => {
      alive = false
    }
  }, [detailOpen, reloadKey, citiesKey, activeId])

  const regionText = useMemo(() => {
    if (!data) return ''
    return data.live ? data.region : '演示数据'
  }, [data])

  /** 今天（用于最低 / 最高温）与未来六天预报 */
  const today = data?.days?.[0]
  const forecast = useMemo(() => (data?.days || []).slice(1, 7), [data])

  /** 把规整后的城市列表与当前城市写回配置（weather.city 等字段保持与卡片兼容） */
  const persistCities = (nextCities, nextActiveId) => {
    const target = nextCities.find((item) => item.id === nextActiveId) || nextCities[0]
    if (!target) return
    patchConfig({
      weather: {
        cityId: target.id,
        city: target.city,
        region: target.region || '',
        latitude: target.latitude,
        longitude: target.longitude,
        cities: nextCities,
      },
    })
  }

  const handleSelectCity = (id) => {
    const current = citiesRef.current
    if (!id || id === activeIdRef.current) return
    const target = current.find((item) => item.id === id)
    if (!target) return
    persistCities(current, target.id)
  }

  /** 添加城市：已存在则直接切换，否则追加到天气列表并设为当前城市 */
  const addCity = (place) => {
    const name = String(place?.city || place?.name || '').trim()
    if (!name) {
      message.warning('请输入城市名称')
      return null
    }
    const current = citiesRef.current
    const entry = cityEntryFromPlace({ ...place, city: name })
    const existing = current.find((item) => isSamePlace(item, entry))
    if (existing) {
      if (existing.id !== activeIdRef.current) {
        persistCities(current, existing.id)
        message.success(`已切换到 ${existing.city}`)
      }
      return existing.id
    }
    persistCities([...current, entry], entry.id)
    message.success(`已添加 ${entry.city}`)
    return entry.id
  }

  /** 按城市名搜索并添加：在线查不到时提示；网络不可用时按城市名加入并回退演示数据 */
  const addCityByName = async (rawName) => {
    const keyword = String(rawName || '').trim()
    if (!keyword) {
      message.warning('请输入城市名称')
      return false
    }
    try {
      const results = await searchPlaces(keyword, 1)
      if (!results.length) {
        message.warning('未找到该城市，请检查名称')
        return false
      }
      addCity(results[0])
      return true
    } catch (error) {
      addCity({ city: keyword, region: '', latitude: null, longitude: null })
      return true
    }
  }

  const handleRemoveCity = (id) => {
    const current = citiesRef.current
    const target = current.find((item) => item.id === id)
    if (!target) return
    if (current.length <= 1) {
      message.warning('至少保留一个城市')
      return
    }
    const nextCities = current.filter((item) => item.id !== id)
    const nextActiveId = activeIdRef.current === id ? nextCities[0].id : activeIdRef.current
    setSummaries((prev) => {
      if (!(id in prev)) return prev
      const next = { ...prev }
      delete next[id]
      return next
    })
    persistCities(nextCities, nextActiveId)
    message.success(`已删除 ${target.city}`)
  }

  /** 详情弹窗搜索框 / 天气列表搜索提交：搜索城市并加入列表、切换为当前城市 */
  const handleSearchCity = (next) => addCityByName(next)

  /** 自动定位当前城市：更新或新增「我的位置」条目并设为当前城市，天气按坐标直接刷新 */
  const handleLocate = async () => {
    if (locating) return
    setLocating(true)
    try {
      const place = await locateCity()
      const current = citiesRef.current
      const locatedEntry = current.find((item) => item.located)
      const baseEntry = cityEntryFromPlace(place, { located: true, id: locatedEntry?.id || LOCATION_ID })
      let nextCities
      let nextId
      if (locatedEntry) {
        nextCities = current.map((item) => (item.id === locatedEntry.id ? { ...baseEntry, id: locatedEntry.id } : item))
        nextId = locatedEntry.id
      } else {
        const manual = current.find((item) => isSamePlace(item, baseEntry))
        if (manual) {
          nextCities = current.map((item) =>
            item.id === manual.id
              ? {
                  ...item,
                  region: baseEntry.region || item.region,
                  latitude: baseEntry.latitude,
                  longitude: baseEntry.longitude,
                  located: true,
                }
              : item,
          )
          nextId = manual.id
        } else {
          nextCities = [{ ...baseEntry, id: LOCATION_ID }, ...current]
          nextId = LOCATION_ID
        }
      }
      persistCities(nextCities, nextId)
      message.success(place.city === '当前位置' ? '已切换到当前位置天气' : `已定位到 ${place.city}`)
    } catch (error) {
      message.warning(error.message || '定位失败，请稍后重试')
    } finally {
      setLocating(false)
    }
  }

  return (
    <>
      <Widget
        className={`weather-widget is-clickable ${plan.narrow ? 'is-narrow' : ''}`}
        delay={delay}
        size={size}
        onClick={() => setDetailOpen(true)}
      >
        {loading && !data && !plan.mini && !plan.bar && !plan.column ? (
          <div className="weather-loading">
            <Skeleton active paragraph={{ rows: plan.skeletonRows }} title={false} />
          </div>
        ) : plan.square ? (
          /* 2x2 方卡：蓝色渐变卡片，顶部城市（含定位图标）+ 天气状况，中部大号温度 + 天气图标，底部 AQI + 高低温 */
          <div className="weather-square">
            <div className="ws-head">
              <div className="ws-city">
                <span className="ws-city-name">{data?.city || city}</span>
                <EnvironmentOutlined className="ws-pin" />
              </div>
              <div className="ws-text">{data?.text || '--'}</div>
            </div>
            <div className="ws-main">
              <div className="ws-temp">
                {data?.temp ?? '--'}
                <span>°</span>
              </div>
              <div className="ws-icon">
                <WeatherIcon type={data?.icon || 'partly'} size={34} />
              </div>
            </div>
            <div className="ws-foot">
              {data?.air && (
                <div className={`ws-aqi ${String(data.air.text || '').length > 2 ? 'is-long' : ''}`}>
                  AQI {data.air.text}/{data.air.aqi}
                </div>
              )}
              <div className="ws-range">
                最高{today?.max ?? '--'}° 最低{today?.min ?? '--'}°
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="weather-now">
              <div className="weather-head">
                {plan.city && (
                  <div className="weather-city">
                    <span className="weather-city-name">{data?.city || city}</span>
                    {plan.pin && <EnvironmentOutlined className="weather-pin" />}
                  </div>
                )}
                <div className="weather-temp">
                  {data?.temp ?? '--'}
                  <span>°</span>
                </div>
              </div>
              {(plan.text || plan.range || plan.region || plan.aqi) && (
                <div className="weather-meta">
                  {plan.text && (
                    <div className="weather-text">
                      {data?.text}
                      <WeatherIcon type={data?.icon || 'partly'} size={plan.iconSize > 20 ? 20 : plan.iconSize} />
                    </div>
                  )}
                  {plan.range && (
                    <div className="weather-range">
                      最高{today?.max ?? '--'}° 最低{today?.min ?? '--'}°
                    </div>
                  )}
                  {plan.aqi && data?.air && (
                    <div className="weather-aqi">
                      AQI {data.air.text}/{data.air.aqi}
                    </div>
                  )}
                  {plan.region && <div className="weather-region">{regionText}</div>}
                </div>
              )}
            </div>

            {plan.days > 0 && (
              <div className={`weather-days ${plan.stack ? 'is-stack' : ''}`}>
                {forecast.slice(0, plan.days).map((day) => (
                  <div className="weather-day" key={day.date || day.label}>
                    <span className="day-label">{day.label}</span>
                    <WeatherIcon type={day.icon} size={plan.iconSize} />
                    <span className="day-temp">
                      {day.max}°/{day.min}°
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Widget>

      {detailMounted && (
        <Suspense fallback={null}>
          <WeatherDetailModal
            open={detailOpen}
            data={data}
            loading={loading}
            locating={locating}
            city={city}
            cities={cities}
            activeId={activeId}
            summaries={summaries}
            onClose={() => setDetailOpen(false)}
            onSearchCity={handleSearchCity}
            onAddCity={addCity}
            onSelectCity={handleSelectCity}
            onRemoveCity={handleRemoveCity}
            onLocate={handleLocate}
            onRefresh={() => setReloadKey((key) => key + 1)}
          />
        </Suspense>
      )}
    </>
  )
}