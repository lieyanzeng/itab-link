export default function Widget({ className = '', title, extra, children, delay = 0 }) {
  return (
    <section className={`widget ${className}`} style={{ animationDelay: `${delay}ms` }}>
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
