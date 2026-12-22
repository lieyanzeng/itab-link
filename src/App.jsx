import { useCallback, useEffect, useState } from 'react'
import { App as AntApp, ConfigProvider as AntConfigProvider, theme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import Background from './components/Background'
import TopBar from './components/TopBar'
import Hero from './components/Hero'
import WidgetBoard from './components/WidgetBoard'
import SettingsDrawer from './components/SettingsDrawer'
import { useConfig } from './store/ConfigContext'

dayjs.locale('zh-cn')

export default function App() {
  const { config, update } = useConfig()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState('wallpaper')

  const openSettings = useCallback((tab = 'wallpaper') => {
    setSettingsTab(tab)
    setSettingsOpen(true)
  }, [])

  const isDark = config.theme !== 'light'

  // 让 Drawer、Modal 等 Portal 节点也能读取到主题变量
  useEffect(() => {
    document.body.dataset.theme = isDark ? 'dark' : 'light'
  }, [isDark])

  return (
    <AntConfigProvider
      locale={zhCN}
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: '#5b8cff',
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
        <div className="app" data-theme={config.theme} data-minimal={config.minimal ? 'true' : 'false'}>
          <Background />
          <div className="app-inner">
            <TopBar onOpenSettings={openSettings} />
            <Hero />
            <WidgetBoard onOpenSettings={openSettings} />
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
          />
        </div>
      </AntApp>
    </AntConfigProvider>
  )
}
