> 项目: itab-newtab（iTab · 小组件式新标签页）
> 生成时间: 2026-12-22
> 上次校验: 2026-12-22
> 扫描依据: D:\project\person\itab-link\memory\scan\scan_summary.md

## 0. 快速上手（TL;DR）

- 项目: 纯前端「新标签页 / 起始页」应用 —— 搜索、收藏、天气、热搜、日历、打工倒计时、世界时钟、快捷操作 7 个小组件；无后端、无路由，全部用户数据存浏览器 localStorage。
- 先读: `src/main.jsx` → `src/App.jsx` → `src/store/ConfigContext.jsx` → `src/components/WidgetBoard.jsx`；动手前必读本文第 7 章复用模式。
- 三条最硬约定:
  1. 用户配置只经 `store/ConfigContext.jsx` 暴露的 `useConfig()`（`update` / `patchConfig`）读写，业务代码禁止直接操作 localStorage（导出/存储统计在 `utils/sync.js` 例外）。
  2. 新小组件必须套 `components/Widget.jsx` 卡片壳，并在 `WidgetBoard.jsx` 的 `ORDER` 注册 —— 顺序、显隐、入场延迟由它统一控制。
  3. JSX 组件文件 PascalCase，2 空格缩进、单引号、无分号、LF；注释与 UI 文案用中文；antd 消息只从 `App.useApp()` 取。
- ⚠️ 代码与本文档冲突时，以代码为准，并在第 9 章登记修正。

## 1. 项目定位

- 定位: 浏览器新标签页（起始页）单页应用。打开即提供搜索直达（7 个聚合搜索引擎 + 网址直连）、常用站点收藏、天气、四平台热搜、日历、下班/周末倒计时、世界时钟与极简模式，所有个性化配置保存在本机浏览器，可导出 JSON 文件或同步码跨设备迁移。
- 给谁用: 安装为个人浏览器新标签页的最终用户（中文界面，antd locale zh_CN，`src/App.jsx:13` dayjs 设 zh-cn）。
- 不包含:
  - 后端 / 数据库 / 登录鉴权 —— 无任何服务端代码与请求封装层。
  - 路由 —— 全站单页，页面跳转只有 `window.location.href`（搜索跳转，`src/components/SearchBar.jsx:50`）。
  - 实时热搜 —— 热搜榜是内置示例数据（`src/config/defaults.js:106`，HotListWidget 的 Tooltip 自述「接入后端接口后可展示实时榜单」）。
  - 测试 / lint / CI / git hooks —— 均不存在（扫描工程化信号全 ❌）。
  - 移动端专属组件库 —— 桌面优先布局（12 列网格最大宽 1560px），但有 1180px / 760px 两档响应式断点与 prefers-reduced-motion 降级（`src/styles/global.css:1034`、`:1040`、`:1097`、`src/styles/widgets.css:885`、`:911`）。

## 2. 技术栈与依赖

| 依赖 | 版本 | 角色 | 证据 |
| --- | --- | --- | --- |
| react / react-dom | ^18.3.1 | 运行时核心（全部 18 个 .jsx 均为 React 组件） | `package.json`；`src/main.jsx:9` createRoot |
| antd | ^5.22.5 | 运行时核心（主题接线 + 全部弹层/表单控件） | `src/App.jsx:2`（导入）、`src/App.jsx:36`（主题算法接线）、`src/components/SettingsDrawer.jsx:4`、`src/components/widgets/BookmarksWidget.jsx:2` |
| @ant-design/icons | ^5.5.2 | 领域层依赖（图标，仅组件层使用） | `src/components/TopBar.jsx:2`、`src/components/SettingsDrawer.jsx:6-13` |
| dayjs | ^1.11.13 | 工具层依赖（时间计算与格式化） | `src/App.jsx:5-16`（locale）、`src/components/widgets/CountdownWidget.jsx:2`、`src/components/widgets/CalendarWidget.jsx:3` |
| vite / @vitejs/plugin-react | ^5.4.11 / ^4.3.4 | 构建期依赖（不进产物） | `vite.config.js:1-8`、`package.json` devDependencies |

- 唯一运行时外部 API: Open-Meteo（geocoding + forecast，无需密钥），封装在 `src/services/weather.js`，业务组件不直接 fetch。
- 无状态库（无 redux/zustand）、无路由、无请求库（原生 fetch 一处）。

## 3. 目录与模块边界

