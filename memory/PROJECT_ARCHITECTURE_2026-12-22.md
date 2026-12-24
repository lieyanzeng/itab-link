> ⚠️ 历史版本（2026-12-22）：最新架构记忆已迁移至 `D:\project\person\itab-link\.workbuddy\memory\PROJECT_ARCHITECTURE.md`，本文件仅保留作历史参考，行号/行数可能与当前代码不一致。
>
> 项目: itab-newtab（iTab · 小组件式新标签页）
> 生成时间: 2026-12-22
> 上次校验: 2026-12-22（第三次校验，覆盖 6bfc742 之后 10 个功能提交；规模与行数按新扫描刷新）
> 扫描依据: D:\project\person\itab-link\memory\scan\scan_summary.md

## 0. 快速上手（TL;DR）

- 项目: 纯前端「新标签页 / 起始页」应用 —— 9 个小组件（天气、热搜、下班倒计时、旧历、Dock、网页收藏、日历、快捷操作、世界时钟）；无后端、无路由，全部用户数据存浏览器 localStorage。
- 先读: `src/main.jsx` → `src/App.jsx` → `src/store/ConfigContext.jsx` → `src/config/widgets.js`（注册表）→ `src/components/WidgetBoard.jsx`；动手前必读本文第 7 章复用模式。
- 三条最硬约定:
  1. 用户配置只经 `store/ConfigContext.jsx` 暴露的 `useConfig()`（`update` / `patchConfig`）读写，业务代码禁止直接操作 localStorage（导出/存储统计在 `utils/sync.js` 例外）。
  2. 新小组件走「三触点注册制」：① 新建 `components/widgets/XxxWidget.jsx` 并套 `Widget.jsx` 卡片壳 ② 在 `config/widgets.js` 的 `WIDGETS` 登记（顺序/名称/默认布局）③ 在 `WidgetBoard.jsx` 的 `NODES` 挂载。禁止在组件里自建注册数据。
  3. JSX 组件文件 PascalCase，2 空格缩进、单引号、无分号、LF；注释与 UI 文案用中文；antd 消息只从 `App.useApp()` 取；配置型 Modal 需包 `LIGHT_MODAL_THEME` 浅色主题。
- ⚠️ 代码与本文档冲突时，以代码为准，并在第 9 章登记修正。

## 1. 项目定位

- 定位: 浏览器新标签页（起始页）单页应用。打开即提供搜索直达（7 个聚合搜索引擎 + 网址直连）、常用站点收藏（分类/自定义图标）、Dock 图标栏（书签管理/分类文件夹/固定站点）、天气、五平台热搜（微信/抖音/微博/百度/知乎）、日历、旧历（农历/周次/节气）、下班倒计时（发薪日/今日收入/自定义背景字体）、世界时钟与极简模式；支持小组件拖拽排序、右键改布局尺寸/图标/删除。所有个性化配置保存在本机浏览器，可导出 JSON 文件或同步码跨设备迁移。
- 给谁用: 安装为个人浏览器新标签页的最终用户（中文界面，antd locale zh_CN，`src/App.jsx:13` dayjs 设 zh-cn）。
- 不包含:
  - 后端 / 数据库 / 登录鉴权 —— 无任何服务端代码与请求封装层。
  - 路由 —— 全站单页，页面跳转只有 `window.location.href`（搜索跳转，`src/components/SearchBar.jsx:50`；收藏/Dock 链接 `target="_self"`）。
  - 实时热搜 —— 热搜榜是内置示例数据（`src/config/defaults.js:141`，HotListWidget 的 Tooltip 自述「接入后端接口后可展示实时榜单」）。
  - 测试 / lint / CI / git hooks —— 均不存在（扫描工程化信号全 ❌）。
  - 移动端专属组件库 —— 桌面优先布局（12 等分栅格最大宽 1560px，`src/styles/global.css:188`），有 1180px / 760px（`src/styles/global.css:1042`、`:1048`）与 860px（`src/styles/widgets.css:2432`）响应式断点。

## 2. 技术栈与依赖

| 依赖 | 版本 | 角色 | 证据 |
| --- | --- | --- | --- |
| react / react-dom | ^18.3.1 | 运行时核心（全部 21 个 .jsx 均为 React 组件） | `package.json`；`src/main.jsx` createRoot |
| antd | ^5.22.5 | 运行时核心（主题接线 + 全部弹层/表单控件：Form/AutoComplete/TimePicker/Popover/Checkbox/Radio/Select/InputNumber/Segmented 等） | `src/App.jsx:2`、`src/components/SettingsDrawer.jsx:2`、`src/components/widgets/BookmarksWidget.jsx:2`、`src/components/widgets/CountdownWidget.jsx:3` |
| @ant-design/icons | ^5.5.2 | 领域层依赖（图标，仅组件层使用） | `src/components/TopBar.jsx:2`、`src/components/SettingsDrawer.jsx:4-11` |
| dayjs | ^1.11.13 | 工具层依赖（时间计算与格式化：Calendar/QuickActions/Countdown 三个小组件 + App locale 接线） | `src/App.jsx:4-6`、`src/components/widgets/CalendarWidget.jsx:3`、`src/components/widgets/QuickActionsWidget.jsx:78`、`src/components/widgets/CountdownWidget.jsx:2` |
| vite / @vitejs/plugin-react | ^5.4.11 / ^4.3.4 | 构建期依赖（不进产物） | `vite.config.js`、`package.json` devDependencies |

