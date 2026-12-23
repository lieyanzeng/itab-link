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

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const WIND_DIRECTIONS = ['北风', '东北风', '东风', '东南风', '南风', '西南风', '西风', '西北风']
/** 蒲福风级对应的风速上限（km/h） */
const BEAUFORT = [
  [1, 0],
  [5, 1],
  [11, 2],
  [19, 3],
  [28, 4],
  [38, 5],
  [49, 6],
  [61, 7],
  [74, 8],
  [88, 9],
  [102, 10],
  [117, 11],
  [Infinity, 12],
]

function describe(code) {
  return WMO[code] || { text: '多云', icon: 'partly' }
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

function round1(value) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round(number * 10) / 10 : 0
}

/** 风向角度（0° 为北，顺时针）转八方位中文名称 */
function windDirection(deg) {
  const raw = Number.isFinite(Number(deg)) ? Number(deg) : 0
  const index = Math.round((((raw % 360) + 360) % 360) / 45) % 8
  return WIND_DIRECTIONS[index]
}

/** 风速（km/h）按蒲福风级换算为风力等级 */
function windLevel(kmh) {
  const speed = Number.isFinite(Number(kmh)) ? Number(kmh) : 0
  const match = BEAUFORT.find(([max]) => speed <= max)
  return match ? match[1] : 12
}

/** 美国 AQI 指数转等级文案与健康建议 */
function airQuality(aqi) {
  const value = Number(aqi)
  if (aqi === null || aqi === undefined || !Number.isFinite(value)) return null
  const index = Math.round(value)
  if (index <= 50) return { aqi: index, text: '优', advice: '各类人群可多参加户外活动，多呼吸一下清新的空气。' }
  if (index <= 100) return { aqi: index, text: '良', advice: '空气质量可以接受，极少数敏感人群应减少户外活动。' }
  if (index <= 150) return { aqi: index, text: '轻度污染', advice: '敏感人群症状易加剧，儿童、老年人及呼吸系统疾病患者应减少长时间户外锻炼。' }
  if (index <= 200) return { aqi: index, text: '中度污染', advice: '敏感人群应避免户外锻炼，一般人群适量减少户外活动。' }
  if (index <= 300) return { aqi: index, text: '重度污染', advice: '尽量减少外出，外出时请佩戴口罩，敏感人群留在室内。' }
  return { aqi: index, text: '严重污染', advice: '请尽量留在室内并关闭门窗，避免户外活动。' }
}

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

/** 浏览器定位错误转成可直接展示的中文提示 */
function geolocationMessage(error) {
  if (error?.code === 1) return '定位权限被拒绝，请在浏览器地址栏允许位置权限'
  if (error?.code === 2) return '暂时无法获取当前位置，请检查系统定位服务'
  if (error?.code === 3) return '定位超时，请稍后重试'
  return error?.message || '定位失败，请稍后重试'
}

/** 从 BigDataCloud 逆地理编码结果中取城市名与省份：优先城市，其次区县、省份 */
function parseReversePlace(data) {
  if (!data) return null
  const city = String(data.city || '').trim()
  const locality = String(data.locality || '').trim()
  const subdivision = String(data.principalSubdivision || '').trim()
  const name = city || locality || subdivision || String(data.countryName || '').trim()
  if (!name) return null
  return { city: name, region: subdivision && subdivision !== name ? subdivision : '' }
}

/**
 * 自动定位当前城市：Geolocation 取经纬度 → 逆地理编码解析城市名。
 * 逆地理编码失败时仍返回经纬度并以「当前位置」兜底，供天气按坐标直接查询。
 */
