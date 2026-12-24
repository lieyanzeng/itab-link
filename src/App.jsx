import { useCallback, useEffect, useRef, useState } from 'react'
import { App as AntApp, ConfigProvider as AntConfigProvider, theme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import Background from './components/Background'
import TopBar from './components/TopBar'
import Hero from './components/Hero'
import GroupBar from './components/GroupBar'
import WidgetBoard from './components/WidgetBoard'
import SettingsDrawer from './components/SettingsDrawer'
import WallpaperLibrary from './components/WallpaperLibrary'
import { useConfig } from './store/ConfigContext'
import { fetchBingToday, formatBingDate } from './services/wallpapers'
import { on } from './utils/events'
import { applyAccentPalette, normalizeThemeColor, resolveIsDark, useSystemDark } from './utils/theme'

dayjs.locale('zh-cn')

export default function App() {
  const { config, update, patchConfig } = useConfig()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState('wallpaper')
  const [wallpaperOpen, setWallpaperOpen] = useState(false)
  const systemDark = useSystemDark()
  const bingAttemptRef = useRef('')

  const openSettings = useCallback((tab = 'wallpaper') => {
    setSettingsTab(tab)
    setSettingsOpen(true)
  }, [])

  // 快捷操作 / 顶栏等任意位置可通过事件总线直接打开壁纸库
  useEffect(() => on('open-wallpaper-library', () => setWallpaperOpen(true)), [])

  const openWallpaperLibrary = useCallback(() => {
    setSettingsOpen(false)
    setWallpaperOpen(true)
  }, [])

  // 必应「每日自动更新」壁纸：跨天后自动拉取当天必应图，失败时保留当前图片
  useEffect(() => {
    const wp = config.wallpaper || {}
    if (wp.type !== 'bing') return undefined
    const today = formatBingDate()
    if (wp.image && wp.bingDate === today) return undefined
    if (bingAttemptRef.current === today) return undefined
    bingAttemptRef.current = today
    let cancelled = false
    fetchBingToday()
      .then((item) => {
        if (cancelled || !item) return
        patchConfig({
          wallpaper: {
            type: 'bing',
            image: item.full,
            bingDate: item.date || today,
            bingCopyright: item.copyright || '',
          },
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [config.wallpaper?.type, config.wallpaper?.bingDate, config.wallpaper?.image, patchConfig])

  // 跟随系统开关打开时，深浅色由系统偏好决定；否则以 config.theme 为准
  const isDark = resolveIsDark(config.theme, config.followSystem, systemDark)
  const themeColor = normalizeThemeColor(config.themeColor)

  // 让 Drawer、Modal 等 Portal 节点也能读取到主题变量
  useEffect(() => {
    document.body.dataset.theme = isDark ? 'dark' : 'light'
  }, [isDark])

  // 主题色写到根元素：页面与 Portal 节点统一继承 --accent 系列变量
  useEffect(() => {
    applyAccentPalette(themeColor, isDark)
  }, [themeColor, isDark])

  return (
    <AntConfigProvider
      locale={zhCN}
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: themeColor,
          borderRadius: 12,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
        },
        components: {
          Modal: { contentBg: isDark ? '#171b24' : '#ffffff', headerBg: 'transparent' },
          Drawer: { colorBgElevated: isDark ? '#12151c' : '#ffffff' },
        },
      }}
    >
      <AntApp>
        <div className="app" data-theme={isDark ? 'dark' : 'light'} data-minimal={config.minimal ? 'true' : 'false'}>
          <Background />
          <div className="app-inner">
            <TopBar onOpenSettings={openSettings} />
            <Hero onOpenSettings={openSettings} />
            <div className="board-area">
              <GroupBar />
              <WidgetBoard onOpenSettings={openSettings} />
            </div>
            {config.showFooter !== false && (
              <footer className="app-footer">
                <span>iTab · 小组件式新标签页</span>
                <span className="footer-dot" />
                <span>数据仅保存在本机浏览器</span>
              </footer>
            )}
          </div>

          {config.minimal && (
            <button type="button" className="minimal-exit" onClick={() => update({ minimal: false })}>
              退出极简模式
            </button>
          )}

          <SettingsDrawer
            open={settingsOpen}
            tab={settingsTab}
            onTabChange={setSettingsTab}
            onClose={() => setSettingsOpen(false)}
            onOpenWallpaperLibrary={openWallpaperLibrary}
          />

          <WallpaperLibrary open={wallpaperOpen} onClose={() => setWallpaperOpen(false)} />
        </div>
      </AntApp>
    </AntConfigProvider>
  )
}
