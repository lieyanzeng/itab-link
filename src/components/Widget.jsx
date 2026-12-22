export default function Widget({ className = '', title, extra, children, delay = 0, style, onClick, size }) {
  /** 尺寸档位：xs/sm/md/lg/xl，决定卡片内的紧凑程度 */
  const tier = size?.tier || 'lg'
  const sizeClass = size?.key ? ` is-${size.key}` : ''

  return (
    <section
      className={`widget ${className} is-${tier}${sizeClass}`}
      style={{ animationDelay: `${delay}ms`, ...style }}
      onClick={onClick}
    >
      {(title || extra) && (
        <header className="widget-head">
          <span className="widget-title">{title}</span>
          <span className="widget-extra">{extra}</span>
        </header>
      )}
      <div className="widget-body">{children}</div>
    </section>
  )
}