| 模块 | 路径 | 职责 | 依赖方向 | 边界依据 |
| --- | --- | --- | --- | --- |
| 入口层 | `src/main.jsx`、`src/App.jsx` | 挂载、antd 主题接线、页面骨架与设置抽屉状态 | → store、components | 只做装配，无业务规则 |
| 状态层 | `src/store/ConfigContext.jsx` | 全局唯一配置 Context + localStorage 持久化 | → config/defaults | 10 个组件经 `useConfig` 读取，无旁路 |
| 配置数据层 | `src/config/defaults.js` | 配置 schema、搜索引擎/壁纸/热搜/书签/世界时钟城市等常量 | 不依赖任何 src 模块 | 纯数据被所有层引用 |
| 服务层 | `src/services/weather.js` | 唯一外部 API（Open-Meteo）+ 降级演示数据 | 不依赖 src 模块 | 仅 WeatherWidget 引用（1 处） |
| 工具层 | `src/utils/format.js`、`src/utils/image.js`、`src/utils/sync.js` | 格式化/URL 判定、图片压缩、导入导出与同步码 | sync → config/defaults | 组件按需 import，utils 之间无相互引用 |
| 组件层 | `src/components/`（8 个）+ `src/components/widgets/`（7 个） | UI 渲染与交互 | → store、config、utils、services | 依赖单向向下，反向不成立 |

- 规模基线（2026-12-22，HEAD 扫描）: 全仓 30 文件；src 23（JSX 18 + JS 5）；JS 2105 行；CSS 1808 行（global.css + widgets.css 两文件）；小组件 7 个；工具模块 3 个。
- 依赖方向验证: store 只被组件层 import（`useConfig` 10 个文件）；`services/weather.js` 仅被 `src/components/widgets/WeatherWidget.jsx:7` import；utils 不 import utils。

## 4. 入口与关键流程

- 入口: `index.html` → `src/main.jsx`（`src/main.jsx:9` `ReactDOM.createRoot(...).render`，StrictMode 包裹）。
- 启动链路: main.jsx → `ConfigProvider`（`src/store/ConfigContext.jsx:44`，挂载时 loadConfig 读 localStorage）→ `App`。
- App 装配（`src/App.jsx`）: `AntConfigProvider`（locale zhCN；`algorithm` 按 `config.theme` 取 dark/default，`src/App.jsx:36`；主色 `#5b8cff`，`src/App.jsx:38`）→ `AntApp` → `.app[data-theme][data-minimal]` 内: `Background` / `TopBar` → `Hero`(时钟+SearchBar) → `WidgetBoard` → footer / `SettingsDrawer`。
- 典型链路 1（改主题）: TopBar 点击 → `update({ theme })` → ConfigContext setState → useEffect 写 localStorage（`src/store/ConfigContext.jsx:48-58`）→ App 的 `isDark` 变化 → ① `document.body.dataset.theme`（`src/App.jsx:29`，让 Drawer/Modal 等 antd Portal 拿到主题）→ ② antd algorithm（`src/App.jsx:36`）→ ③ CSS 变量经 `[data-theme='light']` 选择器切换（`src/styles/global.css:2`、`:16`）。
- 典型链路 2（天气）: WeatherWidget useEffect(city/reloadKey) → `loadWeather`（`src/services/weather.js:132`）→ `fetchLiveWeather`（`:66`，geocoding → forecast 两跳）→ 任一失败 catch → `mockWeather`（`:97`，按城市名+日期做种子的稳定演示数据）→ setData 渲染。
- 典型链路 3（搜索）: SearchBar submit → `looksLikeUrl` ? `normalizeUrl` 直连 : `engine.url` 的 `%s` 替换（`src/components/SearchBar.jsx:43-49`）→ `window.location.href`（`:50`）；关键词写入 `config.search.history`（去重后最多 12 条，`:40-41`）。
- 典型链路 4（导入配置）: SettingsDrawer/QuickActionsWidget 隐藏 `<input type=file>` → `readConfigFile` 校验（`src/utils/sync.js:32-51`）→ `replaceConfig`（与默认配置深合并后整体替换，`src/store/ConfigContext.jsx:67-70`）。

## 5. 工程与代码约定

**构建与运行**

- `npm run dev`（vite `--port 5178`，server.host 0.0.0.0、不自动开浏览器，`vite.config.js:5-7`）；`npm run build`；`npm run preview`（4173）。
- 无 lint / test / CI / git hooks —— 交付前只能静态校验 + 手动回归，结论里不要声称跑过测试。
- `dist/`、`.history/`、`.screenshots/`、`.trae-html-share-packages/` 为构建与编辑器产物，已 gitignore（`.gitignore`），禁止手改。

**硬约定**

