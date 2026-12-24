/**
 * 面板图标文件夹：拖拽合并 / 重命名 / 解散 / 数据规整等纯数据操作。
 * 数据结构：普通图标 { id, name, url, icon? }；
 * 文件夹 { id, type: 'folder', name, children: [普通图标...] }（不支持嵌套文件夹，子项只存普通图标）。
 */

export const DEFAULT_FOLDER_NAME = '文件夹'
export const FOLDER_NAME_MAX = 16

let iconSeq = 0

/** 生成面板图标 / 文件夹 id：时间戳 + 自增序号，避免同一毫秒内连续合并重复 */
export function createIconId() {
  iconSeq += 1
  return `bi-${Date.now().toString(36)}${iconSeq.toString(36)}`
}

export function isFolder(item) {
  return Boolean(item && typeof item === 'object' && item.type === 'folder')
}

/** 转成纯图标对象（去掉文件夹字段，保证 children 里只存普通图标） */
function plainIcon(item) {
  const { type, children, ...rest } = item || {}
  return { ...rest, id: item?.id || createIconId() }
}

/**
 * 规整面板图标列表：补齐文件夹字段、丢弃空文件夹、单图标文件夹自动解散、文件夹内不嵌套文件夹。
 * 配置读取 / 导入 / 分组规整时调用，保证旧数据与异常导入不会破坏渲染。
 */
export function normalizeBoardIcons(list) {
  if (!Array.isArray(list)) return []
  const next = []
  list.forEach((raw) => {
    if (!raw || typeof raw !== 'object') return
    if (!isFolder(raw)) {
      next.push(raw)
      return
    }
    const children = (Array.isArray(raw.children) ? raw.children : [])
      .filter((child) => child && typeof child === 'object' && !isFolder(child))
      .map(plainIcon)
    if (!children.length) return
    if (children.length === 1) {
      next.push(children[0])
      return
    }
    next.push({
      id: raw.id || createIconId(),
      type: 'folder',
      name: String(raw.name || '').trim().slice(0, FOLDER_NAME_MAX) || DEFAULT_FOLDER_NAME,
      children,
    })
  })
  return next
}

/** 面板（含文件夹内）是否已存在该网址：添加中心判断「已添加」时使用 */
export function boardHasSiteUrl(icons, url) {
  if (!url) return false
  return (icons || []).some((item) => {
    if (isFolder(item)) return (item.children || []).some((child) => child.url === url)
    return item.url === url
  })
}

/**
 * 把 sourceId 拖到 targetId 上合并：
 * - 图标 + 图标 → 在目标位置生成新文件夹（沿用目标 id，看板排序 key 不变，合并后位置稳定）
 * - 图标 → 文件夹：追加进文件夹（added = true）
 * - 文件夹 → 图标 / 文件夹：子项拍平后合并
 * 返回 { boardIcons, folder, added }；无效操作返回 null。
 */
export function mergeBoardIcons(icons, targetId, sourceId) {
  if (!Array.isArray(icons) || !targetId || !sourceId || targetId === sourceId) return null
  const list = normalizeBoardIcons(icons)
  const targetIndex = list.findIndex((item) => item.id === targetId)
  const sourceIndex = list.findIndex((item) => item.id === sourceId)
  if (targetIndex < 0 || sourceIndex < 0) return null
  const target = list[targetIndex]
  const source = list[sourceIndex]
  const sourceChildren = isFolder(source) ? source.children.map(plainIcon) : [plainIcon(source)]
  if (!sourceChildren.length) return null

  const added = isFolder(target)
  const folder = added
    ? {
        ...target,
        name: target.name || DEFAULT_FOLDER_NAME,
        children: [...target.children, ...sourceChildren],
      }
    : {
        id: target.id,
        type: 'folder',
        name: DEFAULT_FOLDER_NAME,
        children: [plainIcon(target), ...sourceChildren],
      }

  const boardIcons = list
    .map((item, index) => (index === targetIndex ? folder : item))
    .filter((_, index) => index !== sourceIndex)
  return { boardIcons, folder, added }
}

/** 重命名文件夹：空名回退默认「文件夹」，超长截断；无变化返回原数组 */
export function renameFolderInIcons(icons, folderId, rawName) {
  const nextName = String(rawName || '').trim().slice(0, FOLDER_NAME_MAX) || DEFAULT_FOLDER_NAME
  let changed = false
  const next = (icons || []).map((item) => {
    if (!isFolder(item) || item.id !== folderId || item.name === nextName) return item
    changed = true
    return { ...item, name: nextName }
  })
  return changed ? next : icons
}

/** 解散文件夹：子图标按原顺序平铺回面板，无匹配文件夹返回 null */
export function ungroupFolderInIcons(icons, folderId) {
  const list = icons || []
  const target = list.find((item) => isFolder(item) && item.id === folderId)
  if (!target) return null
  return list.flatMap((item) => (isFolder(item) && item.id === folderId ? item.children.map(plainIcon) : [item]))
}