- 外部 API 共两类: ① Open-Meteo（geocoding + forecast，无需密钥）封装在 `src/services/weather.js`；② Google s2 favicon 服务（`src/utils/format.js:30`）。业务组件不直接 fetch。
- 无状态库（无 redux/zustand）、无路由、无请求库（原生 fetch 一处）；节气/农历等纯计算自实现（`src/services/almanac.js` 太阳视黄经迭代 + `Intl` 中文农历，`src/utils/format.js:20`），未引入农历库。

## 3. 目录与模块边界

| 模块 | 路径 | 职责 | 依赖方向 | 边界依据 |
| --- | --- | --- | --- | --- |
| 入口层 | `src/main.jsx`、`src/App.jsx` | 挂载、antd 主题接线、页面骨架与设置抽屉状态 | → store、components | 只做装配，无业务规则 |
| 状态层 | `src/store/ConfigContext.jsx` | 全局唯一配置 Context + localStorage 持久化 | → config/defaults | `useConfig` 消费方 12 个文件，无旁路 |
| 注册表数据层 | `src/config/widgets.js` | 小组件注册表（key/名称/描述/className/默认布局）、尺寸预设 `WIDGET_SIZES`、旧尺寸兼容映射 | 纯数据不引用组件（文件头自述防循环依赖） | 被 defaults.js / WidgetBoard / SettingsDrawer 三方读取 |
| 配置数据层 | `src/config/defaults.js`、`src/config/icons.js` | defaults: 配置 schema（createDefaultConfig）与各段常量（含 boardIcons 段、收藏图标尺寸 BOOKMARK_ICON_SIZE）；icons: 图标编辑共享常量（ICON_MODES/EMOJI_PRESETS/ICON_COLORS，收藏与面板图标共用） | 仅 import widgets.js | 纯数据被所有层引用 |
| 服务层 | `src/services/weather.js`、`src/services/almanac.js` | weather: Open-Meteo + 降级演示数据；almanac: 节气/周次纯计算（带 per-year 缓存） | 不依赖 src 模块 | weather 仅 WeatherWidget 引用；almanac 仅 AlmanacWidget/CountdownWidget 引用 |
| 工具层 | `src/utils/format.js`、`image.js`、`sync.js`、`events.js`、`widgetSize.js` | 格式化/URL 判定、图片压缩、导入导出与同步码、组件间事件总线、尺寸 key→cols/rows/档位解析 | sync → config/defaults；events 零依赖；widgetSize → config/widgets | utils 之间无相互引用 |
| 图标组件层 | `src/components/BookmarkIcon.jsx`、`WeatherIcon.jsx` | 收藏图标四级兜底渲染 / 手绘 SVG 天气图标 | → utils/format | 被 Bookmarks/Dock/Weather 复用，无状态侵入 |
| 组件层 | `src/components/`（13 个，含 IconFormDialog/IconColorsRow/ThemeSwitch/DateDetailModal 跨域共用件）+ `src/components/widgets/`（9 个） | UI 渲染与交互 | → store、config、utils、services | 依赖单向向下，反向不成立 |

- 规模基线（2026-12-22 第三次扫描，HEAD ecfdfb5）: 全仓 46 文件；JS/JSX 36 文件 4997 行（src 内 35 个 = 25 .jsx + 10 .js，另 vite.config.js）；CSS 2 文件（global.css 物理 975 行、widgets.css 物理 3300 行）；小组件 9 个；utils 模块 5 个（新增 widgetSize.js）。
- 依赖方向验证: store 只被组件层与 App import（12 个文件）；`services/weather.js` 仅被 `src/components/widgets/WeatherWidget.jsx:7` import；`services/almanac.js` 仅被 AlmanacWidget 与 CountdownWidget import；utils 不 import utils。

## 4. 入口与关键流程