export async function locateCity() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('当前浏览器不支持定位')
  }
  const position = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      resolve,
      (error) => reject(new Error(geolocationMessage(error))),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    )
  })
  const { latitude, longitude } = position.coords
  let place = null
  try {
    const reversed = await fetchJson(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=zh`,
      4500,
    )
    place = parseReversePlace(reversed)
  } catch (error) {
    console.warn('[iTab] 逆地理编码不可用，使用当前位置坐标', error.message)
  }
  return {
    city: place?.city || '当前位置',
    region: place?.region || '',
    latitude,
    longitude,
  }
}

function mapDays(daily) {
  return daily.time.slice(0, 7).map((iso, index) => {
    const date = new Date(`${iso}T00:00:00`)
    const info = describe(daily.weather_code[index])
    const label = index === 0 ? '今天' : index === 1 ? '明天' : WEEK[date.getDay()]
    return {
      label,
      date: iso,
      icon: info.icon,
      text: info.text,
      max: Math.round(daily.temperature_2m_max[index]),
      min: Math.round(daily.temperature_2m_min[index]),
      precip: round1(daily.precipitation_sum?.[index] ?? 0),
      sunrise: (daily.sunrise?.[index] || '').slice(11, 16),
      sunset: (daily.sunset?.[index] || '').slice(11, 16),
    }
  })
}

/** 对齐到当前小时，向后截取 24 小时逐小时数据 */
function mapHourly(hourly, currentTime) {
  if (!hourly?.time?.length) return []
  const currentHour = currentTime ? `${currentTime.slice(0, 13)}:00` : hourly.time[0]
  let start = hourly.time.findIndex((time) => time >= currentHour)
  if (start < 0) start = Math.max(0, hourly.time.length - 24)

  return hourly.time.slice(start, start + 24).map((time, offset) => {
    const index = start + offset
    const hour = Number(time.slice(11, 13))
    const info = describe(hourly.weather_code?.[index])
    const windSpeed = hourly.wind_speed_10m?.[index] ?? 0
    return {
      time,
      hourLabel: `${hour}时`,
      temp: Math.round(hourly.temperature_2m?.[index] ?? 0),
      icon: info.icon,
      text: info.text,
      isDay: hourly.is_day ? hourly.is_day[index] === 1 : hour >= 6 && hour < 18,
      precip: round1(hourly.precipitation?.[index] ?? 0),
      windSpeed: Math.round(windSpeed),
      windLevel: windLevel(windSpeed),
    }
  })
}

/** 搜索城市候选项：用于天气列表添加城市，返回中文城市名、省份与经纬度 */
export async function searchPlaces(query, count = 6) {
  const keyword = String(query || '').trim()
  if (!keyword) return []
  const geo = await fetchJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(keyword)}&count=10&language=zh&format=json`,
  )
  const raw = (geo?.results || [])
    .map((item) => ({
      city: String(item.name || '').trim(),
      region: String(item.admin1 || '').split(' or ')[0].trim(),
      country: String(item.country || '').trim(),
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      featureCode: String(item.feature_code || ''),
      population: Number(item.population) || 0,
    }))
    .filter((item) => item.city && Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
  /** 优先城市 / 行政中心与有人口数据的城市，过滤同名村落，避免「上海」搜出一串小村庄 */
  const isAdmin = (item) => /^(PPLA|PPLC|PPLG|ADM)/.test(item.featureCode)
  const weight = (item) => (item.population > 0 ? 2 : 0) + (isAdmin(item) ? 1 : 0)
  raw.sort((a, b) => weight(b) - weight(a) || b.population - a.population)
  const strong = raw.filter((item) => item.population > 0 || isAdmin(item))
  const chosen = strong.length ? strong : raw
  const seen = new Set()
  const places = []
  chosen.forEach((item) => {
    const key = `${item.city}|${item.region}`
    if (seen.has(key)) return
    seen.add(key)
    places.push({
      city: item.city,
      region: item.region,
      country: item.country,
      latitude: item.latitude,
      longitude: item.longitude,
    })
  })
  return places.slice(0, count)
}

/** 解析城市查询坐标：有经纬度直接使用，否则走城市名检索 */
async function resolvePlace(city, location) {
  const latitude = Number(location?.latitude)
  const longitude = Number(location?.longitude)
  if (location?.latitude !== null && location?.longitude !== null && Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return { latitude, longitude, name: city, admin1: location?.region || '' }
  }
  const geo = await fetchJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`,
  )
  const place = geo?.results?.[0]
  if (!place) throw new Error('未找到该城市')
  return place
}

/** 轻量天气摘要：供天气列表中非当前城市卡片展示（实时温度、天气状况、最高最低温） */
export async function fetchWeatherSummary(city, location) {
  const place = await resolvePlace(city, location)
  const weather = await fetchJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      '&current=temperature_2m,weather_code,is_day' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min' +
      '&timezone=auto&forecast_days=1',
  )
  const current = weather.current || {}
  const info = describe(current.weather_code)
  const daily = weather.daily || {}
  return {
    live: true,
    city: place.name || city,
    region: place.admin1 || place.country || '',
    temp: Math.round(current.temperature_2m ?? 0),
    text: info.text,
    icon: info.icon,
    isDay: current.is_day !== 0,
    max: Math.round(daily.temperature_2m_max?.[0] ?? 0),
    min: Math.round(daily.temperature_2m_min?.[0] ?? 0),
  }
}

export async function loadWeatherSummary(city, location = null) {
  try {
    return await fetchWeatherSummary(city, location)
  } catch (error) {
    console.warn(`[iTab] 城市「${city}」天气摘要加载失败，使用演示数据`, error.message)
    const mock = mockWeather(city)
    return {
      live: false,
      city,
      region: '演示数据',
      temp: mock.temp,
      text: mock.text,
      icon: mock.icon,
      isDay: mock.isDay,
      max: mock.days[0]?.max ?? mock.temp,
      min: mock.days[0]?.min ?? mock.temp,
    }
  }
}

/** 在线天气（Open-Meteo，无需密钥）；传入经纬度时跳过城市检索，直接按坐标查询 */
export async function fetchLiveWeather(city, location) {
  const latitude = Number(location?.latitude)
  const longitude = Number(location?.longitude)
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude)

  let place
  if (hasCoords) {
    place = { latitude, longitude, name: city, admin1: location?.region || '' }
  } else {
    const geo = await fetchJson(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`,
    )
    place = geo?.results?.[0]
    if (!place) throw new Error('未找到该城市')
  }

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,precipitation,is_day' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum' +
    '&hourly=temperature_2m,weather_code,precipitation,wind_speed_10m,is_day' +
    '&timezone=auto&forecast_days=7&wind_speed_unit=kmh'
  const airUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.latitude}&longitude=${place.longitude}` +
    '&current=us_aqi,pm2_5&timezone=auto'

  // 空气质量为增强信息，失败不影响主天气
  const [weather, air] = await Promise.all([fetchJson(weatherUrl), fetchJson(airUrl, 3500).catch(() => null)])

  const current = weather.current
  const info = describe(current.weather_code)
  const windSpeed = current.wind_speed_10m ?? 0
  const windDeg = current.wind_direction_10m ?? 0

  return {
    live: true,
    city: place.name,
    region: place.admin1 || place.country || '',
    temp: Math.round(current.temperature_2m),
    feels: Math.round(current.apparent_temperature),
    humidity: Math.round(current.relative_humidity_2m),
    wind: Math.round(windSpeed),
    windDir: Math.round(windDeg),
    windText: `${windDirection(windDeg)} ${windLevel(windSpeed)}级`,
    pressure: Math.round(current.surface_pressure ?? 1013),
    precipitation: round1(current.precipitation ?? 0),
    isDay: current.is_day !== 0,
    icon: info.icon,
    text: info.text,
    air: airQuality(air?.current?.us_aqi),
    sunrise: (weather.daily.sunrise?.[0] || '').slice(11, 16) || '--:--',
    sunset: (weather.daily.sunset?.[0] || '').slice(11, 16) || '--:--',
    days: mapDays(weather.daily),
    hourly: mapHourly(weather.hourly, current.time),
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
  const sunrise = `07:${pad2((seed % 14) + 2)}`
  const sunset = `17:${pad2(30 + (seed % 26))}`
  const days = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(today.getTime() + index * 86400000)
    const icon = cycle[(seed + dayIndex + index) % cycle.length]
    const flux = ((seed + index * 7) % 5) - 2
    return {
      label: index === 0 ? '今天' : index === 1 ? '明天' : WEEK[date.getDay()],
      date: `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`,
      icon,
      text: texts[icon],
      max: base + 8 + flux,
      min: base + 1 + flux,
      precip: icon === 'rain' ? round1(1 + (index % 3)) : 0,
      sunrise,
      sunset,
    }
  })

  const temp = base + 7
  const hourNow = today.getHours()
  const isDay = hourNow >= 6 && hourNow < 18
  const windSpeed = 5 + (seed % 16)
  const windDeg = (seed * 37) % 360
  const nightVariant = { sun: 'night', partly: 'partly-night' }
  const currentIcon = isDay ? days[0].icon : nightVariant[days[0].icon] || days[0].icon
  const curve = (hour) => Math.sin(((hour - 5) / 24) * Math.PI * 2)
  const hourly = Array.from({ length: 24 }).map((_, offset) => {
    const point = new Date(today.getTime() + offset * 3600000)
    const hour = point.getHours()
    const day = hour >= 6 && hour < 18
    const delta = Math.round((curve(hour) - curve(hourNow)) * 4)
    return {
      time: `${pad2(hour)}:00`,
      hourLabel: `${hour}时`,
      temp: temp + delta,
      icon: day ? days[0].icon : nightVariant[days[0].icon] || days[0].icon,
      text: days[0].text,
      isDay: day,
      precip: days[0].icon === 'rain' ? round1(((seed + offset) % 4) * 0.4) : 0,
      windSpeed: Math.max(0, windSpeed + (((offset + seed) % 3) - 1)),
      windLevel: windLevel(windSpeed),
    }
  })

  return {
    live: false,
    city,
    region: '演示数据',
    temp,
    feels: base + 5,
    humidity: 40 + (seed % 45),
    wind: windSpeed,
    windDir: Math.round(windDeg),
    windText: `${windDirection(windDeg)} ${windLevel(windSpeed)}级`,
    pressure: 1005 + (seed % 16),
    precipitation: days[0].precip,
    isDay,
    icon: currentIcon,
    text: days[0].text,
    air: airQuality(30 + (seed % 55)),
    sunrise,
    sunset,
    days,
    hourly,
    updatedAt: new Date().toISOString(),
  }
}

export async function loadWeather(city, location = null) {
  try {
    return await fetchLiveWeather(city, location)
  } catch (error) {
    console.warn('[iTab] 在线天气不可用，使用演示数据', error.message)
    return mockWeather(city)
  }
}