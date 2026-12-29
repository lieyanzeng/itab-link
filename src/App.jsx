import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { App as AntApp, ConfigProvider as AntConfigProvider, theme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import Background from './components/Background'
import TopBar from './components/TopBar'
import Hero from './components/Hero'
import GroupBar from './components/GroupBar'
import WidgetBoard from './components/WidgetBoard'
import TodoReminderWatcher from './components/TodoReminderWatcher'
import { useConfig } from './store/ConfigContext'
import { fetchBingToday, formatBingDate } from './services/wallpapers'
import { on } from './utils/events'
import { useLazyMounted } from './utils/lazy'
import { applyAccentPalette, normalizeThemeColor, resolveIsDark, useSystemDark } from './utils/theme'

dayjs.locale('zh-cn')

const SettingsDrawer = lazy(() => import('./components/SettingsDrawer'))
const WallpaperLibrary = lazy(() => import('./components/WallpaperLibrary'))

export default function App() {
  const { config, update, patchConfig } = useConfig()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState('wallpaper')
  const [wallpaperOpen, setWallpaperOpen] = useState(false)
  const settingsMounted = useLazyMounted(settingsOpen)
  const wallpaperMounted = useLazyMounted(wallpaperOpen)
  const systemDark = useSystemDark()
  const bingAttemptRef = useRef('')

  // 首屏静态占位在 React 首次提交后移除，避免与真实界面同时显示
  useEffect(() => {
    document.getElementById('app-boot')?.remove()
  }, [])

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
    if (wp.type !== 'bing') return
    const today = formatBingDate()
    if (wp.image && wp.bingDate === today) return
    if (bingAttemptRef.current === today) return
    bingAttemptRef.current = today
    // 不因 StrictMode 的模拟卸载丢弃请求结果：patch 是幂等的，attemptRef 保证同一天只请求一次
    fetchBingToday()
      .then((item) => {
        if (!item) return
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
      // 两字中文按钮不再自动插空格（「取 消」→「取消」），去掉 antd 的标志性排印
      button={{ autoInsertSpace: false }}
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: themeColor,
          borderRadius: 12,
          // 弹窗 / 抽屉等大面板的圆角
          borderRadiusLG: 18,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
        },
        components: {
          // 面板底色取 global.css 的浮层玻璃 token（描边 / 高光 / 背景模糊在 global.css 里补）
          Modal: { contentBg: 'var(--glass-bg)', headerBg: 'transparent' },
          Drawer: { colorBgElevated: 'var(--glass-bg)' },
        },
      }}
    >
      <AntApp>
        <TodoReminderWatcher />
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

          {settingsMounted && (
            <Suspense fallback={null}>
              <SettingsDrawer
                open={settingsOpen}
                tab={settingsTab}
                onTabChange={setSettingsTab}
                onClose={() => setSettingsOpen(false)}
                onOpenWallpaperLibrary={openWallpaperLibrary}
              />
            </Suspense>
          )}

          {wallpaperMounted && (
            <Suspense fallback={null}>
              <WallpaperLibrary open={wallpaperOpen} onClose={() => setWallpaperOpen(false)} />
            </Suspense>
          )}
        </div>
      </AntApp>
    </AntConfigProvider>
  )
}
