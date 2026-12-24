export default function Widget({ className = '', title, extra, children, delay = 0, style, onClick, size }) {
  /** 尺寸档位：xs/sm/md/lg，决定卡片内的紧凑程度 */
  const tier = size?.tier || 'lg'
  /** 视觉档位：2x2 卡片沿用旧 1x1 方卡样式，1x1 迷你卡使用 is-mini 专属样式 */
  const visual = size?.visual || size?.key
  const sizeClass = visual ? ` is-${visual}` : ''

  return (
    <section
      className={`widget ${className} is-${tier}${sizeClass}`}
      style={{ animationDelay: `${delay}ms`, ...style }}
      onClick={onClick}
    >
      {(title || extra) && (
        <header className={`widget-head ${title ? '' : 'is-end'}`}>
          {title ? <span className="widget-title">{title}</span> : null}
          <span className="widget-extra">{extra}</span>
        </header>
      )}
      <div className="widget-body">{children}</div>
    </section>
  )
}
