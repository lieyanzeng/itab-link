/**
 * 组件间轻量事件总线：让互不依赖的组件互相触发动作
 * （例如 Dock 的「添加图标」唤起「网页收藏」的新增弹窗）。
 */
const PREFIX = 'itab:'

export function emit(name, detail) {
  window.dispatchEvent(new CustomEvent(`${PREFIX}${name}`, { detail }))
}

export function on(name, handler) {
  const type = `${PREFIX}${name}`
  window.addEventListener(type, handler)
  return () => window.removeEventListener(type, handler)
}
