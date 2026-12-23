import { useEffect, useMemo, useState } from 'react'
import { App, Input, Modal, Skeleton } from 'antd'
import { AimOutlined, EnvironmentOutlined, ReloadOutlined } from '@ant-design/icons'
import Widget from '../Widget'
import WeatherIcon from '../WeatherIcon'
import WeatherDetailModal from '../WeatherDetailModal'
import { useConfig } from '../../store/ConfigContext'
import { loadWeather, locateCity } from '../../services/weather'

/**
 * 布局 → 内容计划：
 * 1x1 只留图标与温度，1x2 / 2x1 补上天气描述，2x2 补最高最低温，
 * 2x3 / 4x2 补三天预报（窄卡纵向排），4x3 / 6x3 展示完整六天预报。
 */
function weatherPlan(size) {
  const cols = size?.cols ?? 4
  const rows = size?.rows ?? 3
  const base = { title: true, cityBtn: true, city: true, text: true, range: true, region: true, days: 6, stack: false, narrow: false, iconSize: 24, skeletonRows: 3 }
  if (cols <= 1 && rows <= 1) return { ...base, title: false, cityBtn: false, city: false, text: false, range: false, region: false, days: 0, stack: true, narrow: true, skeletonRows: 1 }
  if (cols <= 1) return { ...base, title: false, cityBtn: false, city: false, text: true, range: false, region: false, days: 0, stack: true, narrow: true }
  if (rows <= 1) return { ...base, title: false, cityBtn: false, city: false, text: true, range: false, region: false, days: 0, stack: true }
  if (cols <= 2 && rows <= 2) return { ...base, region: false, days: 0, stack: true }
  if (cols <= 2) return { ...base, region: false, days: 3, stack: true }
  if (rows <= 2) return { ...base, city: false, region: false, days: 3, iconSize: 18 }
  return base
}

export default function WeatherWidget({ delay, size }) {
  const { config, patchConfig } = useConfig()
  const { message } = App.useApp()
  const weather = config.weather || {}
  const city = weather.city || '北京'
  const latitude = typeof weather.latitude === 'number' ? weather.latitude : null
  const longitude = typeof weather.longitude === 'number' ? weather.longitude : null
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [locating, setLocating] = useState(false)
  const [cityOpen, setCityOpen] = useState(false)
  const [cityDraft, setCityDraft] = useState(city)
  const [detailOpen, setDetailOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const plan = useMemo(() => weatherPlan(size), [size])
  /** 自动定位后保存的经纬度：优先按坐标直接查询，手动切换城市后清空 */
  const location = useMemo(
    () => (latitude !== null && longitude !== null ? { latitude, longitude, region: weather.region || '' } : null),
    [latitude, longitude, weather.region],
  )

  useEffect(() => {
    let alive = true
    setLoading(true)
    loadWeather(city, location)
      .then((result) => {
        if (alive) setData(result)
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
  }, [city, location, reloadKey, message])

  const regionText = useMemo(() => {
    if (!data) return ''
    return data.live ? data.region : '演示数据'
  }, [data])

  /** 今天（用于最低 / 最高温）与未来六天预报 */
  const today = data?.days?.[0]
  const forecast = useMemo(() => (data?.days || []).slice(1, 7), [data])

  /** 手动切换城市：清空自动定位保存的经纬度与省份，改走城市名查询 */
  const setCity = (name) => {
    patchConfig({ weather: { city: name, region: '', latitude: null, longitude: null } })
  }

  const handleCity = () => {
    const next = cityDraft.trim()
    if (!next) {
      message.warning('请输入城市名称')
      return
    }
    setCity(next)
    setCityOpen(false)
  }

  /** 详情弹窗顶部搜索框切换城市：直接写回配置，卡片与弹窗共用同一份天气数据 */
  const handleSearchCity = (next) => {
    const name = String(next || '').trim()
    if (!name) {
      message.warning('请输入城市名称')
      return
    }
    setCity(name)
  }

  /** 自动定位当前城市：成功后保存城市名、省份与经纬度，天气按坐标直接刷新 */
  const handleLocate = async () => {
    if (locating) return
    setLocating(true)
    try {
      const place = await locateCity()
      patchConfig({
        weather: {
          city: place.city,
          region: place.region,
          latitude: place.latitude,
          longitude: place.longitude,
        },
      })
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
        title={plan.title ? '天气' : ''}
        delay={delay}
        size={size}
        onClick={() => setDetailOpen(true)}
        extra={
          <>
            {plan.cityBtn && (
              <button
                type="button"
                className="link-btn"
                onClick={(event) => {
                  event.stopPropagation()
                  setCityDraft(city)
                  setCityOpen(true)
                }}
              >
                <EnvironmentOutlined /> {city}
              </button>
            )}
            <button
              type="button"
              className={`weather-refresh weather-locate${locating ? ' is-busy' : ''}`}
              onClick={(event) => {
                event.stopPropagation()
                handleLocate()
              }}
              aria-label="定位当前城市"
              title="定位当前城市"
              disabled={locating}
            >
              <AimOutlined spin={locating} />
            </button>
            <button
              type="button"
              className="weather-refresh"
              onClick={(event) => {
                event.stopPropagation()
                setReloadKey((key) => key + 1)
              }}
              aria-label="刷新天气"
            >
              <ReloadOutlined />
            </button>
          </>
        }
      >
        {loading && !data ? (
          <div className="weather-loading">
            <Skeleton active paragraph={{ rows: plan.skeletonRows }} title={false} />
          </div>
        ) : (
          <>
            <div className="weather-now">
              <div className="weather-head">
                {plan.city && <div className="weather-city">{data?.city || city}</div>}
                <div className="weather-temp">
                  {data?.temp ?? '--'}
                  <span>°</span>
                </div>
              </div>
              {(plan.text || plan.range || plan.region) && (
                <div className="weather-meta">
                  {plan.text && (
                    <div className="weather-text">
                      {data?.text}
                      <WeatherIcon type={data?.icon || 'partly'} size={plan.iconSize > 20 ? 20 : plan.iconSize} />
                    </div>
                  )}
                  {plan.range && (
                    <div className="weather-range">
                      最低 {today?.min ?? '--'}° 最高 {today?.max ?? '--'}°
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
                      {day.min}-{day.max}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Widget>

      <WeatherDetailModal
        open={detailOpen}
        data={data}
        loading={loading}
        locating={locating}
        city={city}
        onClose={() => setDetailOpen(false)}
        onSearchCity={handleSearchCity}
        onLocate={handleLocate}
        onRefresh={() => setReloadKey((key) => key + 1)}
      />

      {/* 城市切换弹窗放在 Widget 外部，避免弹窗内点击经 React 事件冒泡误触卡片详情 */}
      <Modal
        title="切换城市"
        open={cityOpen}
        onCancel={() => setCityOpen(false)}
        onOk={handleCity}
        okText="确定"
        cancelText="取消"
        width={380}
      >
        <Input
          value={cityDraft}
          onChange={(event) => setCityDraft(event.target.value)}
          onPressEnter={handleCity}
          placeholder="输入城市名称，例如：杭州"
          autoFocus
        />
        <p className="modal-tip">点击定位按钮可自动定位当前城市；天气数据来自 Open-Meteo，网络不可用时自动切换为演示数据。</p>
      </Modal>
    </>
  )
}