- 入口: `index.html` → `src/main.jsx`（ReactDOM.createRoot + StrictMode）。
- 启动链路: main.jsx → `ConfigProvider`（`src/store/ConfigContext.jsx`，挂载时 loadConfig 读 localStorage）→ `App`。
- App 装配（`src/App.jsx`）: `AntConfigProvider`（locale zhCN；`algorithm` 按 `config.theme` 取 dark/default，`src/App.jsx:36`；主色 `#5b8cff`，`:38`；Modal/Drawer 深浅底色 token，`:44-45`）→ `AntApp`（`:49`）→ `.app[data-theme][data-minimal]` 内: `Background` / `TopBar` → `Hero`(时钟+SearchBar) → `WidgetBoard` → footer / `SettingsDrawer`。
- 典型链路 1（改主题）: TopBar 点击 → `update({ theme })` → ConfigContext setState → useEffect 写 localStorage → App 的 `isDark` 变化 → ① `document.body.dataset.theme`（`src/App.jsx:29`，让 Drawer/Modal 等 antd Portal 拿到主题）→ ② antd algorithm（`:36`）→ ③ CSS 变量按作用域切换（暗色是 `:root` 与 `.app` 默认值；浅色经 `[data-theme='light']`、`body[data-theme='light']`、`.app[data-theme='light']` 三个作用域覆盖，`src/styles/global.css:20`、`:60`、`:155`）。
- 典型链路 2（小组件渲染与布局）: `WidgetBoard` 读 `WIDGETS` 注册表 + `NODES` 映射（`src/components/WidgetBoard.jsx:18-28`）→ `ordered` 按 `config.layout.order`（拖拽保存的顺序）重排，其余按注册表顺序追加（`:62-67`）→ `config.widgets?.[key] !== false` 过滤显隐（`:69`）→ `resolveSize` 取尺寸：新预设 key（`WIDGET_SIZES`）→ 旧 legacy 映射（`LEGACY_WIDGET_SIZES`）→ 注册表 `size` 栅格兜底（`:41-48`）→ `.widget-slot` 内联宽度（12 等分 × `--w-cols`，`src/styles/widgets.css:37-40`）。
- 典型链路 3（拖拽排序/右键菜单）: 卡片 HTML5 drag 事件 → `moveWidget` splice 数组 → `patchConfig({ layout: { order } })`（`src/components/WidgetBoard.jsx:96-102`）；右键 `openContextMenu` → createPortal 到 body 的 `.widget-context-menu`（`:221`）→ 选尺寸 `applySize` / 编辑图标 `saveIcon` / 删除 `removeWidget`，全部落 `config.layout.*`（`:148-172`）。
- 典型链路 4（跨组件事件）: DockWidget「添加图标」→ `emit('bookmark-create')`（`src/components/widgets/DockWidget.jsx:40`）→ `utils/events.js` 派发 `itab:bookmark-create` CustomEvent → BookmarksWidget `useEffect(() => on('bookmark-create', openCreate))`（`src/components/widgets/BookmarksWidget.jsx:61`）唤起新增弹窗。若收藏组件被隐藏则先提示去设置开启（DockWidget.jsx:35）。
- 典型链路 5（天气）: WeatherWidget useEffect(city/reloadKey) → `loadWeather`（`src/services/weather.js:132`）→ `fetchLiveWeather`（`:66`，geocoding → forecast 两跳）→ 任一失败 catch → `mockWeather`（`:97`，按城市名+日期做种子的稳定演示数据）→ setData 渲染。
- 典型链路 6（搜索）: SearchBar submit → `looksLikeUrl` ? `normalizeUrl` 直连 : `engine.url` 的 `%s` 替换（`src/components/SearchBar.jsx:43-50`）→ `window.location.href`；关键词写入 `config.search.history`（去重后最多 12 条，`:40-41`）。
- 典型链路 7（导入配置）: SettingsDrawer/QuickActionsWidget 隐藏 `<input type=file>` → `readConfigFile` 校验（`src/utils/sync.js`）→ `replaceConfig`（与默认配置深合并后整体替换）。

## 5. 工程与代码约定

**构建与运行**

- `npm run dev`（vite `--port 5178`，server.host 0.0.0.0、不自动开浏览器）；`npm run build`；`npm run preview`（4173）。
- 无 lint / test / CI / git hooks —— 交付前只能静态校验 + 手动回归，结论里不要声称跑过测试。
- `dist/`、`.history/`、`.screenshots/`、`.trae-html-share-packages/` 为构建与编辑器产物，已 gitignore，禁止手改。

**硬约定**

- 格式: 缩进 2 空格、单引号、无分号、LF（扫描指纹 + 全部源码目测一致）；行宽实测 p50=31 / p90=75 / max=186，无成文上限约定。
- 组件写法: 文件 PascalCase（.jsx），一律 `export default function Xxx()`；模块级常量 SCREAMING_SNAKE（`SEARCH_ENGINES`、`WALLPAPERS`、`WIDGET_SIZES`），局部变量 camelCase。
- 注释与文案: 中文 JSDoc（`/** ... */`）用于 utils/services 与关键函数顶部说明；UI 文案中文；日志统一 `console.warn('[iTab] ...', error)` 前缀（`src/store/ConfigContext.jsx`、`src/services/weather.js`）。
- antd 消息: 只从 `App.useApp()` 取 `message`（7 处: SettingsDrawer、WidgetBoard、Bookmarks/Weather/Countdown/QuickActions/Dock Widget），禁用静态 `message.xxx` 导入。
- 弹窗主题口径（2026-12-22 调整）: 只有「含 antd 表单且不做主题切换」的弹窗才包 `<AntConfigProvider theme={LIGHT_MODAL_THEME}>` —— 现仅剩 `src/components/WidgetBoard.jsx:237`（小组件角标弹窗）；面板自定义图标卡片复用 `IconFormDialog.jsx`（跟随主题）。日期详情弹窗 `src/components/DateDetailModal.jsx`、下班倒计时配置弹窗 `src/components/widgets/CountdownWidget.jsx` 改为跟随全局主题，头部统一挂 `src/components/ThemeSwitch.jsx`（样式类 `.theme-switch`）写回 `config.theme`；倒计时弹窗的深色配色集中在 `widgets.css` 的 `body[data-theme='dark'] .cd-config ...` 段，`color-scheme` 也随主题切换。整页级抽屉仍用 `rootClassName` 加 `sd-dark/sd-light`（`src/components/SettingsDrawer.jsx`）。
- 控件分工: 卡片内小控件用原生 `<button type="button">` + 自定义 class；表单/弹窗/抽屉/开关/滑杆/下拉用 antd 组件。
- 配置更新: 嵌套段更新一律 `patchConfig({ 段: { 字段: 值 } })` 深合并（调用处：SettingsDrawer 27、CountdownWidget 10、WidgetBoard 3、DockWidget 1）；需要基于旧数组/旧值计算时用函数式 `update((current) => ...)`（`src/components/widgets/BookmarksWidget.jsx:129-160`）。
- 主题取值口径: `config.theme !== 'light'` 即暗色（不是 === 'dark'），新代码沿用此判断（`src/App.jsx:25`、`src/components/TopBar.jsx:7`、`src/components/SettingsDrawer.jsx:20`）。
- CSS: 语义颜色一律走 CSS 变量（`--text-*/--card-*/--chip-*/--divider/--panel-bg/--accent*`，`src/styles/global.css:2-34`、`.app` 作用域 `:130-170`）；暗色是默认值，浅色只经 `[data-theme='light']` 三个作用域覆盖；装饰性渐变可内联硬编码（壁纸 preset、倒计时背景色板）。
- 布局: 面板区最大宽 1560px（`src/styles/global.css:188`）；`.widget-slot` 宽度 = 12 等分 × `--w-cols` + 间距（`src/styles/widgets.css:37-40`），高度/列数由 `config.layout.sizes` 驱动内联 style；响应式断点 1180/860/760 收窄（`widgets.css:1753`、`:2432`、`:1781`）。
- 定时器: useEffect 内 `setInterval` + return 清理；时钟类 1s（`src/components/Hero.jsx:7-13`），旧历类 30s（`src/components/widgets/AlmanacWidget.jsx:10`）；初值用惰性 `useState(() => new Date())`。

