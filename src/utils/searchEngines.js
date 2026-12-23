import { SEARCH_ENGINES } from '../config/defaults'

/** 自定义搜索引擎可选主题色（首项为默认色） */
export const ENGINE_COLORS = ['#2932e1', '#0f8fd6', '#ea4335', '#fb7299', '#ff5000', '#1c6fe8', '#00a870', '#7c5cff', '#f59e0b', '#6e7681']

const BUILTIN_KEYS = new Set(SEARCH_ENGINES.map((item) => item.key))

function cleanText(value, max) {
  return Array.from(String(value ?? '').trim()).slice(0, max).join('')
}

/** 补全协议：未写协议的地址默认按 https:// 处理 */
export function normalizeEngineUrl(url) {
  const raw = String(url ?? '').trim()
  if (!raw) return ''
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) return raw
  return `https://${raw}`
}

export function isBuiltinEngine(key) {
  return BUILTIN_KEYS.has(key)
}

/** 生成自定义引擎唯一 key（时间戳 + 随机串，避免同毫秒重复） */
export function createEngineKey() {
  return `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

/** 把自定义引擎草稿规整为可持久化数据；缺少名称、地址或 %s 占位符返回 null */
export function sanitizeEngine(draft) {
  const name = cleanText(draft?.name, 12)
  const url = normalizeEngineUrl(draft?.url)
  if (!name || !url || !url.includes('%s')) return null
  const shortInput = cleanText(draft?.short, 2)
  const short = (shortInput ? Array.from(shortInput) : Array.from(name).slice(0, 1)).join('').toUpperCase()
  const color = /^#[0-9a-f]{6}$/i.test(String(draft?.color || '')) ? String(draft.color) : ENGINE_COLORS[0]
  const key = cleanText(draft?.key, 64) || createEngineKey()
  return { key, name, short, color, url }
}

/** 配置读取时兜底：过滤历史脏数据，并剔除与内置引擎 key 冲突的项 */
export function normalizeCustomEngines(list) {
  if (!Array.isArray(list)) return []
  const used = new Set(BUILTIN_KEYS)
  const result = []
  list.forEach((item) => {
    const engine = sanitizeEngine(item)
    if (!engine || used.has(engine.key)) return
    used.add(engine.key)
    result.push(engine)
  })
  return result
}

/** 内置 + 自定义引擎合并列表 */
export function getAllEngines(customEngines) {
  return [...SEARCH_ENGINES, ...normalizeCustomEngines(customEngines)]
}

/** 按 key 取引擎，找不到（例如自定义项被删）时回退到第一个内置引擎 */
export function resolveEngine(engines, key) {
  return engines.find((item) => item.key === key) || engines[0] || SEARCH_ENGINES[0]
}

/** 按引擎模板拼装搜索地址：%s 替换为编码后的关键词，模板缺少占位符时直接拼接 */
export function buildSearchUrl(engine, keyword) {
  const encoded = encodeURIComponent(keyword)
  return engine.url.includes('%s') ? engine.url.replaceAll('%s', encoded) : engine.url + encoded
}

/** 校验自定义引擎表单，返回首条错误文案；通过返回空字符串 */
export function validateEngineDraft(draft, engines, editingKey = '') {
  const name = String(draft?.name ?? '').trim()
  if (!name) return '请填写搜索引擎名称'
  if (Array.from(name).length > 12) return '搜索名称最多 12 个字'
  if (engines.some((item) => item.key !== editingKey && item.name.toLowerCase() === name.toLowerCase())) {
    return '已存在同名的搜索引擎'
  }
  const rawUrl = String(draft?.url ?? '').trim()
  if (!rawUrl) return '请填写搜索地址'
  const url = normalizeEngineUrl(rawUrl)
  if (!/^https?:\/\//i.test(url)) return '搜索地址需以 http:// 或 https:// 开头'
  if (!url.includes('%s')) return '搜索地址需包含 %s 作为关键词占位符'
  try {
    // 用示例词替换占位符再解析，提前发现非法域名或路径
    new URL(url.replaceAll('%s', 'test'))
  } catch (error) {
    return '搜索地址格式不正确，请检查后重试'
  }
  return ''
}