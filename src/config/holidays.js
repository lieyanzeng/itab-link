/**
 * 中国法定节假日与调休安排（依据国务院办公厅历年放假通知整理，覆盖 2025–2027 年）。
 * 每个假期记录放假区间（含首尾）与调休上班日；超出数据范围的年份仅按周末判定工作日。
 */

/** 假期区间：name 假期名，start / end 为放假首尾日，workdays 为调休上班日 */
const HOLIDAY_RANGES = [
  // 2025 年
  { name: '元旦', start: '2025-01-01', end: '2025-01-01', workdays: [] },
  { name: '春节', start: '2025-01-28', end: '2025-02-04', workdays: ['2025-01-26', '2025-02-08'] },
  { name: '清明节', start: '2025-04-04', end: '2025-04-06', workdays: [] },
  { name: '劳动节', start: '2025-05-01', end: '2025-05-05', workdays: ['2025-04-27'] },
  { name: '端午节', start: '2025-05-31', end: '2025-06-02', workdays: [] },
  { name: '国庆节', start: '2025-10-01', end: '2025-10-08', workdays: ['2025-09-28', '2025-10-11'] },
  // 2026 年
  { name: '元旦', start: '2026-01-01', end: '2026-01-03', workdays: ['2026-01-04'] },
  { name: '春节', start: '2026-02-15', end: '2026-02-23', workdays: ['2026-02-14', '2026-02-28'] },
  { name: '清明节', start: '2026-04-04', end: '2026-04-06', workdays: [] },
  { name: '劳动节', start: '2026-05-01', end: '2026-05-05', workdays: ['2026-05-09'] },
  { name: '端午节', start: '2026-06-19', end: '2026-06-21', workdays: [] },
  { name: '中秋节', start: '2026-09-25', end: '2026-09-27', workdays: [] },
  { name: '国庆节', start: '2026-10-01', end: '2026-10-07', workdays: ['2026-09-20', '2026-10-10'] },
  // 2027 年
  { name: '元旦', start: '2027-01-01', end: '2027-01-03', workdays: [] },
  { name: '春节', start: '2027-02-05', end: '2027-02-13', workdays: ['2027-01-31', '2027-02-14'] },
  { name: '清明节', start: '2027-04-03', end: '2027-04-05', workdays: [] },
  { name: '劳动节', start: '2027-05-01', end: '2027-05-05', workdays: ['2027-05-08'] },
  { name: '端午节', start: '2027-06-09', end: '2027-06-09', workdays: [] },
  { name: '中秋节', start: '2027-09-15', end: '2027-09-15', workdays: [] },
  { name: '国庆节', start: '2027-10-01', end: '2027-10-07', workdays: ['2027-09-26', '2027-10-09'] },
]

const DAY_MS = 86400000

const pad2 = (value) => String(value).padStart(2, '0')

/** 本地日期 key（YYYY-MM-DD），避免 toISOString 带来的 UTC 时区偏移 */
export function dateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** 解析 YYYY-MM-DD 为本地零点日期 */
function parseKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** 放假日期 → 假期名；调休上班日集合 */
const REST_DAYS = new Map()
const WORK_DAYS = new Set()

HOLIDAY_RANGES.forEach((item) => {
  const cursor = parseKey(item.start)
  const end = parseKey(item.end)
  while (cursor <= end) {
    REST_DAYS.set(dateKey(cursor), item.name)
    cursor.setDate(cursor.getDate() + 1)
  }
  item.workdays.forEach((key) => WORK_DAYS.add(key))
})

/** 当日节假日状态：isRest 法定放假、isWork 调休上班、name 所属假期名 */
export function holidayOf(date) {
  const key = dateKey(date)
  if (REST_DAYS.has(key)) return { isRest: true, isWork: false, name: REST_DAYS.get(key) }
  if (WORK_DAYS.has(key)) return { isRest: false, isWork: true, name: '' }
  return { isRest: false, isWork: false, name: '' }
}

/** 距离某天最近的下一个假期（含进行中的假期）；超出数据范围返回 null */
export function nextHoliday(date) {
  const day = startOfDay(date)
  const today = day.getTime()
  const upcoming = HOLIDAY_RANGES.map((item) => ({
    item,
    start: parseKey(item.start),
    end: parseKey(item.end),
  }))
    .filter((entry) => entry.end.getTime() >= today)
    .sort((a, b) => a.start - b.start)[0]
  if (!upcoming) return null
  const { item, start, end } = upcoming
  const inRange = today >= start.getTime() && today <= end.getTime()
  return {
    name: item.name,
    start,
    end,
    totalDays: Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1,
    inRange,
    dayIndex: inRange ? Math.round((today - start.getTime()) / DAY_MS) + 1 : 0,
    days: inRange ? 0 : Math.round((start.getTime() - today) / DAY_MS),
  }
}

/** 是否为工作日：调休上班日优先，其次排除法定放假日，最后看周一至周五 */
export function isWorkday(date) {
  const key = dateKey(date)
  if (WORK_DAYS.has(key)) return true
  if (REST_DAYS.has(key)) return false
  const week = date.getDay()
  return week !== 0 && week !== 6
}

/** 区间内工作日天数（含首尾，自动按先后排序） */
export function countWorkdays(from, to) {
  let start = startOfDay(from)
  let end = startOfDay(to)
  if (start > end) [start, end] = [end, start]
  let count = 0
  const cursor = new Date(start)
  while (cursor <= end) {
    if (isWorkday(cursor)) count += 1
    cursor.setDate(cursor.getDate() + 1)
  }
  return count
}

/** 从起始日顺推（count 为负则倒推）count 个工作日，不含起始日当天 */
export function addWorkdays(from, count) {
  const step = count >= 0 ? 1 : -1
  let left = Math.abs(count)
  const cursor = startOfDay(from)
  while (left > 0) {
    cursor.setDate(cursor.getDate() + step)
    if (isWorkday(cursor)) left -= 1
  }
  return cursor
}