- 格式: 缩进 2 空格、单引号、无分号、LF（扫描指纹 + 全部源码目测一致）；行宽实测 p50=30 / p90=77 / max=175，无成文上限约定。
- 组件写法: 文件 PascalCase（.jsx），一律 `export default function Xxx()`；模块级常量 SCREAMING_SNAKE（`SEARCH_ENGINES`、`WALLPAPERS`，`src/config/defaults.js:5`、`:32`），局部变量 camelCase。
- 注释与文案: 中文 JSDoc（`/** ... */`）用于 utils 顶部说明；UI 文案中文；日志统一 `console.warn('[iTab] ...', error)` 前缀（`src/store/ConfigContext.jsx:39`、`:53`、`src/services/weather.js:136`）。
- antd 消息: 只从 `App.useApp()` 取 `message`（4 处: SettingsDrawer、Bookmarks/Weather/QuickActions Widget），禁用静态 `message.xxx` 导入。
- 控件分工: 卡片内小控件用原生 `<button type="button">` + 自定义 class；表单/弹窗/抽屉/开关/滑杆用 antd 组件（Form/Modal/Drawer/Tabs/Popconfirm/Switch/Slider/Segmented）。
- 配置更新: 嵌套段更新一律 `patchConfig({ 段: { 字段: 值 } })` 深合并（`src/components/SettingsDrawer.jsx` 共 14 处调用）；需要基于旧数组/旧值计算时用函数式 `update((current) => ...)`（`src/components/widgets/BookmarksWidget.jsx:28-31`）。
- 主题取值口径: `config.theme !== 'light'` 即暗色（不是 === 'dark'），新代码沿用此判断（`src/App.jsx:20`、`src/components/TopBar.jsx:7`）。
- CSS: 语义颜色一律走 CSS 变量（`--text-1/--text-2/--text-3/--card-bg/--card-border/--chip-bg/--divider/--panel-bg/--accent/--radius-card`，`src/styles/global.css:2-14`），明暗两套只通过 `:root` 与 `[data-theme='light']` 两个变量块定义；装饰性渐变可内联硬编码（壁纸 preset，`src/config/defaults.js:32`）。
- 布局: 面板区 12 列 CSS Grid，最大宽 1560px；每个小组件占位类 `.w-xxx { grid-column: span N }` + 固定高度 412px/242px（`src/styles/widgets.css:2-46`）；1180px/760px 断点收窄栅格（`widgets.css:885`、`:911`）。

**例外**

- `utils/sync.js:105` 硬编码 `'itab.newtab.config.v1'` 字符串而未 import `STORAGE_KEY` —— 既有债务（见第 8 章），新增代码不要模仿。
- SearchBar 用 `update({ search: { ...config.search, engine } })` 展开旧值的写法（`src/components/SearchBar.jsx:36`）是历史写法，新代码嵌套段一律 patchConfig。

## 6. 架构关系与已验证模式

- **全局单例配置 Context** —— 一个 Context 承载全部用户状态（config + 4 个更新 API + storageError）；读侧 `useConfig()` 带 Provider 校验。证据: `src/store/ConfigContext.jsx:44-86`；消费方 10 个文件（App/TopBar/SearchBar/Background/WidgetBoard/SettingsDrawer/Bookmarks/Weather/Countdown/QuickActions）。
- **mergeConfig 递归深合并 = 配置前向兼容机制** —— 旧缓存缺的新字段自动补默认值，多出的自定义字段保留；loadConfig 后强制回写 `version`。证据: `src/store/ConfigContext.jsx:7-27`（mergeConfig）、`:29-42`（loadConfig）、`:67-70`（replaceConfig）。
- **外部请求降级三段式** —— `fetchJson`（AbortController 6s 超时，`src/services/weather.js:38-50`）→ 在线实现 → `loadWeather` catch 落演示数据（`:132-137`）；演示数据用「城市名+日期」做种子保证同日稳定（`:97-99`）。
- **Widget 卡片壳统一** —— 7 个小组件全部经 `components/Widget.jsx` 渲染（title/extra/className/delay 四参），卡片外观只在 widgets.css 定义一次。证据: `src/components/Widget.jsx:1-13`；7 个 widgets 文件均 `import Widget from '../Widget'`。
- **入场延迟错峰** —— WidgetBoard 按 `index * 60ms` 传 delay（`src/components/WidgetBoard.jsx:38`）→ Widget 设 `animationDelay`（`src/components/Widget.jsx:3`）→ widgets.css `widgetIn` 动画。

**已排除的伪模式**