**例外（历史写法，新代码不要模仿）**

- `utils/sync.js:105` 硬编码 `'itab.newtab.config.v1'` 字符串而未 import `STORAGE_KEY` —— 既有债务（见第 8 章）。
- SearchBar 用 `update({ search: { ...config.search, engine } })` 展开旧值的写法（`src/components/SearchBar.jsx:32`、`:41`）是历史写法，新代码嵌套段一律 patchConfig。
- `config/widgets.js` 纯数据文件禁止 import 组件（文件头自述：避免与 defaults.js 循环依赖），组件映射只存在于 WidgetBoard 的 `NODES`。

## 6. 架构关系与已验证模式

- **全局单例配置 Context** —— 一个 Context 承载全部用户状态（config + update/patchConfig/replaceConfig/resetConfig + storageError）；读侧 `useConfig()` 带 Provider 校验。证据: `src/store/ConfigContext.jsx:83-86`；消费方 12 个文件（App/TopBar/Background/SearchBar/SettingsDrawer/Hero/WidgetBoard + 6 个 widget）。
- **注册表驱动（纯数据 + 挂载点分离）** —— 小组件的顺序/名称/描述/默认布局在 `config/widgets.js`（纯数据），组件映射 `NODES` 只在 `WidgetBoard.jsx:18-28`，显隐默认值由 `createDefaultConfig` 从 `WIDGETS` 自动生成（`src/config/defaults.js:258`），设置抽屉直接 `WIDGETS.map` 渲染开关（`src/components/SettingsDrawer.jsx:454`）。证据: `src/config/widgets.js:40-51`。旧配置的数字尺寸经 `LEGACY_WIDGET_SIZES` 兼容（`widgets.js:34-37`）。面板图标卡片（`config.boardIcons`，单元 key 前缀 `bi:`）不登记 WIDGETS，作为 1x1 卡片与小组件同框参与拖拽排序（`WidgetBoard.jsx:67-87`）。
- **mergeConfig 递归深合并 = 配置前向兼容机制** —— 旧缓存缺的新字段自动补默认值，多出的自定义字段保留；loadConfig 后强制回写 `version`。证据: `src/store/ConfigContext.jsx` mergeConfig/loadConfig/replaceConfig。
- **组件间轻量事件总线（Observer，部分成立）** —— `utils/events.js` 以 `itab:` 前缀派发 window CustomEvent，`on()` 返回解绑函数供 useEffect 直接返回。证据: `src/utils/events.js:7-15`；基础设施已建，但按清单判级仅当前一对用例（Dock→Bookmarks，`DockWidget.jsx:40` → `BookmarksWidget.jsx:61`），用例增多后再升级为项目级约定。
- **弹窗主题双轨** —— ① 仍强制浅色：`LIGHT_MODAL_THEME`（defaultAlgorithm + colorPrimary `#1677ff`）包住含表单且不做主题切换的 Modal，现仅 `src/components/WidgetBoard.jsx:237`（小组件角标弹窗）。② 跟随主题：`src/components/DateDetailModal.jsx`、`src/components/widgets/CountdownWidget.jsx` 不再包 Provider，antd 控件随全局 algorithm，头部挂共用 `src/components/ThemeSwitch.jsx`（`.theme-switch`）写回 `config.theme`；倒计时弹窗深色配色在 `widgets.css` 的 `body[data-theme='dark'] .cd-config ...` 段。证据: `ThemeSwitch.jsx:1`、`widgets.css:3095`。
- **外部请求降级三段式** —— `fetchJson`（AbortController 6s 超时，`src/services/weather.js:38-50`）→ 在线实现 → `loadWeather` catch 落演示数据（`:132-137`）；演示数据用「城市名+日期」做种子保证同日稳定（`:97-99`）。
- **Widget 卡片壳统一** —— 9 个小组件全部经 `components/Widget.jsx` 渲染（title/extra/className/delay/style/onClick 六参，`src/components/Widget.jsx:1`），卡片外观只在 widgets.css 定义一次。
- **入场延迟错峰** —— WidgetBoard 按 `index * 60ms` 传 delay（`src/components/WidgetBoard.jsx:215`）→ Widget 设 `animationDelay` → widgets.css `widgetIn` 动画。
- **纯函数服务层 + 模块级缓存** —— almanac 的节气按 Meeus 公式迭代 8 次收敛，per-year `Map` 缓存；倒计时的工作日数 per-month 缓存。证据: `src/services/almanac.js:70-81`、`src/components/widgets/CountdownWidget.jsx:108-121`。

**已排除的伪模式**

