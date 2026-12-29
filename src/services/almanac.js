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

/* ============ 干支 / 黄历（纯计算，供日期详情弹窗使用） ============ */

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const ZODIAC_NAMES = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']

/** 建除十二值神：日支与月支相同为「建」，其后依次顺行 */
const DUTY_NAMES = ['建', '除', '满', '平', '定', '执', '破', '危', '成', '收', '开', '闭']

/** 十二值神的传统通用宜忌（各派黄历条目略有出入） */
const DUTY_ADVICE = {
  '建': { yi: ['出行', '上任', '会友', '上书', '见工'], ji: ['动土', '开仓', '嫁娶', '纳采'] },
  '除': { yi: ['扫舍', '除服', '疗病', '出行', '拆卸'], ji: ['求财', '开市', '嫁娶'] },
  '满': { yi: ['祈福', '祭祀', '结亲', '开市', '交易'], ji: ['服药', '求医', '栽种', '动土'] },
  '平': { yi: ['修饰垣墙', '平治道涂', '祭祀'], ji: ['移徙', '入宅', '嫁娶', '安葬'] },
  '定': { yi: ['嫁娶', '订盟', '纳采', '祭祀', '祈福'], ji: ['诉讼', '出行', '交涉'] },
  '执': { yi: ['祈福', '祭祀', '求子', '结婚', '立约'], ji: ['开市', '交易', '搬家', '出行'] },
  '破': { yi: ['破屋', '坏垣', '治病', '馀事勿取'], ji: ['移徙', '入宅'] },
  '危': { yi: ['祭祀', '祈福', '安床', '出行'], ji: ['登高', '行船', '安葬'] },
  '成': { yi: ['嫁娶', '开市', '入学', '出行', '交易'], ji: ['诉讼', '争执'] },
  '收': { yi: ['纳财', '收账', '入仓', '交易'], ji: ['开市', '安葬', '破土'] },
  '开': { yi: ['开市', '交易', '求职', '入学', '出行'], ji: ['安葬', '破土'] },
  '闭': { yi: ['筑堤', '埋穴', '安葬', '修补'], ji: ['开市', '出行', '嫁娶', '求医'] },
}

/** 二十四节气三候：每候五日，名称依节气先后排列 */
const PENTADS = {
  '立春': ['东风解冻', '蛰虫始振', '鱼陟负冰'],
  '雨水': ['獭祭鱼', '候雁北', '草木萌动'],
  '惊蛰': ['桃始华', '仓庚鸣', '鹰化为鸠'],
  '春分': ['玄鸟至', '雷乃发声', '始电'],
  '清明': ['桐始华', '田鼠化为鴽', '虹始见'],
  '谷雨': ['萍始生', '鸣鸠拂其羽', '戴胜降于桑'],
  '立夏': ['蝼蝈鸣', '蚯蚓出', '王瓜生'],
  '小满': ['苦菜秀', '靡草死', '麦秋至'],
  '芒种': ['螳螂生', '鵙始鸣', '反舌无声'],
  '夏至': ['鹿角解', '蜩始鸣', '半夏生'],
  '小暑': ['温风至', '蟋蟀居壁', '鹰始挚'],
  '大暑': ['腐草为萤', '土润溽暑', '大雨时行'],
  '立秋': ['凉风至', '白露降', '寒蝉鸣'],
  '处暑': ['鹰乃祭鸟', '天地始肃', '禾乃登'],
  '白露': ['鸿雁来', '玄鸟归', '群鸟养羞'],
  '秋分': ['雷始收声', '蛰虫坯户', '水始涸'],
  '寒露': ['鸿雁来宾', '雀入大水为蛤', '菊有黄华'],
  '霜降': ['豺乃祭兽', '草木黄落', '蛰虫咸俯'],
  '立冬': ['水始冰', '地始冻', '雉入大水为蜃'],
  '小雪': ['虹藏不见', '天气上升地气下降', '闭塞而成冬'],
  '大雪': ['鹖鴠不鸣', '虎始交', '荔挺出'],
  '冬至': ['蚯蚓结', '麋角解', '水泉动'],
  '小寒': ['雁北乡', '鹊始巢', '雉始雊'],
  '大寒': ['鸡始乳', '征鸟厉疾', '水泽腹坚'],
}

