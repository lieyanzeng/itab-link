# MEMORY

> ⚠️ 历史索引（2026-12-22）：最新架构记忆见 `.workbuddy/memory/MEMORY.md` 与 `.workbuddy/memory/PROJECT_ARCHITECTURE.md`，本文件仅保留作历史参考。

## itab-newtab（iTab · 新标签页）

- 架构记忆: D:\project\person\itab-link\memory\PROJECT_ARCHITECTURE.md
- 项目定位: 纯前端小组件式新标签页（9 个小组件：搜索/收藏/Dock/天气/热搜/日历/旧历/倒计时/世界时钟），React 18 + Vite 5 + antd 5，无后端无路由，配置存 localStorage 可导出同步码迁移；支持拖拽排序与右键布局。
- 关键约定: 1) 配置只经 `store/ConfigContext.jsx` 的 useConfig（update/patchConfig）读写，业务禁直碰 localStorage 2) 新小组件三触点：`config/widgets.js` WIDGETS 登记 + `WidgetBoard.jsx` NODES 挂载 + 组件套 Widget 壳；布局尺寸/顺序/图标存 `config.layout`；面板自定义图标卡片存 `config.boardIcons`（共享 IconFormDialog 编辑，bi: 键参与拖拽） 3) 2 空格缩进/单引号/无分号，注释与 UI 中文，antd 消息只从 App.useApp() 取；弹窗主题双轨——含表单且无切换的 Modal 才包 LIGHT_MODAL_THEME（现仅小组件角标弹窗；面板图标复用 IconFormDialog 跟随主题），日期详情 / 倒计时配置弹窗跟随主题并在头部挂 ThemeSwitch 写回 config.theme
- 复用模式入口: memory/PROJECT_ARCHITECTURE.md 第 7 章（12 条，新增小组件前必读 7.1 三触点注册制；7.11 尺寸档位适配；7.12 面板图标卡片与共享图标编辑弹窗）
- 校验记录: 2026-12-22（第二次，覆盖 6 个功能提交：注册制重构/Dock+旧历/拖拽排序/antd 化/时钟自定义；第三次，覆盖 6bfc742 后 10 个提交：面板图标卡片/共享图标编辑弹窗/尺寸档位全面落地/收藏图标数值滑杆/书签右键菜单/设置抽屉竖排标签，规模 40→46 文件）；2026-12-22 WebDAV 云端备份（config.webdav + sync.js 三函数 + 同步页 UI；⚠️ 坚果云无 CORS 头纯浏览器不可直连，需 Alist 类 WebDAV 或扩展部署）
- 生成时间: 2026-12-22