- Factory —— 扫描命中 `createRoot`（React DOM API）与 `createDefaultConfig`（普通构造函数，`src/config/defaults.js:232`），不构成工厂模式。
- MVC —— 扫描对 `src/services/weather.js` 命中 "controller" 来自 `new AbortController()`，与 MVC 分层无关。
- Chain of Responsibility —— 扫描对 `src/utils/events.js` 命中 "handler" 只是事件回调参数名，与责任链无关。

## 7. 复用模式与新增动作

### 7.1 新增小组件（三触点注册制）

- 位置: `src/config/widgets.js:40-51`（WIDGETS 注册表）、`src/components/WidgetBoard.jsx:18-28`（NODES 挂载）、`src/config/defaults.js:253-258`（widgets 显隐与 layout 默认值自动从 WIDGETS 生成，无需手改）。
- 形态: `WIDGETS = [{ key, name, desc, className, layout, size }]`；显隐由 `config.widgets?.[key] !== false` 过滤，顺序由 `config.layout.order` + 注册表兜底。「三触点」= 组件文件 / WIDGETS 登记 / NODES 挂载；显隐开关与名称描述由注册表自动出现在设置抽屉，不再有单独的 WIDGET_META。
- 作用: 漏掉 NODES 会出现「设置里有开关但面板不渲染」；漏掉 WIDGETS 则组件完全不出现。
- **新增功能时的动作**: ① 新建 `src/components/widgets/XxxWidget.jsx` 并套 `<Widget>`；② `config/widgets.js` 的 WIDGETS 加一行（key/name/desc/className/layout/size）；③ WidgetBoard 的 NODES 加 `key: XxxWidget`；④ 需要断点适配时在 widgets.css 的 1180/760 媒体查询补 `.w-xxx`。

### 7.2 Widget 卡片壳

- 位置: `src/components/Widget.jsx:1-13`；用例 `src/components/widgets/HotListWidget.jsx:16`、`src/components/widgets/DockWidget.jsx:44`。
- 形态: `<Widget className title extra delay style onClick>children</Widget>`，卡片头（标题+右侧 extra）与卡片体结构统一。
- 作用: 卡片背景/边框/hover/动画只维护一份；漏壳则新组件样式与其它卡片不一致。
- **新增功能时的动作**: 任何新面板都包 `<Widget>`，不自己写 `<section class="widget">`。

### 7.3 配置读写双 API

- 位置: `src/store/ConfigContext.jsx`（update/patchConfig/replaceConfig/resetConfig）；嵌套用例 `src/components/SettingsDrawer.jsx`（27 处调用）、函数式用例 `src/components/widgets/BookmarksWidget.jsx:129-160`。
- 形态: `update(patch | (current) => next)` 顶层浅合并；`patchConfig({ 段: { 字段: 值 } })` 递归深合并；写入即自动持久化。
- 作用: 绕过它直接写 localStorage 会丢持久化、错误提示与版本合并逻辑。
- **新增功能时的动作**: 任何「记住用户选择」的需求 = 在 createDefaultConfig 加字段（带默认值）→ 组件里 `useConfig()` → `patchConfig`/`update` 提交。

### 7.4 外部请求降级模板

- 位置: `src/services/weather.js:38-50`（fetchJson 超时）、`:66-95`（在线实现）、`:132-137`（降级出口）。
- 形态: `loadXxx()` 内 try 在线实现，catch 后 `console.warn('[iTab] ...')` 并返回本地稳定 mock；mock 用输入+日期做种子。
- 作用: 外部服务挂掉时页面功能不空白。
- **新增功能时的动作**: 接任何第三方 API 时复制这套三段式，并把「演示数据」提示写进 UI extra（参照 WeatherWidget 的 `regionText`）。

### 7.5 antd 消息经 App 容器 + 弹窗浅色主题

- 位置: `src/App.jsx:49`（AntApp 容器，配合 `:29` 的 body.dataset.theme 兜底）；取用 7 处见第 5 章；浅色主题 `src/components/WidgetBoard.jsx:237-289`。
- 形态: `const { message } = App.useApp()`；含表单的配置弹窗外包 `<AntConfigProvider theme={LIGHT_MODAL_THEME}>`。
- 作用: 静态 `message` 导入会丢主题与上下文；深色页面下不包浅色主题的表单控件会反色难读。
- **新增功能时的动作**: 需要提示/确认时 `App.useApp()` + antd 组件；新增含表单的 Modal 照抄 LIGHT_MODAL_THEME 包装。

### 7.6 配置导入导出与同步码

- 位置: `src/utils/sync.js`（buildExportPayload 剥离本地壁纸与 WebDAV 授权码、downloadConfig、readConfigFile 校验（共用 assertConfigLike）、ITAB1- 同步码 base64 编解码、copyText、storageUsage；WebDAV 段：backupToWebdav / restoreFromWebdav / probeWebdav）。
- 形态: 隐藏 `<input type="file">` + `ref.current?.click()` 触发，onChange 后先 `event.target.value = ''` 复位（`src/components/SettingsDrawer.jsx:44`、`:72`）。
- 作用: 导入/导出、容量统计、跨设备迁移逻辑收敛一处。
- **新增功能时的动作**: 涉及配置迁移/备份直接 import `utils/sync.js` 现有函数，并在新入口沿用「隐藏 input + 复位」写法。
- WebDAV 云端备份（2026-12-22 新增）: 配置段 `config.webdav { url, username, password, lastBackupAt }`，UI 在设置抽屉「同步」页（测试连接 / 上传备份 / 恢复配置）。上传先 MKCOL 容错（405/409 视为目录已存在）再 PUT `itab/itab-config.json`；云端载荷保留壁纸与授权码（文件受网盘账号保护）并写入 `webdav.lastBackupAt`，导出文件/同步码则剥离 `webdav.password`；恢复走 Popconfirm，云端备份无授权码时保留本机账号信息。⚠️ 硬限制：坚果云 WebDAV 不返回 `Access-Control-Allow-Origin`（curl 实测预检 401 无 CORS 头），纯浏览器页面无法直连，须用 Alist 等支持 CORS 的 WebDAV，或将来部署为带 host_permissions 的浏览器扩展。