/** 公历节日（月-日） */
const SOLAR_FESTIVALS = {
  '1-1': '元旦',
  '2-14': '情人节',
  '3-8': '妇女节',
  '3-12': '植树节',
  '4-1': '愚人节',
  '5-1': '劳动节',
  '5-4': '青年节',
  '6-1': '儿童节',
  '7-1': '建党节',
  '8-1': '建军节',
  '9-10': '教师节',
  '10-1': '国庆节',
  '12-24': '平安夜',
  '12-25': '圣诞节',
}

/** 农历节日（月-日） */
const LUNAR_FESTIVALS = {
  '1-1': '春节',
  '1-15': '元宵节',
  '2-2': '龙抬头',
  '5-5': '端午节',
  '7-7': '七夕节',
  '7-15': '中元节',
  '8-15': '中秋节',
  '9-9': '重阳节',
  '12-8': '腊八节',
  '12-23': '小年',
}

/** 既是节气又是节日的两天 */
const TERM_FESTIVALS = { 清明: '清明节', 冬至: '冬至节' }

/** 农历月名 → 月序号 */
const LUNAR_MONTH_NUMBERS = {
  '正月': 1,
  '一月': 1,
  '二月': 2,
  '三月': 3,
  '四月': 4,
  '五月': 5,
  '六月': 6,
  '七月': 7,
  '八月': 8,
  '九月': 9,
  '十月': 10,
  '十一月': 11,
  '冬月': 11,
  '十二月': 12,
  '腊月': 12,
}

const LUNAR_DAY_NAMES = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
]

/** 月相：按农历日约分（初一朔、十五六望、廿二下弦） */
const MOON_PHASES = [
  { max: 1, name: '朔月' },
  { max: 6, name: '蛾眉月' },
  { max: 8, name: '上弦月' },
  { max: 14, name: '盈凸月' },
  { max: 16, name: '望月' },
  { max: 22, name: '亏凸月' },
  { max: 24, name: '下弦月' },
  { max: 29, name: '残月' },
  { max: 30, name: '晦月' },
]

/** 星座分界：从该日起进入对应星座 */
const CONSTELLATIONS = [
  { month: 1, day: 20, name: '水瓶座' },
  { month: 2, day: 19, name: '双鱼座' },
  { month: 3, day: 21, name: '白羊座' },
  { month: 4, day: 20, name: '金牛座' },
  { month: 5, day: 21, name: '双子座' },
  { month: 6, day: 22, name: '巨蟹座' },
  { month: 7, day: 23, name: '狮子座' },
  { month: 8, day: 23, name: '处女座' },
  { month: 9, day: 23, name: '天秤座' },
  { month: 10, day: 24, name: '天蝎座' },
  { month: 11, day: 23, name: '射手座' },
  { month: 12, day: 22, name: '摩羯座' },
]

/** 神煞方位按日干（甲…癸）索引，来源为通用黄历表 */
const GOD_DIRECTIONS = {
  joy: ['东北', '西北', '西南', '正南', '东南', '东北', '西北', '西南', '正南', '东南'],
  wealth: ['东北', '东北', '西南', '西南', '正北', '正北', '正东', '正东', '正南', '正南'],
  fortune: ['东南', '东南', '正东', '正东', '正北', '正南', '西南', '西南', '西北', '正西'],
  nobleYang: ['东北', '正北', '西北', '正西', '西南', '西南', '东北', '东北', '正东', '东南'],
  nobleYin: ['西南', '西南', '正西', '西北', '东北', '正北', '西南', '正南', '东南', '正东'],
}

/** 节令 → 月支：立春起寅月，大雪起子月，小寒起丑月 */
const MONTH_TERM_BRANCH = {
  '立春': 2,
  '惊蛰': 3,
  '清明': 4,
  '立夏': 5,
  '芒种': 6,
  '小暑': 7,
  '立秋': 8,
  '白露': 9,
  '寒露': 10,
  '立冬': 11,
  '大雪': 0,
  '小寒': 1,
}

const JULIAN_EPOCH = 2440588 // 1970-01-01 的儒略日序数

let lunarFormatter = null

