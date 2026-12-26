import { App } from 'antd'
import { Coffee, FileText, Heart, House, Mail, ShieldCheck, Users } from 'lucide-react'
import '@/styles/AboutSection.css'

const REPO_URL = 'https://gitee.com/lwz0319/itab-link'
const ISSUES_URL = 'https://gitee.com/lwz0319/itab-link/issues'

/** 列表行的小图标磁贴：按条目配色的渐变底 + 白色字形（底色样式见 global.css 的 .glyph-tile），solid 表示字形整体填实 */
function RowGlyph({ icon: Glyph, hue, solid }) {
  return (
    <span className="glyph-tile about-glyph" style={{ '--hue': hue, '--tile-size': '20px' }} aria-hidden="true">
      <Glyph className={solid ? 'is-solid' : undefined} />
    </span>
  )
}

/** 右上角外链小箭头 */
function ExternalArrow() {
  return (
    <svg className="about-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M3.2 8.8 8.8 3.2M4.4 3.2h4.4v4.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Bilibili 与微信的品牌图标 */
function BrandIcon({ type }) {
  if (type === 'wechat') {
    return (
      <span className="about-brand is-wechat" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path
            d="M9.2 4.6c-3.1 0-5.6 1.9-5.6 4.3 0 1.4.8 2.6 2 3.4l-.5 1.8 2-1c.7.2 1.4.3 2.1.3 3.1 0 5.6-1.9 5.6-4.3S12.3 4.6 9.2 4.6Z"
            fill="currentColor"
          />
          <path
            d="M15.4 9.5c-2.8 0-5 1.8-5 4 0 2.2 2.2 4 5 4 .6 0 1.2-.1 1.7-.3l1.8 1-.4-1.7c1-.8 1.7-1.8 1.7-3 0-2.2-2.1-4-4.8-4Z"
            fill="currentColor"
            stroke="#07c160"
            strokeWidth="1.3"
          />
          <circle cx="7.5" cy="7.6" r=".75" fill="#07c160" />
          <circle cx="10.9" cy="7.6" r=".75" fill="#07c160" />
          <circle cx="13.6" cy="13.1" r=".65" fill="#07c160" />
          <circle cx="16.9" cy="13.1" r=".65" fill="#07c160" />
        </svg>
      </span>
    )
  }
  return (
    <span className="about-brand is-bilibili" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <rect x="3" y="6.4" width="18" height="12.2" rx="3.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M8.5 4.3 10.3 6.4M15.5 4.3 13.7 6.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="9" cy="12" r="1.15" fill="currentColor" />
        <circle cx="15" cy="12" r="1.15" fill="currentColor" />
        <path d="M9.6 15.1c1.5.8 3.3.8 4.8 0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </span>
  )
}

export default function AboutSection() {
  const { modal } = App.useApp()

  const showInfo = (title, content) => {
    modal.info({
      title,
      content: <div className="about-modal-text">{content}</div>,
      okText: '知道了',
      centered: true,
    })
  }

  const showCommunity = (name, description) => {
    showInfo(
      name,
      <>
        <p>{description}</p>
        <p>
          可前往项目主页提交 Issue 联系作者：
          <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">
            {ISSUES_URL}
          </a>
        </p>
      </>,
    )
  }

  const showAcknowledgements = () => {
    showInfo(
      '特别鸣谢',
      <>
        <p>感谢以下开源项目与公共服务让这个项目成为可能：</p>
        <p>React、Vite、Ant Design、Lucide 图标、dayjs；天气数据来自 Open-Meteo，热搜数据来自今日热榜，壁纸来自必应壁纸、Wallhaven、Deepin 壁纸与 jsDelivr。</p>
        <p>也感谢每一位关注和支持 iTab 的用户。</p>
      </>,
    )
  }

  const showPrivacy = () => {
    showInfo(
      '隐私政策',
      <>
        <p>所有配置（布局、小组件设置、书签、壁纸、备忘录、分组等）仅保存在当前浏览器的 localStorage 中，不会上传到任何服务器。</p>
        <p>外部请求仅用于天气、热搜榜、壁纸库与站点图标等公开数据服务，以及你主动配置的 WebDAV 备份。</p>
        <p>导出的配置文件与同步码会自动剥离壁纸数据和 WebDAV 授权码。</p>
      </>,
    )
  }

  const showDisclaimer = () => {
    showInfo(
      '免责声明',
      <>
        <p>本项目仅用于个人学习与日常使用，与任何第三方商标或服务无隶属关系。</p>
        <p>天气、热搜、壁纸等外部数据来源于公开接口，仅供参考，不保证其准确性、完整性与可用性。</p>
        <p>请勿将本项目用于任何违法违规用途。</p>
      </>,
    )
  }

  return (
    <div className="about-section">
      <a className="about-card about-row is-accent" href={ISSUES_URL} target="_blank" rel="noopener noreferrer">
        <span className="about-label">我要反馈</span>
        <ExternalArrow />
      </a>

      <section className="about-group">
        <h3 className="about-group-title">我们在这里</h3>
        <div className="about-grid">
          <button
            type="button"
            className="about-card about-row"
            onClick={() => showCommunity('Bilibili', 'Bilibili 账号暂未开通，后续动态会在项目主页公布。')}
          >
            <BrandIcon type="bilibili" />
            <span className="about-label">Bilibili</span>
          </button>
          <button
            type="button"
            className="about-card about-row"
            onClick={() => showCommunity('公众号', '公众号暂未配置，可先通过项目主页了解项目动态。')}
          >
            <BrandIcon type="wechat" />
            <span className="about-label">公众号</span>
          </button>
        </div>
      </section>

      <section className="about-group">
        <h3 className="about-group-title">加入官方群</h3>
        <div className="about-grid">
          <button
            type="button"
            className="about-card about-row"
            onClick={() => showCommunity('微信群', '微信群二维码暂未提供，可在项目主页提交 Issue 联系作者。')}
          >
            <BrandIcon type="wechat" />
            <span className="about-label">微信群</span>
          </button>
          <button
            type="button"
            className="about-card about-row"
            onClick={() => showCommunity('QQ群', 'QQ 群暂未开放，可在项目主页提交 Issue 联系作者。')}
          >
            <span className="about-emoji" aria-hidden="true">
              🐧
            </span>
            <span className="about-label">QQ群</span>
          </button>
        </div>
      </section>

      <section className="about-group">
        <h3 className="about-group-title">鼓励一下我吧</h3>
        <div className="about-card about-list">
          <a className="about-row" href={REPO_URL} target="_blank" rel="noopener noreferrer">
            <RowGlyph icon={Heart} hue={350} solid />
            <span className="about-label">给iTab一个好评</span>
            <ExternalArrow />
          </a>
          <button
            type="button"
            className="about-row"
            onClick={() =>
              showInfo('请作者喝杯咖啡', <p>感谢支持！当前暂未开通赞助渠道，给项目点个 Star 就是最好的鼓励。</p>)
            }
          >
            <RowGlyph icon={Coffee} hue={28} />
            <span className="about-label">请作者喝杯咖啡</span>
          </button>
        </div>
      </section>

      <section className="about-group">
        <h3 className="about-group-title">特别鸣谢</h3>
        <div className="about-card about-list">
          <button type="button" className="about-row" onClick={showAcknowledgements}>
            <RowGlyph icon={Users} hue={262} />
            <span className="about-label">查看名单</span>
          </button>
        </div>
      </section>

      <section className="about-group">
        <h3 className="about-group-title">关于我们</h3>
        <div className="about-card about-list">
          <a className="about-row" href={REPO_URL} target="_blank" rel="noopener noreferrer">
            <RowGlyph icon={House} hue={205} />
            <span className="about-label">应用官网</span>
            <ExternalArrow />
          </a>
          <a className="about-row" href={ISSUES_URL} target="_blank" rel="noopener noreferrer">
            <RowGlyph icon={Mail} hue={190} />
            <span className="about-label">联系我们</span>
            <ExternalArrow />
          </a>
          <button type="button" className="about-row" onClick={showPrivacy}>
            <RowGlyph icon={ShieldCheck} hue={152} />
            <span className="about-label">隐私政策</span>
            <ExternalArrow />
          </button>
          <button type="button" className="about-row" onClick={showDisclaimer}>
            <RowGlyph icon={FileText} hue={32} />
            <span className="about-label">免责声明</span>
            <ExternalArrow />
          </button>
        </div>
      </section>

      <section className="about-group">
        <h3 className="about-group-title">备案信息</h3>
        <div className="about-card about-record">陕ICP备2024024263号-2</div>
      </section>
    </div>
  )
}
