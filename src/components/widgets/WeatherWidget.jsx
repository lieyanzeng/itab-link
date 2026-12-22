import { useEffect, useMemo, useState } from 'react'
import { App, Input, Modal, Skeleton } from 'antd'
import { EnvironmentOutlined, ReloadOutlined } from '@ant-design/icons'
import Widget from '../Widget'
import WeatherIcon from '../WeatherIcon'
import { useConfig } from '../../store/ConfigContext'
import { loadWeather } from '../../services/weather'

export default function WeatherWidget({ delay }) {
  const { config, update } = useConfig()
  const { message } = App.useApp()
  const city = config.weather?.city || '北京'
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [cityOpen, setCityOpen] = useState(false)
  const [cityDraft, setCityDraft] = useState(city)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let alive = true
    setLoading(true)
    loadWeather(city)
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
  }, [city, reloadKey, message])

  const regionText = useMemo(() => {
    if (!data) return ''
    return data.live ? data.region : '演示数据'
  }, [data])

  /** 今天（用于最低 / 最高温）与未来六天预报 */
  const today = data?.days?.[0]
  const forecast = useMemo(() => (data?.days || []).slice(1, 7), [data])

  const handleCity = () => {
    const next = cityDraft.trim()
    if (!next) {
      message.warning('请输入城市名称')
      return
    }
    update({ weather: { city: next } })
    setCityOpen(false)
  }

  return (
    <Widget
      className="weather-widget"
      title="天气"
      delay={delay}
      extra={
        <>
          <button type="button" className="link-btn" onClick={() => { setCityDraft(city); setCityOpen(true) }}>
            <EnvironmentOutlined /> {city}
          </button>
          <button
            type="button"
            className="weather-refresh"
            onClick={() => setReloadKey((key) => key + 1)}
            aria-label="刷新天气"
          >
            <ReloadOutlined />
          </button>
        </>
      }
    >
      {loading && !data ? (
        <div className="weather-loading">
          <Skeleton active paragraph={{ rows: 3 }} title={false} />
        </div>
      ) : (
        <>
          <div className="weather-now">
            <div className="weather-head">
              <div className="weather-city">{data?.city || city}</div>
              <div className="weather-temp">
                {data?.temp ?? '--'}
                <span>°</span>
              </div>
            </div>
            <div className="weather-meta">
              <div className="weather-text">
                {data?.text}
                <WeatherIcon type={data?.icon || 'partly'} size={20} />
              </div>
              <div className="weather-range">
                最低 {today?.min ?? '--'}° 最高 {today?.max ?? '--'}°
              </div>
              <div className="weather-region">{regionText}</div>
            </div>
          </div>

          <div className="weather-days">
            {forecast.map((day) => (
              <div className="weather-day" key={day.label}>
                <span className="day-label">{day.label}</span>
                <WeatherIcon type={day.icon} size={24} />
                <span className="day-temp">
                  {day.min}-{day.max}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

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
        <p className="modal-tip">天气数据来自 Open-Meteo，网络不可用时自动切换为演示数据。</p>
      </Modal>
    </Widget>
  )
}