- Factory —— 扫描命中 `createRoot`（`src/main.jsx:9`，React DOM API）与 `createDefaultConfig`（`src/config/defaults.js:181`，普通构造函数），不构成工厂模式。
- MVC —— 扫描对 `src/services/weather.js` 命中 "controller" 来自 `new AbortController()`（`src/services/weather.js:39`），与 MVC 分层无关。

## 7. 复用模式与新增动作

### 7.1 新增小组件（四触点注册制）

- 位置: `src/components/WidgetBoard.jsx:10-16`（ORDER 注册表）、`src/config/defaults.js:181`（createDefaultConfig 的 widgets 显隐段）、`src/components/SettingsDrawer.jsx:16-24`（WIDGET_META 名称/描述）、`src/styles/widgets.css:23-46`（.w-* 栅格）。
- 形态: `ORDER = [{ key, className: 'w-xxx', node: XxxWidget }]`；显隐由 `config.widgets?.[key] !== false` 过滤（`src/components/WidgetBoard.jsx:22`）。「四触点」= ORDER 注册表 / defaults.js widgets 默认值 / SettingsDrawer WIDGET_META / widgets.css 栅格，新建组件文件本身不算触点。
- 作用: 漏掉任一触点会出现「组件渲染了但设置里没开关」「网格里没占位」「重置后默认隐藏」等半成品状态。
- **新增功能时的动作**: ① 新建 `src/components/widgets/XxxWidget.jsx` 并套 `<Widget>`；② WidgetBoard ORDER 加一行；③ defaults.js 的 `widgets` 段加 `key: true`；④ SettingsDrawer WIDGET_META 加条目；⑤ widgets.css 加 `.w-xxx` 的 span 与高度。

### 7.2 Widget 卡片壳

- 位置: `src/components/Widget.jsx:1-13`；用例 `src/components/widgets/HotListWidget.jsx:23-30`。
- 形态: `<Widget className title extra delay>children</Widget>`，卡片头（标题+右侧 extra）与卡片体结构统一。
- 作用: 卡片背景/边框/hover/动画只维护一份；漏壳则新组件样式与其它卡片不一致。
- **新增功能时的动作**: 任何新面板都包 `<Widget>`，不自己写 `<section class="widget">`。

### 7.3 配置读写双 API

- 位置: `src/store/ConfigContext.jsx:58-70`（update/patchConfig/replaceConfig/resetConfig）；嵌套用例 `src/components/SettingsDrawer.jsx:59`、`:253`、`:312`；函数式用例 `src/components/widgets/BookmarksWidget.jsx:28-31`。
- 形态: `update(patch | (current) => next)` 顶层浅合并；`patchConfig({ 段: { 字段: 值 } })` 递归深合并；写入即自动持久化（`src/store/ConfigContext.jsx:48-58`）。
- 作用: 绕过它直接写 localStorage 会丢持久化、错误提示与版本合并逻辑。
- **新增功能时的动作**: 任何「记住用户选择」的需求 = 在 createDefaultConfig 加字段（带默认值）→ 组件里 `useConfig()` → `patchConfig`/`update` 提交。

### 7.4 外部请求降级模板

- 位置: `src/services/weather.js:38-50`（fetchJson 超时）、`:66-95`（在线实现）、`:132-137`（降级出口）。
- 形态: `loadXxx()` 内 try 在线实现，catch 后 `console.warn('[iTab] ...')` 并返回本地稳定 mock；mock 用输入+日期做种子。
- 作用: 外部服务挂掉时页面功能不空白；无此模式则新标签页会出现报错卡片。
- **新增功能时的动作**: 接任何第三方 API 时复制这套三段式（fetchJson 超时 → 在线 → catch 落 mock），并把「演示数据」提示写进 UI extra。

### 7.5 antd 消息与弹层经 App 容器

- 位置: `src/App.jsx:49`（AntApp 容器，配合 `:29` 的 body.dataset.theme 兜底）；取用 `src/components/widgets/WeatherWidget.jsx:11`、`src/components/SettingsDrawer.jsx:28`。
- 形态: `const { message } = App.useApp()`；Modal/Drawer 放组件树内即可吃到主题（另靠 `document.body.dataset.theme` 兜底 Portal 变量，`src/App.jsx:29`）。
- 作用: 静态 `message` 导入会丢主题与上下文。
- **新增功能时的动作**: 需要提示/确认时 `App.useApp()` + antd 组件，不自写 toast。

### 7.6 配置导入导出与同步码