/** 农历月日：浏览器不支持中国农历时返回 null（UI 自行降级） */
export function lunarParts(date = new Date()) {
  try {
    if (!lunarFormatter) {
      lunarFormatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' })
    }
    const parts = lunarFormatter.formatToParts(date)
    let monthName = ''
    let day = 0
    parts.forEach((part) => {
      if (part.type === 'month') monthName = part.value
      if (part.type === 'day') day = Number(part.value)
    })
    const plainName = monthName.replace(/^闰/, '')
    return {
      monthName,
      month: LUNAR_MONTH_NUMBERS[plainName] || 0,
      day,
      dayName: LUNAR_DAY_NAMES[day - 1] || '',
    }
  } catch (error) {
    return null
  }
}

/** 干支年序号（0 = 甲子），以立春为界 */
function ganZhiYearIndex(date) {
  const year = date.getFullYear()
  const lichun = solarTerms(year).find((term) => term.name === '立春')
  const today = startOfDay(date).getTime()
  const beforeLichun = lichun ? today < startOfDay(lichun.date).getTime() : false
  const base = beforeLichun ? year - 1 : year
  return (((base - 4) % 60) + 60) % 60
}

/** 干支日序号（0 = 甲子）：儒略日 + 49 对 60 取余 */
function ganZhiDayIndex(date) {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS)
  return (((days + JULIAN_EPOCH + 49) % 60) + 60) % 60
}

/** 某一公历年前后的节令时刻（只取 12 节，升序） */
function monthMarks(year) {
  const marks = []
  const years = [year - 1, year, year + 1]
  years.forEach((item) => {
    solarTerms(item).forEach((term) => {
      if (MONTH_TERM_BRANCH[term.name] !== undefined) marks.push({ name: term.name, date: term.date })
    })
  })
  return marks.sort((a, b) => a.date - b.date)
}

/** 当日所处节令（最近一个不晚于当日的节） */
function activeMonthMark(date) {
  const today = startOfDay(date).getTime()
  let hit = null
  monthMarks(date.getFullYear()).forEach((mark) => {
    if (startOfDay(mark.date).getTime() <= today) hit = mark
  })
  return hit
}

/** 当日所处节气（二十四节气之一） */
function activeTerm(date) {
  const today = startOfDay(date).getTime()
  const marks = []
  const years = [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]
  years.forEach((item) => solarTerms(item).forEach((term) => marks.push(term)))
  marks.sort((a, b) => a.date - b.date)
  let hit = marks[0]
  marks.forEach((mark) => {
    if (startOfDay(mark.date).getTime() <= today) hit = mark
  })
  return hit
}

/** 干支月：月支由节令决定，月干按五虎遁从年干推 */
function ganZhiMonth(date) {
  const mark = activeMonthMark(date)
  const branch = mark ? MONTH_TERM_BRANCH[mark.name] : 2
  const order = (branch - 2 + 12) % 12 // 寅月为 0
  const yearStem = ganZhiYearIndex(date) % 10
  return { stem: (2 + yearStem * 2 + order) % 10, branch }
}

/** 建除十二值神及其宜忌 */
function dutyOf(date) {
  const month = ganZhiMonth(date).branch
  const day = ganZhiDayIndex(date) % 12
  const name = DUTY_NAMES[(day - month + 12) % 12]
  const advice = DUTY_ADVICE[name]
  return { name, yi: advice.yi, ji: advice.ji }
}

/** 七十二候：节气当天起每五日一候 */
function pentadOf(date) {
  const term = activeTerm(date)
  const offset = Math.round((startOfDay(date).getTime() - startOfDay(term.date).getTime()) / DAY_MS)
  const index = Math.min(2, Math.max(0, Math.floor(offset / 5)))
  return { term: term.name, index, name: PENTADS[term.name][index] }
}

/** 星座 */
function constellationOf(date) {
  const month = date.getMonth() + 1
  const day = date.getDate()
  let name = '摩羯座'
  CONSTELLATIONS.forEach((item) => {
    if (month > item.month || (month === item.month && day >= item.day)) name = item.name
  })
  return name
}

/**
 * 当日节日明细（含来源）：solar 公历 / lunar 农历 / term 节气节令；
 * 农历腊月最后一天（次日为正月初一）补「除夕」。
 */
