import { ICON_COLORS } from '../config/icons'

/** 图标底色选择行：autoStyle 为「自动」项的底色，value 为当前色 */
export default function IconColorsRow({ value = '', autoStyle, autoLabel, onChange }) {
  return (
    <div className="color-row">
      <button
        type="button"
        className={`color-dot ${value ? '' : 'is-active'}`}
        style={{ background: autoStyle }}
        aria-label={autoLabel}
        onClick={() => onChange('')}
      />
      {ICON_COLORS.map((color) => (
        <button
          type="button"
          key={color}
          className={`color-dot ${value === color ? 'is-active' : ''}`}
          style={{ background: color }}
          aria-label={color}
          onClick={() => onChange(color)}
        />
      ))}
      <label className="color-custom">
        自定义
        <input
          type="color"
          value={value || '#5b8cff'}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    </div>
  )
}
