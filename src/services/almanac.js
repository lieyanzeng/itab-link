/**
 * 黄历共享数据源：节气时刻、周次。
 * 节气时刻按太阳视黄经推算（Meeus《Astronomical Algorithms》第 25 章低精度公式），
 * 黄经误差约 0.01°，对应时刻误差约 15 分钟，足以判定节气落在哪一天。
 */

const RAD = Math.PI / 180
const DAY_MS = 86400000
/** 力学时与世界时之差（天），2000-2050 年取均值约 70 秒 */
const DELTA_T = 70 / DAY_MS

/** 二十四节气：按公历年内的先后顺序，longitude 为太阳视黄经，month/day 为迭代初值 */
const TERMS = [
  { name: '小寒', longitude: 285, month: 1, day: 5 },
  { name: '大寒', longitude: 300, month: 1, day: 20 },
  { name: '立春', longitude: 315, month: 2, day: 4 },
  { name: '雨水', longitude: 330, month: 2, day: 19 },
  { name: '惊蛰', longitude: 345, month: 3, day: 6 },
  { name: '春分', longitude: 0, month: 3, day: 20 },
  { name: '清明', longitude: 15, month: 4, day: 5 },
  { name: '谷雨', longitude: 30, month: 4, day: 20 },
  { name: '立夏', longitude: 45, month: 5, day: 5 },
  { name: '小满', longitude: 60, month: 5, day: 21 },
  { name: '芒种', longitude: 75, month: 6, day: 6 },
  { name: '夏至', longitude: 90, month: 6, day: 21 },
  { name: '小暑', longitude: 105, month: 7, day: 7 },
  { name: '大暑', longitude: 120, month: 7, day: 23 },
  { name: '立秋', longitude: 135, month: 8, day: 7 },
  { name: '处暑', longitude: 150, month: 8, day: 23 },
  { name: '白露', longitude: 165, month: 9, day: 7 },
  { name: '秋分', longitude: 180, month: 9, day: 23 },
  { name: '寒露', longitude: 195, month: 10, day: 8 },
  { name: '霜降', longitude: 210, month: 10, day: 23 },
  { name: '立冬', longitude: 225, month: 11, day: 7 },
  { name: '小雪', longitude: 240, month: 11, day: 22 },
  { name: '大雪', longitude: 255, month: 12, day: 7 },
  { name: '冬至', longitude: 270, month: 12, day: 22 },
]

const norm360 = (deg) => ((deg % 360) + 360) % 360
const norm180 = (deg) => {
  const value = norm360(deg)
  return value > 180 ? value - 360 : value
}

const toJulianDay = (date) => date.getTime() / DAY_MS + 2440587.5
const fromJulianDay = (jd) => new Date((jd - 2440587.5) * DAY_MS)

/** 太阳视黄经（度） */
function sunApparentLongitude(jd) {
  const T = (jd - 2451545) / 36525
  const meanLongitude = 280.46646 + 36000.76983 * T + 0.0003032 * T * T
  const meanAnomaly = 357.52911 + 35999.05029 * T - 0.0001537 * T * T
  const equation =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(meanAnomaly * RAD) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * meanAnomaly * RAD) +
    0.000289 * Math.sin(3 * meanAnomaly * RAD)
  const node = 125.04 - 1934.136 * T
  return norm360(meanLongitude + equation - 0.00569 - 0.00478 * Math.sin(node * RAD))
}

/** 求太阳视黄经等于目标值的时刻（太阳每日约行 0.9856°） */
function termInstant(year, term) {
  let jd = toJulianDay(new Date(Date.UTC(year, term.month - 1, term.day)))
  for (let i = 0; i < 8; i += 1) {
    jd -= norm180(sunApparentLongitude(jd + DELTA_T) - term.longitude) / 0.9856
  }
  return fromJulianDay(jd)
}

const termCache = new Map()

/** 某公历年的二十四节气时刻（按时间升序） */
export function solarTerms(year) {
  if (!termCache.has(year)) {
    termCache.set(year, TERMS.map((term) => ({ name: term.name, date: termInstant(year, term) })))
  }
  return termCache.get(year)
}

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

/** 今天或之后最近的一个节气，days 为距离今天的天数（当天为 0） */
export function nextSolarTerm(now = new Date()) {
  const today = startOfDay(now).getTime()
  const year = now.getFullYear()
  const found = [...solarTerms(year), ...solarTerms(year + 1)].find(
    (term) => startOfDay(term.date).getTime() >= today,
  )
  return { name: found.name, date: found.date, days: Math.round((startOfDay(found.date).getTime() - today) / DAY_MS) }
}

/** 当天若为节气日则返回节气名，否则返回空串 */
export function solarTermOfDay(now = new Date()) {
  const today = startOfDay(now).getTime()
  const hit = solarTerms(now.getFullYear()).find((term) => startOfDay(term.date).getTime() === today)
  return hit ? hit.name : ''
}

/** 年内第几天 */
export function dayOfYear(date) {
  const year = date.getFullYear()
  return Math.round((Date.UTC(year, date.getMonth(), date.getDate()) - Date.UTC(year, 0, 0)) / DAY_MS)
}

/** 年内周次：按每 7 天一周向上取整 */
export function yearWeek(date) {
  return Math.ceil(dayOfYear(date) / 7)
}

/** ISO 8601 周次（周一为一周起点） */
export function isoWeek(date) {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const weekday = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - weekday)
  const yearStart = Date.UTC(target.getUTCFullYear(), 0, 1)
  return Math.ceil(((target.getTime() - yearStart) / DAY_MS + 1) / 7)
}