export function festivalDetailsOf(date = new Date()) {
  const list = []
  const solarKey = `${date.getMonth() + 1}-${date.getDate()}`
  if (SOLAR_FESTIVALS[solarKey]) list.push({ name: SOLAR_FESTIVALS[solarKey], kind: 'solar' })
  const lunar = lunarParts(date)
  if (lunar && lunar.month) {
    const lunarKey = `${lunar.month}-${lunar.day}`
    if (LUNAR_FESTIVALS[lunarKey]) list.push({ name: LUNAR_FESTIVALS[lunarKey], kind: 'lunar' })
    if (lunar.day >= 29) {
      const next = lunarParts(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1))
      if (next && next.month === 1 && next.day === 1) list.push({ name: '除夕', kind: 'lunar' })
    }
  }
  const term = solarTermOfDay(date)
  if (TERM_FESTIVALS[term]) list.push({ name: TERM_FESTIVALS[term], kind: 'term' })
  return list
}

/** 当日节日名称：公历节日 + 农历节日 + 清明 / 冬至 */
export function festivalsOf(date = new Date()) {
  return festivalDetailsOf(date).map((item) => item.name)
}

const yearFestivalCache = new Map()

/**
 * 某公历年的全部节日与二十四节气（节日大全用），按日期升序。
 * 清明 / 冬至 已作为节日出现，不再重复收录同名节气。
 */
export function festivalsInYear(year) {
  if (!yearFestivalCache.has(year)) {
    const list = []
    const cursor = new Date(year, 0, 1)
    while (cursor.getFullYear() === year) {
      const date = new Date(cursor)
      festivalDetailsOf(date).forEach((item) => list.push({ ...item, date }))
      const term = solarTermOfDay(date)
      if (term && !TERM_FESTIVALS[term]) list.push({ name: term, kind: 'solarterm', date })
      cursor.setDate(cursor.getDate() + 1)
    }
    yearFestivalCache.set(year, list)
  }
  return yearFestivalCache.get(year)
}

/** 日历格子下方的小字：节日优先，其次节气，最后农历日 */
export function dayLabel(date = new Date()) {
  const festivals = festivalsOf(date)
  if (festivals.length) return { text: festivals[0], kind: 'festival' }
  const term = solarTermOfDay(date)
  if (term) return { text: term, kind: 'term' }
  const lunar = lunarParts(date)
  return { text: lunar ? lunar.dayName : '', kind: 'lunar' }
}

/** 某一天的黄历信息，日期详情弹窗与后续日历扩展共用 */
export function dayAlmanac(date = new Date()) {
  const lunar = lunarParts(date)
  const yearIndex = ganZhiYearIndex(date)
  const dayIndex = ganZhiDayIndex(date)
  const monthIndex = ganZhiMonth(date)
  const dayStem = dayIndex % 10
  const solarTerm = solarTermOfDay(date)
  return {
    date,
    yearName: `${STEMS[yearIndex % 10]}${BRANCHES[yearIndex % 12]}`,
    zodiac: ZODIAC_NAMES[yearIndex % 12],
    monthName: `${STEMS[monthIndex.stem]}${BRANCHES[monthIndex.branch]}`,
    dayName: `${STEMS[dayStem]}${BRANCHES[dayIndex % 12]}`,
    lunarText: lunar ? `${lunar.monthName}${lunar.dayName}` : '',
    constellation: constellationOf(date),
    solarTerm,
    termFestival: TERM_FESTIVALS[solarTerm] || '',
    festivals: festivalsOf(date),
    weekOfYear: isoWeek(date),
    dayOfYear: dayOfYear(date),
    duty: dutyOf(date),
    moonPhase: lunar ? (MOON_PHASES.find((item) => lunar.day <= item.max) || { name: '' }).name : '',
    pentad: pentadOf(date),
    directions: {
      joy: GOD_DIRECTIONS.joy[dayStem],
      wealth: GOD_DIRECTIONS.wealth[dayStem],
      fortune: GOD_DIRECTIONS.fortune[dayStem],
      nobleYang: GOD_DIRECTIONS.nobleYang[dayStem],
      nobleYin: GOD_DIRECTIONS.nobleYin[dayStem],
    },
  }
}
