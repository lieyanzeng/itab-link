const WMO = {
  0: { text: '晴', icon: 'sun' },
  1: { text: '晴间多云', icon: 'partly' },
  2: { text: '多云', icon: 'partly' },
  3: { text: '阴', icon: 'cloud' },
  45: { text: '有雾', icon: 'fog' },
  48: { text: '雾凇', icon: 'fog' },
  51: { text: '毛毛雨', icon: 'rain' },
  53: { text: '小雨', icon: 'rain' },
  55: { text: '中雨', icon: 'rain' },
  56: { text: '冻雨', icon: 'rain' },
  57: { text: '冻雨', icon: 'rain' },
  61: { text: '小雨', icon: 'rain' },
  63: { text: '中雨', icon: 'rain' },
  65: { text: '大雨', icon: 'rain' },
  66: { text: '冻雨', icon: 'rain' },
  67: { text: '冻雨', icon: 'rain' },
  71: { text: '小雪', icon: 'snow' },
  73: { text: '中雪', icon: 'snow' },
  75: { text: '大雪', icon: 'snow' },
  77: { text: '米雪', icon: 'snow' },
  80: { text: '阵雨', icon: 'rain' },
  81: { text: '阵雨', icon: 'rain' },
  82: { text: '强阵雨', icon: 'rain' },
  85: { text: '阵雪', icon: 'snow' },
  86: { text: '强阵雪', icon: 'snow' },
  95: { text: '雷阵雨', icon: 'thunder' },
  96: { text: '雷阵雨伴冰雹', icon: 'thunder' },
  99: { text: '雷暴', icon: 'thunder' },
}

function describe(code) {
  return WMO[code] || { text: '多云', icon: 'partly' }
}

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

async function fetchJson(url, timeout = 6000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`请求失败 ${response.status}`)
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

function mapDays(daily) {
  return daily.time.slice(0, 5).map((iso, index) => {
    const date = new Date(`${iso}T00:00:00`)
    const info = describe(daily.weather_code[index])
    const label = index === 0 ? '今天' : index === 1 ? '明天' : WEEK[date.getDay()]
    return {
      label,
      icon: info.icon,
      text: info.text,
      max: Math.round(daily.temperature_2m_max[index]),
      min: Math.round(daily.temperature_2m_min[index]),
    }
  })
}

/** 在线天气（Open-Meteo，无需密钥） */
export async function fetchLiveWeather(city) {
  const geo = await fetchJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`,
  )
  const place = geo?.results?.[0]
  if (!place) throw new Error('未找到该城市')

  const weather = await fetchJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5',
  )

  const current = weather.current
  const info = describe(current.weather_code)
  return {
    live: true,
    city: place.name,
    region: [place.admin1, place.country].filter(Boolean).join(' · '),
    temp: Math.round(current.temperature_2m),
    feels: Math.round(current.apparent_temperature),
    humidity: Math.round(current.relative_humidity_2m),
    wind: Math.round(current.wind_speed_10m),
    icon: info.icon,
    text: info.text,
    days: mapDays(weather.daily),
    updatedAt: new Date().toISOString(),
  }
}

/** 离线演示数据：根据城市与日期生成稳定结果 */
export function mockWeather(city) {
  let seed = 0
  for (let i = 0; i < city.length; i += 1) seed = (seed * 31 + city.charCodeAt(i)) % 997
  const dayIndex = Math.floor(Date.now() / 86400000)
  const base = 4 + ((seed + dayIndex) % 13)
  const cycle = ['sun', 'partly', 'cloud', 'rain', 'snow']
  const texts = { sun: '晴', partly: '多云', cloud: '阴', rain: '小雨', snow: '小雪' }
  const today = new Date()
  const days = Array.from({ length: 5 }).map((_, index) => {
    const date = new Date(today.getTime() + index * 86400000)
    const icon = cycle[(seed + dayIndex + index) % cycle.length]
    const flux = ((seed + index * 7) % 5) - 2
    return {
      label: index === 0 ? '今天' : index === 1 ? '明天' : WEEK[date.getDay()],
      icon,
      text: texts[icon],
      max: base + 8 + flux,
      min: base + 1 + flux,
    }
  })
  return {
    live: false,
    city,
    region: '演示数据',
    temp: base + 7,
    feels: base + 5,
    humidity: 40 + (seed % 45),
    wind: 2 + (seed % 5),
    icon: days[0].icon,
    text: days[0].text,
    days,
    updatedAt: new Date().toISOString(),
  }
}

export async function loadWeather(city) {
  try {
    return await fetchLiveWeather(city)
  } catch (error) {
    console.warn('[iTab] 在线天气不可用，使用演示数据', error.message)
    return mockWeather(city)
  }
}
