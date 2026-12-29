import { normalizeWidgetSizeKey, WIDGETS } from '../config/widgets'
import { normalizeBoardIcons } from './folders'

/** 规整分组的尺寸表：只保留 5 种合法尺寸 key（1x1/2x1/1x2/2x2/4x2），旧版其他 key 自动归一化 */
function normalizeLayoutSizes(sizes, baseSizes) {
  return Object.fromEntries(
    WIDGETS.map((item) => {
      const fallbackKey = baseSizes[item.key] || item.layout
      const raw = sizes && typeof sizes === 'object' ? sizes[item.key] : undefined
      return [item.key, normalizeWidgetSizeKey(raw) || fallbackKey]
    })
  )
}

/** 分组图标候选：新增 / 编辑分组弹窗里的快捷选择 */
export const GROUP_ICON_PRESETS = ['🏠', '💼', '📚', '🎨', '🎮', '🛒', '✈️', '💡', '📁', '⭐', '🧩', '🚀']

/** 分组默认图标：图标为空或不是 Emoji 时使用 */
export const DEFAULT_GROUP_ICON = '📁'

/** 单个 Emoji 匹配：支持旗帜、键帽、肤色修饰与 ZWJ 组合（如 👨‍💻） */
const EMOJI_RE = /(?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:[\uFE0F\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}(?:[\uFE0F\u{1F3FB}-\u{1F3FF}])?)*)/u

/**
 * 规整分组图标：只保留首个 Emoji，误输入的文字（如「💼sd」）直接丢弃；
 * 找不到 Emoji 时回退默认图标，避免侧边栏分组项显示多余字符。
 */
export function normalizeGroupIcon(icon) {
  if (typeof icon !== 'string') return DEFAULT_GROUP_ICON
  const match = icon.trim().match(EMOJI_RE)
  return match ? match[0] : DEFAULT_GROUP_ICON
}

/** 小组件显隐表：enabled=true 全开（默认主页），false 全关（新建空白分组） */
export function createWidgetsMap(enabled = true) {
  return Object.fromEntries(WIDGETS.map((item) => [item.key, enabled]))
}

/** 分组默认布局：顺序留空按注册表顺序，尺寸取每个小组件的默认布局 */
export function createLayout() {
  return {
    order: [],
    sizes: Object.fromEntries(WIDGETS.map((item) => [item.key, item.layout])),
    icons: {},
  }
}

let groupSeq = 0

/** 生成分组 id：时间戳 + 自增序号，避免连续创建时重复 */
export function createGroupId() {
  groupSeq += 1
  return `g-${Date.now().toString(36)}${groupSeq.toString(36)}`
}

/** 创建一个字段完整的分组对象 */
export function createGroup({ id = createGroupId(), name = '新分组', icon = DEFAULT_GROUP_ICON, boardIcons, layout, widgets } = {}) {
  const baseLayout = createLayout()
  return {
    id,
    name,
    icon: normalizeGroupIcon(icon),
    boardIcons: normalizeBoardIcons(boardIcons),
    layout: {
      ...baseLayout,
      ...(layout || {}),
      order: Array.isArray(layout?.order) ? layout.order : [],
      sizes: normalizeLayoutSizes(layout?.sizes, baseLayout.sizes),
      icons: layout?.icons && typeof layout.icons === 'object' ? { ...layout.icons } : {},
    },
    widgets: { ...createWidgetsMap(true), ...(widgets || {}) },
  }
}

/** 兼容旧版配置：没有 groups 时把顶层 boardIcons / layout / widgets 收进默认「主页」分组 */
export function migrateLegacyGroups(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw
  if (Array.isArray(raw.groups) && raw.groups.length) return raw
  const next = { ...raw }
  next.groups = [
    createGroup({
      id: 'g-default',
      name: '主页',
      icon: '🏠',
      boardIcons: raw.boardIcons,
      layout: raw.layout,
      widgets: raw.widgets,
    }),
  ]
  next.activeGroupId = 'g-default'
  delete next.boardIcons
  delete next.layout
  delete next.widgets
  return next
}

/** 规整分组数据：补全缺失字段并确保 activeGroupId 指向存在的分组 */
export function normalizeGroups(config) {
  const source = Array.isArray(config.groups) && config.groups.length ? config.groups : null
  const groups = source
    ? source.map((group, index) => {
        const fallback = createGroup({
          id: group?.id || `g-${index + 1}`,
          name: group?.name || `分组 ${index + 1}`,
          icon: group?.icon,
        })
        if (!group || typeof group !== 'object') return fallback
        return {
          ...fallback,
          ...group,
          icon: normalizeGroupIcon(group.icon),
          boardIcons: normalizeBoardIcons(Array.isArray(group.boardIcons) ? group.boardIcons : []),
          layout: {
            ...fallback.layout,
            ...(group.layout && typeof group.layout === 'object' ? group.layout : {}),
            order: Array.isArray(group.layout?.order) ? group.layout.order : [],
            sizes: normalizeLayoutSizes(group.layout?.sizes, fallback.layout.sizes),
            icons: group.layout?.icons && typeof group.layout.icons === 'object' ? { ...group.layout.icons } : {},
          },
          widgets: {
            ...fallback.widgets,
            ...(group.widgets && typeof group.widgets === 'object' ? group.widgets : {}),
          },
        }
      })
    : [createGroup({ id: 'g-default', name: '主页', icon: '🏠' })]
  const activeGroupId = groups.some((group) => group.id === config.activeGroupId) ? config.activeGroupId : groups[0].id
  const next = { ...config, groups, activeGroupId }
  delete next.boardIcons
  delete next.layout
  delete next.widgets
  return next
}

/** 当前选中的分组；activeGroupId 失效时回退到第一个分组 */
export function getActiveGroup(config) {
  const groups = config?.groups || []
  if (!groups.length) return null
  return groups.find((group) => group.id === config.activeGroupId) || groups[0]
}

/** 合并式更新指定分组，返回新的配置对象（配合 ConfigContext.update 使用） */
export function patchGroup(config, groupId, patch) {
  const groups = (config.groups || []).map((group) => {
    if (group.id !== groupId) return group
    const next = { ...group }
    if (patch.name !== undefined) next.name = patch.name
    if (patch.icon !== undefined) next.icon = normalizeGroupIcon(patch.icon)
    if (patch.boardIcons !== undefined) next.boardIcons = patch.boardIcons
    if (patch.widgets !== undefined) next.widgets = { ...(group.widgets || {}), ...patch.widgets }
    if (patch.layout !== undefined) next.layout = { ...(group.layout || {}), ...patch.layout }
    return next
  })
  return { ...config, groups }
}