- 位置: `src/utils/sync.js:4-16`（buildExportPayload 剥离本地壁纸）、`:18-30`（downloadConfig）、`:32-51`（readConfigFile 校验）、`:72-95`（ITAB1- 同步码 base64 编解码）。
- 形态: 隐藏 `<input type="file">` + `fileRef.current?.click()` 触发，onChange 后先 `event.target.value = ''` 复位（`src/components/widgets/QuickActionsWidget.jsx:81`）。
- 作用: 导入/导出、容量统计、跨设备迁移逻辑收敛一处，避免各组件各写一份 FileReader。
- **新增功能时的动作**: 涉及配置迁移/备份直接 import `utils/sync.js` 现有函数，并在新入口沿用「隐藏 input + 复位」写法。

### 7.7 图标三级兜底

- 位置: `src/utils/format.js:33-41`（faviconUrl）、`:45-59`（siteLetter）、`:60-64`（letterGradient）；消费 `src/components/widgets/BookmarksWidget.jsx:88-99`（img onError 隐藏 → 字母渐变垫底）。
- 形态: favicon 服务图 → 加载失败隐藏 img → 站名首字母 + 稳定色相渐变。
- 作用: favicon 服务在部分网络不可用时站点卡片不破相。
- **新增功能时的动作**: 新增展示外部站点图标的位置，照抄 BookmarksWidget 的 img + 字母兜底结构。

### 7.8 秒级自刷新定时器

- 位置: `src/components/Hero.jsx:5-13`（useNow 局部 hook）、`src/components/widgets/WorldClockWidget.jsx:31-35`、`src/components/widgets/CountdownWidget.jsx:15-19`。
- 形态: useEffect 内 `setInterval(1s)` + return 清理；初值用惰性 `useState(() => new Date())`。
- 作用: 统一 1s 节拍与卸载清理，避免组件泄漏。
- **新增功能时的动作**: 需要实时刷新的组件复制「setInterval 1s + cleanup」三行式；纯展示用 dayjs/intl 直接格式化，不引入额外时间库。

## 8. 风险、债务与待确认项

- **高风险文件**: `src/store/ConfigContext.jsx` —— 全部用户状态经它持久化，mergeConfig 改坏会静默丢用户配置；`src/config/defaults.js` —— 配置 schema 唯一来源，字段只增不删、新字段必须给默认值（否则旧缓存用户拿不到，见 mergeConfig 逻辑）；`src/components/WidgetBoard.jsx` —— ORDER 同时决定渲染顺序与显隐。
- **风格债务**: `src/utils/sync.js:105` 硬编码 `'itab.newtab.config.v1'` 未复用 `STORAGE_KEY` —— 改存储键时两处必须同步；`src/components/SearchBar.jsx:32` 展开旧值的嵌套更新写法与 patchConfig 并存 —— 改动时顺手统一为 patchConfig，但不要专门重写。
- **外部依赖风险**: Open-Meteo（geocoding-api / api.open-meteo.com）—— 不可用时天气自动降级演示数据，影响面仅天气组件；Google s2 favicon 服务（`src/utils/format.js:33`）—— 部分网络环境不可达，已有字母图标兜底；热搜榜为内置静态示例数据（`src/config/defaults.js:106`），接实时榜单需新增数据源。
- **存储风险**: 壁纸以 dataURL 进 localStorage，超额触发写入失败 —— 已有 storageError 提示链路（`src/store/ConfigContext.jsx:48-58` → `src/components/SettingsDrawer.jsx` 错误提示）；同步码/导出会剥离本地壁纸（`src/utils/sync.js:5-16`），迁移后壁纸不跟随属预期行为。
- **测试覆盖缺口**: 全项目零测试、零 lint、零 CI；回归依赖手动走查（主题切换、小组件开关、导入导出、断网天气）。
- **待确认项**: ⚠️ 推断: 部署形态为「vite build 后以静态产物挂到浏览器新标签页」，依据: 纯静态无服务端、package name `itab-newtab`、无任何部署配置；⚠️ 推断: 搜索跳转用 `window.location.href` 整页跳走是新标签页场景的预期交互（`src/components/SearchBar.jsx:50`），不是缺陷。

## 9. 校验与增量更新记录

| 日期 | 变更 | 覆盖范围 |
| --- | --- | --- |
| 2026-12-22 | 首次生成（project-architecture-memory 全流程：扫描 30 文件 + 全量精读 27 个项目文件——30 文件中除 package-lock 外全部源码与配置；超出技能 25 文件精读预算，因项目仅 30 文件属全量覆盖而非漫游，如实记录） | 全量 |

增量触发提示（改哪些文件要回来更新本文）: `package.json` 依赖 → 第 2 章；`defaults.js` 配置字段 → 第 3/7.3 章；`WidgetBoard.jsx`/新增 widget → 第 6/7.1 章；主题相关 → 第 5 章；新外部 API → 第 2/7.4 章。