### 7.7 收藏图标组件（四级兜底）

- 位置: `src/components/BookmarkIcon.jsx:1-55`（emoji → letter → image/favicon → 首字母渐变，`EMPTY_ICON` 与 `iconSignature` 一并导出）；消费 `src/components/widgets/BookmarksWidget.jsx:227`、`src/components/widgets/DockWidget.jsx`（文件夹/固定站点）。
- 形态: `<BookmarkIcon item={{ name, url, icon? }} />`；`key={iconSignature(icon, url)}` 在图标或网址变化时重挂载以重置加载失败态；形状/尺寸经 `--bm-radius/--bm-size` CSS 变量从 `config.bookmarkStyle` 注入（`BookmarksWidget.jsx:19-20`、`:38-41`）。
- 作用: favicon 服务不可用或未设置图标时站点卡片不破相；Dock 与收藏共用同一渲染，避免两套图标逻辑。
- **新增功能时的动作**: 新增展示外部站点图标的位置，直接 import `BookmarkIcon`；不要自写 img + onError 兜底。

### 7.8 秒级自刷新定时器

- 位置: `src/components/Hero.jsx:7-13`（useNow 1s）、`src/components/widgets/WorldClockWidget.jsx`、`CountdownWidget.jsx`（1s）、`AlmanacWidget.jsx:10`（30s）。
- 形态: useEffect 内 `setInterval` + return 清理；初值惰性 `useState(() => new Date())`；低频展示组件放宽到 30s。
- **新增功能时的动作**: 需要实时刷新的组件复制「setInterval + cleanup」三行式；纯展示用 dayjs/intl 直接格式化，不引入额外时间库。

### 7.9 跨组件动作事件总线

- 位置: `src/utils/events.js:7-15`（emit/on）；用例 `src/components/widgets/DockWidget.jsx:40`（发）、`src/components/widgets/BookmarksWidget.jsx:61`（收）。
- 形态: `emit('事件名', detail?)` 派发 `itab:事件名`；接收方 `useEffect(() => on('事件名', handler), [依赖])`，on 返回解绑函数恰好作 useEffect 清理。
- 作用: 互不依赖的组件（Dock ↔ 收藏）互相触发动作而不产生 import 依赖；跨组件通信不引入状态提升。
- **新增功能时的动作**: A 组件要唤起 B 组件的动作时，B 内定义 handler 并 `useEffect(() => on(name, handler))`，A 在动作里 `emit(name)`；事件名用 kebab-case。

### 7.10 纯计算服务层（无请求的数据源）

- 位置: `src/services/almanac.js`（节气太阳黄经迭代 + `solarTerms/nextSolarTerm/solarTermOfDay/dayOfYear/yearWeek/isoWeek`，per-year 缓存）；用例 `AlmanacWidget.jsx:3`、`CountdownWidget.jsx:14`。
- 形态: 纯函数入参 `Date` 出参结构化结果，模块级 Map 缓存按年/月键控；无副作用、不碰 config。
- **新增功能时的动作**: 新增历法/计算类数据源时放 `services/`，写成纯函数 + 模块级缓存，组件只调用不实现算法。

### 7.11 尺寸档位适配（按布局裁剪内容）

- 位置: `src/utils/widgetSize.js`（`SIZE_TIERS` 档位表 + `resolveWidgetSize` 解析器）；预设数据在 `src/config/widgets.js`（`WIDGET_SIZES` 每项带 `cols`/`rows`，`LEGACY_WIDGET_SIZES` 带 `tier`）；链路 `src/components/WidgetBoard.jsx`（`resolveSize` → 组件 `size` prop）→ `src/components/Widget.jsx`（输出 `is-{档位}` 与 `is-{尺寸key}` 类名）；紧凑排版集中在 `src/styles/widgets.css` 的「尺寸档位」段。
- 形态: 尺寸 key → `{ key, cols, rows, tier, width, height }`；档位 `xs/sm/md/lg/xl`（1x1·2x1·1x2 = xs，2x2 = sm，2x3·4x2 = md，4x3 = lg，6x3 = xl）；每个组件在模块内写自己的 `xxxPlan(size)` 函数决定「显示哪些内容」，CSS 只做尺寸与排版微调。
- **新增功能时的动作**: 新组件接 `size` prop 并写 `plan(size)`（按 cols/rows 决定标题、工具按钮、副信息、条目数、视图形态）；改动尺寸预设 key 时同步 `SIZE_TIERS` 与 `LEGACY_WIDGET_SIZES`；未知尺寸走 `DEFAULT_TIER = 'lg'` 兜底，保证内容不缩水。

### 7.12 面板图标卡片与共享图标编辑弹窗（boardIcons）

