import { useEffect, useMemo, useState } from 'react'
import { Calendar, Modal } from 'antd'
import { CalendarOutlined, CloseOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useConfig } from '../store/ConfigContext'
import { dayAlmanac, dayLabel } from '../services/almanac'
import { WEEK_TEXT } from '../utils/format'

/**
 * 日期详情弹窗：左侧月历（日期下标节日 / 节气 / 农历），右侧当日黄历。
 * 纯展示弹窗不含表单，因此不套 LIGHT_MODAL_THEME，深浅色跟随全局主题，
 * 并在头部提供「浅色 / 深色」切换（与顶栏共用同一份 config.theme）。
 */
export default function DateDetailModal({ open, value, onClose }) {
  const { config, update } = useConfig()
  const isDark = config.theme !== 'light'
  const [active, setActive] = useState(() => dayjs().startOf('day'))

  useEffect(() => {
    if (open) setActive(dayjs(value).startOf('day'))
  }, [open, value])

  const stamp = active.valueOf()
  const detail = useMemo(() => dayAlmanac(active.toDate()), [stamp])
  const isToday = stamp === dayjs().startOf('day').valueOf()

  const renderCell = (current, info) => {
    if (info.type !== 'date') return null
    const label = dayLabel(current.toDate())
    return <span className={`dp-sub is-${label.kind}`}>{label.text}</span>
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={980}
      rootClassName="date-detail-modal"
    >
      <div className="dp">
        <header className="dp-head">
          <div className="dp-head-title">
            <span className="dp-logo">
              <CalendarOutlined />
            </span>
            <span>日历</span>
          </div>
          <div className="dp-head-actions">
            <button type="button" className="dp-text-btn" onClick={() => setActive(dayjs().startOf('day'))}>
              回到今天
            </button>
            <div className="dp-theme" role="group" aria-label="深浅色切换">
              <button
                type="button"
                className={isDark ? '' : 'is-on'}
                aria-pressed={!isDark}
                onClick={() => update({ theme: 'light' })}
              >
                <SunOutlined />
                <span>浅色</span>
              </button>
              <button
                type="button"
                className={isDark ? 'is-on' : ''}
                aria-pressed={isDark}
                onClick={() => update({ theme: 'dark' })}
              >
                <MoonOutlined />
                <span>深色</span>
              </button>
            </div>
            <button type="button" className="dp-close" onClick={onClose} aria-label="关闭">
              <CloseOutlined />
            </button>
          </div>
        </header>

        <div className="dp-body">
          <section className="dp-calendar">
            <Calendar
              fullscreen
              value={active}
              onChange={(next) => setActive(next.startOf('day'))}
              onSelect={(next) => setActive(next.startOf('day'))}
              cellRender={renderCell}
            />
          </section>

          <aside className="dp-detail">
            <div className="dp-detail-head">
              <span className="dp-detail-week">
                {active.format('YYYY-MM-DD')} · {WEEK_TEXT[active.day()]}
                {isToday ? ' · 今天' : ''}
              </span>
              <span className="dp-detail-day">{active.format('DD')}</span>
              <span className="dp-detail-lunar">{detail.lunarText || '农历不可用'}</span>
              <span className="dp-detail-ganzhi">
                {detail.yearName}（{detail.zodiac}）年 {detail.monthName}月 {detail.dayName}日
              </span>
              <span className="dp-detail-meta">
                本年第 {detail.weekOfYear} 周 · 第 {detail.dayOfYear} 天
              </span>
            </div>

            <div className="dp-chips">
              <span className="dp-chip dp-chip--zodiac">
                <i>生肖</i>
                {detail.zodiac}
              </span>
              <span className="dp-chip dp-chip--astro">
                <i>星座</i>
                {detail.constellation}
              </span>
              {detail.festivals.map((name) => (
                <span key={name} className="dp-chip dp-chip--fest">
                  <i>节日</i>
                  {name}
                </span>
              ))}
              {detail.solarTerm && !detail.termFestival && (
                <span className="dp-chip dp-chip--term">
                  <i>节气</i>
                  {detail.solarTerm}
                </span>
              )}
            </div>

            <div className="dp-advice">
              <div className="dp-advice-row">
                <span className="dp-advice-tag is-yi">宜</span>
                <p>{detail.duty.yi.join('　')}</p>
              </div>
              <div className="dp-advice-row">
                <span className="dp-advice-tag is-ji">忌</span>
                <p>{detail.duty.ji.join('　')}</p>
              </div>
            </div>

            <div className="dp-chips">
              <span className="dp-chip">
                <i>值神</i>
                {detail.duty.name}
              </span>
              <span className="dp-chip">
                <i>月相</i>
                {detail.moonPhase || '—'}
              </span>
              <span className="dp-chip">
                <i>物候</i>
                {detail.pentad.name}
              </span>
            </div>

            <dl className="dp-dirs">
              <div>
                <dt>喜神方位</dt>
                <dd>{detail.directions.joy}</dd>
              </div>
              <div>
                <dt>阳贵神方位</dt>
                <dd>{detail.directions.nobleYang}</dd>
              </div>
              <div>
                <dt>阴贵神方位</dt>
                <dd>{detail.directions.nobleYin}</dd>
              </div>
              <div>
                <dt>福神方位</dt>
                <dd>{detail.directions.fortune}</dd>
              </div>
              <div>
                <dt>财神方位</dt>
                <dd>{detail.directions.wealth}</dd>
              </div>
            </dl>

            <p className="dp-note">黄历为本地算法推算，宜忌取建除十二值神的通用条目。</p>
          </aside>
        </div>
      </div>
    </Modal>
  )
}
