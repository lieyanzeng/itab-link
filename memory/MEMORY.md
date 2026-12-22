# MEMORY

## itab-newtab（iTab · 新标签页）

- 架构记忆: D:\project\person\itab-link\memory\PROJECT_ARCHITECTURE.md
- 项目定位: 纯前端小组件式新标签页（搜索/收藏/天气/热搜/日历/倒计时/世界时钟/快捷操作），React 18 + Vite 5 + antd 5，无后端无路由，配置存 localStorage 可导出同步码迁移。
- 关键约定: 1) 配置只经 `store/ConfigContext.jsx` 的 useConfig（update/patchConfig）读写，业务禁直碰 localStorage 2) 小组件必须套 `components/Widget.jsx` 并在 `WidgetBoard.jsx` 的 ORDER 注册（四触点）3) 2 空格缩进/单引号/无分号，注释与 UI 中文，antd 消息只从 App.useApp() 取
- 复用模式入口: memory/PROJECT_ARCHITECTURE.md 第 7 章（8 条，新增小组件前必读 7.1 四触点注册制）
- 校验记录: 2026-12-22
- 生成时间: 2026-12-22