- 位置: `src/config/defaults.js:265`（boardIcons 配置段）、`src/components/WidgetBoard.jsx:67-87`（栅格单元 = 小组件 + 图标卡片，key 前缀 `bi:` 统一参与拖拽排序）、`:198-231`（新增/编辑/删除 + 清理 layout 遗留键）、`src/components/IconFormDialog.jsx`（共享表单，BookmarksWidget 与面板图标两处复用）、`src/components/IconColorsRow.jsx`（配色行）、`src/config/icons.js`（ICON_MODES/EMOJI_PRESETS/ICON_COLORS 共享常量）。
- 形态: 右键面板图标卡片 → IconFormDialog（模式/Emoji/文字/图片 + 颜色）提交 `onSubmit(values, icon)` → 宿主落库（面板图标走函数式 `update((current) => ...)` 写 boardIcons；收藏复用 BookmarksWidget 的落库）；删除时同步清 `layout.order`/`layout.sizes` 里的 `bi:` 键防残留。
- 作用: 图标编辑表单（校验、规范化、预览）只写一份，收藏与面板图标共用；面板图标与小组件同框拖拽，不引入第二套排序/显隐机制。
- **新增功能时的动作**: 新增「面板上的自定义条目」走 boardIcons 模式（key 前缀 `bi:` + 尺寸固定 1x1）；需要图标编辑时 import IconFormDialog 传 initialValues/initialIcon/onSubmit，不要再开新弹窗。

## 8. 风险、债务与待确认项

- **高风险文件**: `src/store/ConfigContext.jsx` —— 全部用户状态经它持久化，mergeConfig 改坏会静默丢用户配置；`src/config/defaults.js` + `src/config/widgets.js` —— 配置 schema 与组件注册唯一来源，字段只增不删、新字段必须给默认值（否则旧缓存用户拿不到）；`src/components/WidgetBoard.jsx`（436 行）—— 渲染顺序、显隐、尺寸、拖拽、右键菜单、图标徽章、面板图标卡片全部集中于此；`src/components/widgets/CountdownWidget.jsx`（628 行，全仓最大）—— 配置面板/预览/计算混在单文件，改动回归成本最高。
- **兼容性风险**: `config.layout.sizes` 存的是 `WIDGET_SIZES` 的 key 字符串（如 `'4x3'`），旧用户缓存里存数字 `'2'/'4'` —— 依赖 `LEGACY_WIDGET_SIZES` 映射兜底（`src/config/widgets.js:34-37`、`WidgetBoard.jsx:41-48`）；改尺寸预设 key 时必须同步评估旧缓存。
- **风格债务**: `src/utils/sync.js:105` 硬编码 `'itab.newtab.config.v1'` 未复用 `STORAGE_KEY` —— 改存储键时两处必须同步；`src/components/SearchBar.jsx:32`、`:41` 展开旧值的嵌套更新写法与 patchConfig 并存 —— 改动时顺手统一，但不要专门重写。
- **外部依赖风险**: Open-Meteo —— 不可用时天气自动降级演示数据，影响面仅天气组件；Google s2 favicon 服务 —— 部分网络环境不可达，已有 BookmarkIcon 字母兜底；热搜榜为内置静态示例数据（`src/config/defaults.js:141`），接实时榜单需新增数据源。
- **存储风险（放大）**: 壁纸 dataURL 之外，收藏自定义图标现在也以 dataURL 存进 `config.bookmarks[].icon.value`（上传时压缩到 maxWidth 128 / quality 0.92，`BookmarksWidget.jsx:92`），倒计时背景也可存图片 —— localStorage 超额风险随自定义内容增长；已有 storageError 提示链路与导出剥离壁纸机制（`src/utils/sync.js`），但收藏图标不剥离，导出文件可能很大。
- **WebDAV 授权码明文存储**: `config.webdav.password` 以明文存 localStorage（UI 已提示）；导出文件/同步码已剥离授权码，云端备份载荷保留（备份文件本身受网盘账号保护）。
- **测试覆盖缺口**: 全项目零测试、零 lint、零 CI；回归依赖手动走查（主题切换、小组件拖拽/右键/显隐、收藏图标四种模式、导入导出、断网天气）。
- **待确认项**: ⚠️ 推断: 部署形态为「vite build 后以静态产物挂到浏览器新标签页」，依据: 纯静态无服务端、package name `itab-newtab`、无任何部署配置；⚠️ 推断: 搜索跳转用 `window.location.href` 整页跳走是新标签页场景的预期交互（`src/components/SearchBar.jsx:50`），不是缺陷；⚠️ 推断: 农历文本依赖浏览器 `Intl.DateTimeFormat('zh-CN-u-ca-chinese')`，旧浏览器不支持时回退空串（`src/utils/format.js:20-27`），属可接受降级。

## 9. 校验与增量更新记录

| 日期 | 变更 | 覆盖范围 |
| --- | --- | --- |
| 2026-12-22 | 首次生成（project-architecture-memory 全流程：扫描 30 文件 + 全量精读，基线 HEAD 963d57c） | 全量 |
| 2026-12-22 | 第二次校验（增量更新）：覆盖 963d57c 之后 6 个功能提交（d70a2fb→6bfc742，21 文件 +3803/-501）。结构性变化——① 小组件 7→9 个（新增 Dock、旧历）；② 注册制从 WidgetBoard ORDER 四触点改为 `config/widgets.js` 三触点（WIDGET_META 与手写 .w- 栅格默认值取消，显隐/布局默认值自动生成）；③ 新增 `config.layout`（order/sizes/icons）配置段与拖拽排序、右键菜单、图标徽章；④ 新增 `utils/events.js` 事件总线、`services/almanac.js` 节气服务、`BookmarkIcon.jsx`/`WeatherIcon.jsx` 图标组件；⑤ 新增 `config.clock`/`bookmarkStyle`/`dock` 配置段（时钟全面自定义、收藏图标四种模式、Dock 固定站点）；⑥ 原生控件全面 antd 化 + LIGHT_MODAL_THEME 浅色弹窗模式；⑦ 倒计时组件 728 行重写（背景/字体/显示项配置）。第 0/1/3/4/5/6/7/8 章按触发表更新，第 7 章 8→10 条。未提交变更: `src/config/widgets.js` 工作区 +1 行（scan 时已含入） | 增量 |
| 2026-12-22 | 新增日期详情弹窗：`src/components/DateDetailModal.jsx`（fullscreen Calendar + 当日黄历详情 + 弹窗内深浅色开关）、`services/almanac.js` 干支/黄历段（`lunarParts` / `festivalsOf` / `dayLabel` / `dayAlmanac`）、`CalendarWidget.jsx` 点日期或「详情」唤起、`widgets.css` 弹窗样式与卡片日历行高收窄；弹窗属信息型，不套 LIGHT_MODAL_THEME（第 5 章已补例外） | 增量 |
| 2026-12-22 | 新增 WebDAV 云端备份（未提交）：`defaults.js` 增 `config.webdav` 配置段、`utils/sync.js` 增 backupToWebdav/restoreFromWebdav/probeWebdav（assertConfigLike 抽出共用校验，导出载荷剥离授权码）、SettingsDrawer「同步」页 WebDAV 区块（测试连接/上传备份/恢复配置 + Popconfirm）、`global.css` 增 `.webdav-fields`。已验证：本地合规 CORS WebDAV 全链路（探测/上传/lastBackupAt 回写/恢复回读）通过 + `npm run build` 通过；坚果云无 CORS 头纯浏览器不可直连（curl 预检实测 + KenNav 同类 issue 佐证），错误提示引导改用 Alist 类服务 | 增量 |
| 2026-12-22 | 下班倒计时配置弹窗跟随深浅色：新增共用 `src/components/ThemeSwitch.jsx`（`.theme-switch`，日期弹窗同步改用）、移除 `LIGHT_MODAL_THEME` 包裹让 antd 控件跟随全局算法、`widgets.css` 新增 `body[data-theme='dark'] .cd-config ...` 深色配色段 | 增量（第 5 章弹窗主题口径调整） |

| 2026-12-22 | 小组件尺寸档位适配：新增 `src/utils/widgetSize.js`（尺寸 key → cols/rows/档位），`config/widgets.js` 尺寸预设补 cols/rows、旧尺寸补 tier；`Widget.jsx` 接 `size` 输出 `is-{档位}` 类；9 个小组件按各自的 plan 裁剪内容——天气（1x1 只留温度与刷新、矮卡去掉地区行并缩预报图标）、热搜榜（窄卡隐藏平台胶囊与热度值、按高度限条数）、下班倒计时（窄卡去秒并把天数并入标题、窄卡只留 1~2 张信息卡）、日历（4x3/6x3 月历、2x3/2x2 纵向周视图、4x2 横向周条、1x1/2x1 今日视图）、旧历（窄卡隐藏年月条与周次、农历取简写）、网页收藏（按宽窄定 1~4 列、限条目数、窄卡隐藏标题计数并只留 4 个分类胶囊）、快捷操作（按空间取 1/2/4 个按钮、窄卡隐藏标题与底部设备信息、1x1 只留图标）、世界时钟（1~4 座城市、按列数定网格列数、窄卡隐藏标题与时区偏移）、图标 Dock（按容量取分类文件夹与固定站点数量、窄卡只留图标并隐藏名称）；`widgets.css` 新增「尺寸档位」段。已验证：8 种尺寸逐档实测无内容溢出、右键菜单改 1x1 即时生效、旧尺寸 key（'2'/'4'/非法值）均正常回退、`npm run build` 通过 | 增量（第 7 章 7.11） |

| 2026-12-22 | 第三次校验（增量更新）：覆盖 6bfc742 之后 10 个功能提交（f06a469..ecfdfb5，源码 29 文件 +5300/-2400）。要点——① 面板自定义图标卡片（`config.boardIcons` + `IconFormDialog`/`IconColorsRow` 跨域共享，`bi:` 键参与拖拽）；② 收藏图标尺寸改数值滑杆（BOOKMARK_ICON_SIZE 30~50 + resolveBookmarkIconSize 钳制、shape→圆角 BOOKMARK_SHAPE_RADIUS）；③ 尺寸档位适配全面落地（widgetSize.js 解析器 + 9 组件 plan 裁剪 + Widget 类名 `is-{tier}`/`is-{key}`）；④ 书签操作改右键上下文菜单；⑤ 设置抽屉改左侧竖排标签；⑥ WIDGET_SIZES 补 2x3 档、LEGACY_WIDGET_SIZES 补 tier；⑦ 清理 greetingOf 死代码。规模基线刷新：40→46 文件、WidgetBoard 341→436 行、widgets.css 2578→3300 行，并刷新各章过期行号锚点 | 增量（第 3/5/6/7/8 章更新，第 7 章新增 7.12，条目 11→12 条） |

增量触发提示（改哪些文件要回来更新本文）: `package.json` 依赖 → 第 2 章；`config/widgets.js` 注册表/尺寸预设 → 第 3/4/7.1 章；`defaults.js` 配置字段 → 第 3/7.3 章；WidgetBoard 渲染/拖拽/右键逻辑 → 第 4/6 章；主题相关 → 第 5 章；新外部 API → 第 2/7.4 章；新事件总线用例 → 第 6/7.9 章。
