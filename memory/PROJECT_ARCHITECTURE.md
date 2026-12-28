# itab-newtab（iTab · 小组件式新标签页）项目架构记忆

> 生成时间：2026-12-23 11:07 | 上次校验：2026-12-28 | 扫描工具：project_scan.py
> 项目根目录：`D:\project\person\itab-link`
> 状态：已校验（含 1 项 ⚠️ 推断，见 9.2；基线 HEAD `d80eebe`；`npm run build` 于 2026-12-28 实测通过（26.44s）：主 chunk 594.94kB / gzip 204.45kB，react-vendor 独立 142.43kB / gzip 45.67kB，SettingsDrawer 57.72kB / CountdownSettingsModal 83.32kB / ThemeSwitch 70.56kB / DaysModal 等拆为懒加载块；主 chunk 仍有 >500kB 警告；`preview` / `build:ext` / `pack-extension --skip-build` 本轮未执行）
> 路径说明：本文件为项目长期架构记忆的权威入口 `D:\project\person\itab-link\memory\PROJECT_ARCHITECTURE.md`；2026-12-22 历史版归档于同目录 `PROJECT_ARCHITECTURE_2026-12-22.md`，`.workbuddy/memory/PROJECT_ARCHITECTURE.md` 仅保留指向本文件的指针。

---

## 0. 快速上手（TL;DR）

**启动 / 构建 / 验证命令**

```powershell
cd D:\project\person\itab-link
npm install
npm run dev       # http://localhost:5179（server.host=0.0.0.0、port=5179、strictPort=true，不自动开浏览器）
npm run dev:5178  # 备用端口：http://localhost:5178（vite --port 5178，CLI 覆盖 config 的 port）
npm run build     # 产物在 dist/ — 2026-12-28 实测通过（26.44s；主 chunk 594.94kB / gzip 204.45kB，react-vendor 142.43kB / gzip 45.67kB；主 chunk 仍有 >500kB 警告）
npm run build:ext # Chrome 扩展打包：vite build → 校验 dist → release/itab-newtab-chrome-v1.0.0.zip（--skip-build 可跳过构建）
npm run preview   # http://localhost:4173
```

**核心入口文件**

| 文件 | 作用 |
| --- | --- |
| `src/main.jsx`（15 行） | 挂载 ReactDOM、引入 antd reset + `global.css` + `widgets.css`、包 `ConfigProvider` |
| `src/App.jsx`（156 行） | 页面骨架、antd `ConfigProvider` 主题/主题色/中文 locale、跟随系统深浅色、设置抽屉开关（`React.lazy` + `useLazyMounted`）、`body.dataset.theme`、`data-minimal` 极简模式（时钟双击切换，`Hero.jsx:49`）、壁纸库弹窗（懒加载）、必应每日自动更新（`bingAttemptRef` 防 StrictMode 重复请求）、首屏后移除 `#app-boot` 占位 |
| `src/store/ConfigContext.jsx`（249 行） | 全局唯一配置 Context：读/写 localStorage、`prepareConfig` 多阶段迁移链（时钟字号 px 换算）、`update` / `patchConfig` / `replaceConfig` / `resetConfig` |
| `src/config/widgets.js`（99 行） | 小组件注册表 `WIDGETS`（12 个）、5 种尺寸预设 `WIDGET_SIZES`、旧尺寸别名 `LEGACY_SIZE_ALIASES` / `LEGACY_TO_ICON_SIZE`、`normalizeWidgetSizeKey` |
| `src/components/WidgetBoard.jsx`（1286 行） | 56px 网格瀑布流看板：FLIP 拖拽换位、右键 5 尺寸菜单与布局切换形变动效（`applySize` → `is-layout-switching`）、滚轮切组、`NODES` 挂载、组件 CSS 按需导入、`iconStyle` 外观变量注入、`AddIconDialog`/`FolderPanel`/`WidgetIconEditor` 懒加载 |
| `src/components/SettingsDrawer.jsx`（1342 行） | 设置抽屉：自定义侧边导航（`.sd-shell`/`.sd-nav`，7 个标签页：外观/图标/时间/搜索栏/侧边栏/同步/关于；「小组件」页已于 2026-12-26 移除），antd `Tabs` 已移除；`AboutSection` 懒加载 |
| `src/components/widgets/WeatherWidget.jsx`（511 行） | 天气小组件：多城市列表、按 `visual` 档位裁剪、自动定位、详情弹窗宿主 |

**修改代码前必读**

- 新增功能 / 新小组件 / 新配置项 → 先读 [第 3 章](#3-架构分层与模块地图) 与 [第 7 章](#7-复用模式清单新增功能必读)
- 调整样式 / 格式 / 注释 → 先读 [第 6 章](#6-代码风格规范强制)（含组件级 CSS 拆分约定）
- 调整依赖 / 构建 / 校验 → 先读 [第 8 章](#8-依赖与工程化约定)
- 改高风险文件前 → 先读 [第 9 章](#9-风险债务与迭代指引)
- 新增 / 调整面板、弹窗、卡片、按钮等界面材质 → 先读第 5 章「材质系统（两级受光）」：一律取 `global.css` 顶部材质 token，不要再写不透明面板底色

**三条红线**

1. 缩进 2 空格、单引号、无分号、LF；注释与 UI 文案中文；组件文件名 PascalCase、一律 `export default function Xxx`；样式按组件拆分到 `src/styles/<组件名>.css` 并在组件末尾 `import '@/styles/<组件名>.css'`，全局样式仅 `main.jsx` 引 `global.css` + `widgets.css`。
2. 用户配置只经 `useConfig()`（`update` / `patchConfig` / `replaceConfig` / `resetConfig`）读写；分组内数据（`boardIcons` / `layout` / `widgets`）只经 `src/utils/groups.js` 的 `getActiveGroup` / `patchGroup` 更新；业务代码禁止直接操作 localStorage（`utils/sync.js:207` 只读容量统计除外，属待统一债务）。新增配置迁移只加在 `ConfigContext.jsx:129-136` 的 `prepareConfig` 管线，且必须用 `config.meta.*` 标记保证一次性执行。
3. 新小组件走「三触点注册制」：`components/widgets/XxxWidget.jsx`（套 `Widget` 壳 + `xxxPlan(size)`）+ `config/widgets.js` 的 `WIDGETS` 登记 + `WidgetBoard.jsx` 的 `NODES` 挂载；尺寸只允许 `WIDGET_SIZES` 的 5 种 key（`1x1` / `2x1` / `1x2` / `2x2` / `4x2`），`xxxPlan` 以 `size?.visual || size?.key` 分支。小组件显隐的唯一入口是「添加图标 → 小组件」页（`AddIconDialog.jsx:157-158`），设置抽屉已无「小组件」页，不要在那里重建开关。`vite.config.js` 的 `base: './'`、`resolve.alias['@']` 与 `public/manifest.json` 是构建与扩展打包前提，勿改回绝对路径或删除别名。

---

## 1. 项目定位与显著特点

**一句话定位**：纯前端「新标签页 / 起始页」应用（可打包为 Chrome MV3 新标签页扩展），面向中文用户提供搜索直达（内置 7 个引擎 + 自定义搜索引擎）、多分组小组件看板（天气、热搜榜、下班倒计时、倒数日、旧历、图标 Dock、网页收藏、日历、备忘录、快捷操作、世界时钟、加密工具（Base64 / URL 编解码、MD2 / MD4 / MD5 摘要）共 12 个小组件，5 种图标单元尺寸）、面板图标卡片（含拖拽合并的文件夹）、壁纸库（必应历史 / Wallhaven / Deepin / 纯 CSS 动态壁纸 / 本地上传）；无后端、无路由、无登录，全部用户数据存在浏览器 localStorage，支持深浅色 / 跟随系统 / 主题色、JSON 导出导入、`ITAB1-` 同步码与 WebDAV 备份。

**项目类型**：Node / Web Frontend（React SPA，Vite 构建）+ Chrome Extension MV3。扫描 118 文件：JavaScript 74 个 / 15911 行、CSS 30 个、Markdown 4、JSON 2、HTML 1；`src/` 100 个文件，另有 `scripts/` 2 个 `.mjs`、`public/background.js`、`vite.config.js`、`index.html`（含 `#app-boot` 首屏占位骨架）。

**显著特点**

| 特点 | 对后续开发的含义 |
| --- | --- |
| `monolith-single-file`：`src/styles/global.css` 2479 行、`CountdownWidget.css` 1471 行、`AddIconDialog.css` 1153 行、`WeatherDetailModal.css` 975 行、`WallpaperLibrary.css` 1044 行、`MemoWidget.css` 960 行 | 原 `widgets.css` 7490 行已按组件拆分；超大 CSS 仍集中在复杂组件，改动须在对应组件 CSS 内定点追加，不要全局重排或格式化 |
| 首屏代码分割（2026-12-25 `6190cd1`）：`React.lazy` + `Suspense` + `useLazyMounted`（`utils/lazy.js` 首次激活后保持挂载，关闭不丢内部状态）懒加载 SettingsDrawer / WallpaperLibrary（App）、AddIconDialog / FolderPanel / WidgetIconEditor（WidgetBoard）、GroupFormModal / GroupSidebarSettings（GroupBar）、CountdownSettingsModal（CountdownWidget）；`manualChunks` 拆出 react-vendor；`index.html` 的 `#app-boot` 纯 CSS 占位骨架在 React 首次提交后移除 | 首屏 JS 从 1,280.59kB 降至主 chunk 592.07kB（gzip 204.44kB；2026-12-26 基线 `ca17911` 为 597.03kB / gzip 205.83kB）；新增重型弹窗/面板一律走 `lazy(() => import(...))` + `useLazyMounted(open)`，不要回退为静态 import；`useLazyMounted` 返回值控制渲染（`{mounted && <Suspense>...}`），`Suspense fallback={null}` |
| CSS 按组件拆分 + `@` 别名按需导入（27 个 CSS 文件 = 2 全局 + 25 组件级；`src/main.jsx:4-5`、`vite.config.js:9-13`、25 处组件 `import '@/styles/Xxx.css'`） | 新增/修改组件样式优先改同名 `src/styles/<组件名>.css`；全局设计变量与公共卡片/动画仍放 `global.css` / `widgets.css`；不要恢复向 `widgets.css` 堆积组件样式；组件 CSS 导入放所有 JS import 末尾 |
| 56px 图标单元网格瀑布流 + 5 种尺寸 + FLIP 拖拽 + 布局切换形变动效（`config/widgets.js:7-37`、`WidgetBoard.jsx:84-110`、`:140-200`、`:400-480`、`:601-784`、`:872-887`、`widgets.css:94-121`） | 默认 1x1 = 56×56 与图标等大；`grid-auto-flow: row dense`、`grid-auto-rows: 2px`；**行跨度单位已动态化**：`rowUnit = (iconSize + rowGap) / 2`，`iconSize`/`rowGap` 取自 `resolveIconStyle(config.iconStyle)`（`gapSync` 关时纵向沿用 `ROW_GAP=30`），改图标外观会同步改变网格几何；换位走 `previewOrder` + Web Animations API FLIP，不直接改 DOM 顺序；右键改尺寸走 `applySize`：同尺寸早退，否则 `prepareSlotFlip()` 先记旧矩形 → `layoutSwitchRef` 标记目标槽位 → `useLayoutEffect` 里该槽位用 WAAPI 同步过渡宽/高/位移（360ms，期间 `max-width: none`），其余槽位只做位移 FLIP（280ms）；改间距/图标尺寸需同步 `ROW_GAP`/`BOOKMARK_ICON_SIZE`/`widgets.css` 与 `resolveIconStyle` |
| `CONFIG_VERSION = 3` + 多阶段一次性迁移（`config/defaults.js:4`、`ConfigContext.jsx:45-136`） | 配置读取与导入共用 `prepareConfig`：旧顶层分组迁移 → 旧 150px 尺寸换算 → 天气 2x2 升级 → 尺寸 key 收敛 → 清理旧字段 → 记住分组；新增迁移必须配 `meta.*` 标记防止重复执行，且注意执行顺序（先按旧语义升级再换算尺寸） |
| `no-tests-detected`：无测试文件与测试框架 | 任何改动依赖手动回归（主题/主题色/跟随系统、分组增删与滚轮切组、5 种尺寸切换与布局切换形变动效、FLIP 拖拽、图标编辑、日历 2x2 方卡 / 4x2 月历与翻月、倒计时收入「每月 / 每天」切换、隐藏组件后经「添加图标」恢复、加密工具 7 种编解码 / 摘要与下载 / 复制 / 最大化、备忘录自动保存、导入导出、断网天气、扩展打包），必须运行 `npm run build`；不要声称跑过测试 |
| 「小组件显隐唯一入口」：设置抽屉的「小组件」页已移除（2026-12-26 `845b535`），显隐只在「添加图标 → 小组件」页（`AddIconDialog.jsx:157-158`），工作时段 / 发薪日 / 收入只在 `CountdownSettingsModal` | 需要从组件内唤起添加图标弹窗时 `emit('open-add-icon')`（`WidgetBoard.jsx:916` 订阅），不要再传 `onOpenSettings('widgets')`（该 tab key 已不存在）；「隐藏后如何恢复」文案统一指向「添加图标 → 小组件」（`WidgetBoard.jsx:891`、`:987`、`DockWidget.jsx:60`）；不要在设置抽屉重建组件显隐开关 |
| 纯前端自实现摘要算法（2026-12-26 `ca17911`）：`services/crypto.js` 按 RFC 1319 / 1320 / 1321 手写 MD2 / MD4 / MD5（Web Crypto 不支持），Base64 / URL 走原生 `btoa` / `atob` / `encodeURIComponent`；全部为无依赖纯函数，输入非法时抛带中文文案的 `Error` | 新增编解码 / 摘要能力只在 `services/crypto.js` 加导出函数 + `CryptoToolModal.jsx:10-18` 的 `ACTIONS` 表追加一项，不要在组件里写算法，也不要为此引入 crypto-js 之类依赖；MD2 / MD4 / MD5 仅作工具展示，不得用于鉴权 / 签名 / 加密存储 |
| `no-ci`：无 CI/CD 配置 | 校验只能在本地执行（第 8 章命令），提交前自行确认构建通过 |
| `un-enforced-style`：无 ESLint / Prettier / EditorConfig | 第 6 章是本项目唯一的成文风格约束，新代码必须严格遵循 |
| `polyglot`：JavaScript / CSS / HTML | 逻辑/状态/算法在 `.js`/`.jsx`，视觉与尺寸微调在 `.css`；不要在 JS 中硬编码颜色（用 `global.css` 的 CSS 变量与 `utils/theme.js` 的 `--accent*`） |
| 无后端、无路由、无状态库 | 页面跳转只有 `window.location.href`（`SearchBar.jsx:51`）与 `<a href>`；状态唯一来源是 `ConfigContext`；不要引入 router / redux / zustand |
| 外部数据源：天气 / 热搜 / 壁纸三类 | 天气 `services/weather.js`（Open-Meteo 无密钥，失败降级演示数据）；热搜 `services/hotList.js`（今日热榜 api.codelife.cc，内存+localStorage 双缓存、inflight 去重、过期缓存/离线快照兜底、后台预取）；壁纸 `services/wallpapers.js`（必应 bing.biturl.top 失败回退 codelife、Wallhaven、Deepin jsDelivr，6h 缓存）；favicon 走 Google s2（`utils/format.js:18-25`）由 `BookmarkIcon` 兜底 |
| 分组看板模型：`config.groups[]`（`{id,name,icon,boardIcons,layout,widgets}`）+ `activeGroupId` + `config.groupSidebar` | 面板上所有布局/图标/显隐都按分组独立存储；读写一律走 `utils/groups.js`（`getActiveGroup` / `patchGroup`），不要再往顶层写 `boardIcons/layout/widgets`（`normalizeGroups` 会删除顶层字段）；侧边栏外观经 `resolveGroupSidebar` 规整后由 `GroupBar` 消费 |
| 扩展形态：`public/manifest.json`（30 行，MV3 + `chrome_url_overrides.newtab`）+ `public/background.js` + `vite base: './'` | `dist/` 直接可做扩展包；不得引入 `eval` / `new Function`（`pack-extension.mjs:80-86` 会校验）；资源必须相对路径，`@` 别名在构建时被 Vite 解析，产物无绝对路径 |

---

## 2. 技术栈清单

| 技术 | 版本 | 承担角色 | 证据文件 |
| --- | --- | --- | --- |
| React / ReactDOM | `^18.3.1`（已装 18.3.1） | UI 运行时；43 个 `.jsx` 文件，组件全部用函数组件 + Hooks；`StrictMode` | `package.json`；`src/main.jsx:9-15`；`src/App.jsx:1` |
| antd | `^5.22.5`（已装 5.29.3） | UI 组件库与主题接线（按源码 import 统计）：App、Modal、Input、Dropdown、Switch、Slider、Button、Popconfirm、ConfigProvider、Form、Popover、Segmented、Select、Tooltip、Checkbox、AutoComplete、Calendar（仅 `DateDetailModal.jsx:63`）、Drawer、Tag、InputNumber、Radio、TimePicker、Skeleton；`Tabs` 已无使用 | `src/App.jsx:2`；`src/components/SettingsDrawer.jsx:2`；`src/components/GroupBar.jsx:2`；`src/components/widgets/CountdownSettingsModal.jsx:3` |
| lucide-react | `^1.96.0`（已装 1.96.0） | UI 图标（全部组件层图标，按需导入、随字号 1em 缩放，见第 5 章「图标体系」）。antd 组件内部的关闭 / 箭头等仍由 antd 自带的 `@ant-design/icons` 传递依赖提供，项目已不直接依赖该包 | `src/components/TopBar.jsx:3`；`src/components/SettingsDrawer.jsx:3-24`；`src/components/WidgetGlyph.jsx` |
| dayjs | `^1.11.13`（已装 1.11.23） | 时间格式化与日期计算（zh-cn locale 在 `App.jsx:15` 设置）；用于 Calendar、QuickActions、Countdown、Memo、DateDetailModal | `src/App.jsx:4-6`；`src/components/widgets/MemoWidget.jsx:10`；`src/components/widgets/CountdownWidget.jsx:2` |
| Vite | `^5.4.11`（已装 5.4.21） | 构建/开发服务器（dev 5179、preview 4173）；`base: './'` 相对路径资源 + `@` → `src` 路径别名 | `package.json:7-10`；`vite.config.js:5-14` |
| @vitejs/plugin-react | `^4.3.4`（已装 4.7.0） | Vite React 插件（JSX 转换） | `vite.config.js:2-3`、`:8` |
| Chrome Extension Manifest V3 | `manifest_version: 3` | 新标签页扩展形态：`chrome_url_overrides.newtab`、action 点击打开、service worker、`host_permissions` http/https | `public/manifest.json:1-30`；`public/background.js:1-4` |
| Node 内置模块（`node:zlib` / `node:fs` / `node:path` / `node:url`） | Node 22（无第三方依赖） | 扩展打包脚本（纯 Node zip + 校验 MV3 CSP）、图标生成脚本（手写 PNG 编码）、Vite 别名解析 | `scripts/pack-extension.mjs:1-175`；`scripts/build-icons.mjs:1-131`；`vite.config.js:1` |
| 浏览器原生 API（Web Animations API / ResizeObserver / CustomEvent / matchMedia / Intl / Canvas / fetch / TextEncoder / TextDecoder / DataView） | 无版本 | FLIP / 布局形变动画 `node.animate`（`WidgetBoard.jsx:451`、`:465`）、自动行跨度 `ResizeObserver`（`:348-367`）、事件总线 `CustomEvent`（`utils/events.js`）、跟随系统 `matchMedia`（`utils/theme.js:13-23`） | 见各引用文件 |
| Open-Meteo API（外部 HTTP） | 无版本（无密钥） | 天气 geocoding + 7 日预报；失败降级演示数据 | `src/services/weather.js:66-94` |
| 今日热榜聚合 API（外部 HTTP） | 无版本（无密钥，支持跨域） | 热搜榜平台目录 `/api/top/category` 与榜单 `/api/top/list`；内存+localStorage 双缓存（榜单 5 分钟、目录 12 小时）+ inflight 去重 + 过期缓存/离线快照兜底 + 并发 2 最多 8 的后台预取 | `src/services/hotList.js:16-252`；`src/config/hotCatalog.js:11`（HOT_API_BASE） |
| 必应壁纸 / Wallhaven / Deepin CDN（外部 HTTP） | 无版本（无密钥） | 壁纸库三个远程源：必应历史 12 张（失败回退 codelife 今日单图）、Wallhaven 16:9 排行榜、Deepin 官方壁纸经 jsDelivr + weserv 缩略图；统一 6h localStorage 缓存与 stale 降级 | `src/services/wallpapers.js:8-191`；`src/config/wallpapers.js:41-66` |
| Google s2 favicon（外部 HTTP） | 无版本（无需密钥） | 站点 favicon URL 生成（仅拼 URL，不 fetch） | `src/utils/format.js:18-25` |

- 源码中无 redux / zustand / react-router / axios / 农历库 使用痕迹；状态由 React Context 自实现，请求用原生 `fetch`，农历/节气自实现（`services/almanac.js`）。扫描 `pattern_signals` 中的 "Factory / MVC / Chain of Responsibility / Command" 为误报，见第 5 章末尾。
- **选型倾向**：新增能力优先复用栈内 React + antd + dayjs + 现有 `utils/`/`services/` 与原生浏览器 API；现状是零业务第三方封装库，**不引入**第二个 UI 库、日期库、状态库或农历库；Node 脚本只用标准库；外部 API 仅在确有必要时新增，并沿用 7.9 降级三段式。

---

## 3. 架构分层与模块地图

**分层与依赖方向**

```
入口层（main.jsx → App.jsx：主题/主题色/跟随系统 → body.dataset.theme、--accent*、AntConfigProvider）
   → 视图组件层（components/ + components/widgets/；GroupBar 分组栏 + WidgetBoard 56px 网格瀑布流）
       ↳ 每个组件末尾按需 import '@/styles/<组件名>.css'（@ → src，vite.config.js:9-13）
       → 状态层（store/ConfigContext.jsx：prepareConfig = migrateIconGridUnit(upgradeWeatherDefaultSize(raw))
                 → mergeConfig(createDefaultConfig(), migrateLegacyGroups(...)) → normalizeGroups
                 → dropLegacyBookmarkIconSize → dropLegacyMemoSample → applyRememberGroup）
           → 配置数据层（config/defaults.js、config/widgets.js、config/sites.js、config/icons.js）
       → 服务层（services/weather.js、services/almanac.js） → 外部 API / 纯计算
       → 工具层（utils/*.js） → 配置数据层（groups/widgetSize → widgets；theme/searchEngines/sync → defaults）
   → 全局样式层（styles/global.css + styles/widgets.css，main.jsx 全局引入；设计变量 + 公共卡片/动画）
   → 扩展外壳（public/manifest.json + public/background.js；scripts/pack-extension.mjs 打包）
```

**边界规则（禁止的调用方向）**

- 禁止业务组件直接读写 `localStorage`：配置只能经 `useConfig()`；唯一例外是 `ConfigContext.jsx:141/159` 自身读写与 `utils/sync.js:207` 的只读容量统计（待统一债务，见 9.2）。
- 禁止组件直接读写 `config.groups[].boardIcons / layout / widgets`：必须经 `utils/groups.js` 的 `getActiveGroup(config)` 取当前分组、`patchGroup(config, groupId, patch)` / `update((current) => patchGroup(...))` 更新；`activeGroupId` 才允许直接 `update({ activeGroupId })`（`GroupBar.jsx:176-178`、`WidgetBoard.jsx:547`）。
- 禁止组件直接 `fetch` 外部接口：HTTP 统一收敛在 `src/services/`（weather / almanac / hotList / wallpapers）；favicon 只拼 URL 不请求（`utils/format.js:18-25`）。
- `services/` 不依赖 store、components、utils；只允许 import `config/` 纯数据（`hotList.js` → `config/hotCatalog.js`；`wallpapers.js` 零 import；`weather.js`/`almanac.js`/`crypto.js` 零 import）。
- 禁止 `config/*.js` import 组件或 store：`widgets.js` 是纯数据（文件头注释 `widgets.js:1-5`），`defaults.js` 只 import `utils/groups.js` 的 `createGroup`（`defaults.js:1`），`sites.js`/`hotCatalog.js`/`wallpapers.js` 纯数据，`icons.js` 只放常量；组件映射 `NODES` 只在 `WidgetBoard.jsx:47-59`，避免 `widgets ↔ defaults ↔ components` 循环依赖。
- `utils/` 之间不互相 import（`events.js`/`format.js`/`image.js` 零依赖，`groups.js`/`widgetSize.js`/`folders.js`→config/widgets，`theme.js`/`searchEngines.js`/`sync.js`→config/defaults）；⚠️ `config/defaults.js:1` → `utils/groups.js` 是 config 对 utils 的反向依赖，改 `utils/groups.js` 时不得再 import `defaults.js`（会成环，见 9.2）。
- 禁止小组件绕过 `Widget` 外壳或自建注册表：12 个组件全部经 `components/Widget.jsx` 渲染、由 `WidgetBoard` 传入 `size`/`delay`。
- 禁止直接修改主题色 CSS 变量：`--accent*` 只由 `utils/theme.js:89-96` 的 `applyAccentPalette` 写入 `document.documentElement.style`，`global.css:17-20` 只是默认兜底。
- 禁止往 `src/styles/widgets.css` 追加新组件私有样式：该文件只放公共卡片/栅格/尺寸通用规则；组件私有样式放 `src/styles/<组件名>.css` 并由组件自行 import（`commit 91e9bad`）。

**模块清单**

| 模块 | 职责 | 关键文件 | 对外接口 | 依赖方向 |
| --- | --- | --- | --- | --- |
| 入口装配 | 挂载、主题/主题色/跟随系统接线、页面骨架、设置抽屉状态、极简模式 | `src/main.jsx`（15）、`src/App.jsx`（151） | 默认导出 `App` | 依赖 store、utils/theme、全部顶层组件（含 GroupBar）；被 main 挂载 |
| 全局状态 `store` | 唯一配置 Context：加载 + 9 段旧配置迁移（时钟字号 px / 分组 / 图标单元 / 天气尺寸 / 旧字段 / 示例备忘录 / 记住分组 / 热搜订阅 / 壁纸规整）+ 递归合并 + 自动持久化 + 错误态 | `src/store/ConfigContext.jsx`（249） | `ConfigProvider`、`useConfig()` → `{ config, update, patchConfig, replaceConfig, resetConfig, storageError }` | 依赖 `config/defaults.js`、`config/widgets.js`（`LEGACY_TO_ICON_SIZE`）、`utils/groups.js`；被 20 个文件消费 |
| 配置与注册表 `config` | 5 种尺寸预设/56px 图标单元常量/旧尺寸别名与换算、配置 schema 与静态常量、图标编辑常量、推荐站点目录、分组侧边栏默认值与规整、热搜平台目录与离线快照、壁纸扩展数据（动态壁纸 CSS / Deepin 清单）、**面板图标外观（`ICON_STYLE_DEFAULTS` / `ICON_STYLE_RANGES` / `ICON_NAME_COLORS` / `resolveIconStyle`）与搜索栏外观（`SEARCH_BAR_DEFAULTS` / `SEARCH_BAR_HEIGHT` / `SEARCH_BAR_RADIUS` / `SEARCH_BAR_OPACITY` / `resolveSearchBar`）与时钟字号（`CLOCK_SIZE`）**、**倒数日分类与重复方式元数据（`DAY_CATEGORIES` / `DAY_REPEATS` / `DAY_UNITS` / `DEFAULT_DAY_EVENTS`）** | `src/config/widgets.js`（99）、`src/config/defaults.js`（344）、`src/config/days.js`（35）、`src/config/icons.js`（16）、`src/config/sites.js`（131）、`src/config/hotCatalog.js`（361）、`src/config/wallpapers.js`（66） | `CELL_SIZE`、`ROW_HEIGHT`、`ROW_GAP`、`WIDGETS`（含 category/hue）、`WIDGET_CATEGORIES`、`WIDGET_SIZES`、`WIDGET_SIZE_KEYS`、`LEGACY_SIZE_ALIASES`、`LEGACY_TO_ICON_SIZE`、`normalizeWidgetSizeKey`、`STORAGE_KEY`、`CONFIG_VERSION`、`createDefaultConfig()`（含 `iconStyle`、`search.showBar/barHeight/barRadius/barOpacity/showHistory`、`clock.show`、`days` 段、`meta.clockSizePx`）、`ICON_STYLE_DEFAULTS`、`ICON_STYLE_RANGES`、`ICON_NAME_COLORS`、`resolveIconStyle`、`SEARCH_BAR_DEFAULTS`、`SEARCH_BAR_HEIGHT`、`SEARCH_BAR_RADIUS`、`SEARCH_BAR_OPACITY`、`resolveSearchBar`、`CLOCK_SIZE`、`SEARCH_ENGINES`、`HOT_WORDS`、`WALLPAPERS`、`SOLID_COLORS`、`THEME_COLORS`、`DEFAULT_THEME_COLOR`、`CLOCK_FONTS`（新增 harmony）、`CLOCK_COLORS`、`WORLD_CITIES`、`BOOKMARK_ICON_SIZE`（固定 56）、`BOOKMARK_SHAPE_RADIUS`、`resolveBookmarkRadius`、`GROUP_SIDEBAR_DEFAULTS`、`GROUP_SIDEBAR_WIDTH`、`GROUP_SIDEBAR_OPACITY`、`resolveGroupSidebar`、`ICON_MODES`、`EMOJI_PRESETS`、`ICON_COLORS`、`SITE_CATEGORIES`、`SITE_DIRECTORY`、`HOT_API_BASE`、`HOT_ICON_BASE`、`hotIconUrl`、`HOT_DEFAULT_SUBSCRIPTIONS`、`HOT_LEGACY_ALIASES`、`HOT_CATEGORY_ORDER`、`HOT_CATALOG_FALLBACK`、`HOT_SAMPLE_ITEMS`、`DYNAMIC_WALLPAPERS`、`DEEPIN_WALLPAPERS`、`DAY_CATEGORIES`、`DAY_REPEATS`、`DAY_UNITS`、`DEFAULT_DAY_EVENTS` 等 | 纯数据/纯函数；`defaults.js` → `utils/groups.js`（createGroup）；被 store / 组件 / 工具读取 |
| 面板编排 | 56px 网格瀑布流 = 当前分组的小组件 + 面板图标卡片；FLIP 拖拽换位、右键 5 尺寸菜单、滚轮切组、滑动切换动画、`NODES` 挂载、`iconStyle` 外观变量注入、右键改尺寸的布局切换形变动效、AddIconDialog/FolderPanel/WidgetIconEditor 懒加载 | `src/components/WidgetBoard.jsx`（1286）、`src/components/GroupBar.jsx`（298）、`src/components/Widget.jsx`（23） | 默认导出 `WidgetBoard({ onOpenSettings })`、`GroupBar()`、`Widget({ className, title, extra, children, delay, style, onClick, size })` | 依赖 store、config、utils/widgetSize、utils/groups、10 个 widget、AddIconDialog、BookmarkIcon；被 App 渲染 |
| 业务小组件 `components/widgets` | 12 个小组件各自的内容渲染、配置弹窗、`xxxPlan(size)` 按 `visual` 裁剪（加密工具卡片各尺寸同为大图标按钮，点击打开懒加载 `CryptoToolModal`）；天气组件含多城市列表管理与详情弹窗宿主；日历按 `plan.view` 切换 5 种视图（1x1/2x1/1x2 = `today`、2x2 = `square` 红幅方卡、4x2 = `month` 月历，可翻月）；**倒计时组件已拆分：渲染壳 `CountdownWidget.jsx`（63 行，纯渲染 + 1s 定时器）+ 共享逻辑 `countdownShared.jsx`（280 行：常量、`readSettings`/`computeModel`/`buildCardStyle`/`CountdownContent` 纯函数、`workdayCache`）+ 配置弹窗 `CountdownSettingsModal.jsx`（471 行，懒加载；工作时段 / 工作日 / 发薪日 / 收入方式与金额 / 外观全在此）**；**倒数日组件已拆分：渲染壳 `DaysWidget.jsx`（125 行，按 `visual` 裁剪）+ 共享逻辑 `daysShared.js`（90 行：`readEvents`/`findCategory`/`computeEvent`/`unitValue` 等纯函数）+ 配置弹窗 `DaysModal.jsx`（513 行，懒加载；分类管理 / 重复方式 / 置顶）** | `WeatherWidget`（511）、`HotListWidget`（158）、`CountdownWidget`（63）、`countdownShared.jsx`（280）、`CountdownSettingsModal.jsx`（471）、`DaysWidget`（125）、`daysShared.js`（90）、`DaysModal.jsx`（513）、`DockManageModal.jsx`（25）、`AlmanacWidget`（50）、`DockWidget`（155）、`BookmarksWidget`（273）、`CalendarWidget`（219）、`CryptoToolWidget`（59）、`MemoWidget`（492）、`QuickActionsWidget`（126）、`WorldClockWidget`（81） | 各自默认导出组件，props `{ delay, size }`（`onOpenSettings` 已无组件接收，见 6.5） | 依赖 Widget、store、config、services、utils（Dock→groups；Days→config/days）；被 WidgetBoard 的 NODES 渲染 |
| 设置抽屉 | 7 个标签页（自定义侧边导航 `.sd-shell`/`.sd-side`/`.sd-nav`，antd `Tabs` 已移除，`closable={false}`、宽 `min(580px, 100vw)`；未知 `tab` 回退第一个标签页）：外观（深浅色/跟随系统/主题色/壁纸/收藏图标形状/页脚）/ **图标**（形状/大小/圆角/不透明度/间距/名称/最大宽度 + 重置图标布局）/ 时间（显示开关 + 大小/字体/颜色）/ **搜索栏**（外观 showBar/barHeight/barRadius/barOpacity + 默认引擎 + 自定义引擎管理 + 历史开关 showHistory）/ 侧边栏 / 同步（含 WebDAV）/ 关于（`AboutSection`，版本读 `package.json`）。**「小组件」页（组件显隐 + 工作时段）已于 2026-12-26 移除** | `src/components/SettingsDrawer.jsx`（1339）、`src/components/AboutSection.jsx`（250） | 默认导出 `SettingsDrawer({ open, tab, onTabChange, onClose, onOpenWallpaperLibrary })` | 依赖 store、config、utils/sync、utils/image、utils/theme、utils/groups（仅重置图标布局）、utils/searchEngines、antd；被 App 渲染（`React.lazy` 懒加载） |
| 共享 UI 组件 | 添加图标中心、图标编辑、日期详情、天气详情弹窗（多城市管理）、天气图标、分组侧边栏配置、图标渲染、时钟搜索、顶栏（右上角悬浮 + 自动隐藏）、背景、主题切换按钮、壁纸库、热搜榜弹窗（订阅拖拽）、文件夹面板、热搜平台图标、**分组表单弹窗 `GroupFormModal`（从 GroupBar 拆出，懒加载）**、**小组件角标图标编辑 `WidgetIconEditor`（懒加载，固定浅色主题）**、**关于面板 `AboutSection`（懒加载）**、**网页收藏表单壳 `BookmarkFormDialog`（在 `IconFormDialog` 上追加分类 `AutoComplete`，懒加载以拆出 Form / AutoComplete）**、**加密工具弹窗 `CryptoToolModal`（懒加载；`ACTIONS` 表驱动 7 种编解码 / 摘要，支持下载 / 复制 / 清除 / 最大化，跟随页面深浅主题）**、**小组件身份字形磁贴 `WidgetGlyph`（`WIDGET_GLYPHS` 映射 + `.glyph-tile`）** | `AddIconDialog.jsx`（797）、`IconFormDialog.jsx`（221）、`DateDetailModal.jsx`（166）、`WeatherDetailModal.jsx`（659）、`WeatherIcon.jsx`（158）、`Hero.jsx`（69）、`TopBar.jsx`（64）、`BookmarkIcon.jsx`（55）、`Background.jsx`（86）、`IconColorsRow.jsx`（34）、`ThemeSwitch.jsx`（37）、`GroupSidebarSettings.jsx`（107）、`SearchBar.jsx`（187）、`WallpaperLibrary.jsx`（705）、`HotListModal.jsx`（660）、`FolderPanel.jsx`（123）、`HotPlatformIcon.jsx`（106）、`GroupFormModal.jsx`（77）、`WidgetIconEditor.jsx`（69）、`AboutSection.jsx`（246）、`BookmarkFormDialog.jsx`（19）、`CryptoToolModal.jsx`（196）、`WidgetGlyph.jsx`（47） | 默认导出组件；`BookmarkIcon` 另导出 `EMPTY_ICON`、`iconSignature` | 依赖 store、config、services（日期/天气/热搜/壁纸）、utils、图标常量；被 App / WidgetBoard / widgets 复用 |
| 服务层 `services` | 天气请求与降级（geocoding/定位/摘要/预报/AQI）；节气/农历/黄历/周次纯计算与缓存；热搜榜实时接口（目录+榜单双端点、内存+localStorage 双缓存、inflight 去重、stale/离线兜底、后台预取）；壁纸库远程源（必应/Wallhaven/Deepin，6h 缓存与 stale 降级）；**编解码与摘要纯计算（Base64 / URL / MD2 / MD4 / MD5，按 RFC 1319 / 1320 / 1321 自实现）** | `src/services/weather.js`（445）、`src/services/almanac.js`（462）、`src/services/hotList.js`（267）、`src/services/wallpapers.js`（191）、`src/services/crypto.js`（282） | 天气：`loadWeather`、`fetchLiveWeather`、`loadWeatherSummary`、`fetchWeatherSummary`、`locateCity`、`searchPlaces`、`mockWeather`；历法：`solarTerms`、`nextSolarTerm`、`solarTermOfDay`、`dayOfYear`、`yearWeek`、`isoWeek`、`lunarParts`、`festivalsOf`、`dayLabel`、`dayAlmanac`；热搜：`getCatalogSync`、`loadCatalog`、`getHotSnapshot`、`loadHotList`、`prefetchHotLists`、`normalizeSubscriptions`、`formatHotValue`；壁纸：`formatBingDate`、`fetchBingWallpapers`、`fetchBingToday`、`fetchWallhavenWallpapers`、`bingThumb`、`bingUhd`；`crypto`：`base64Encode`、`base64Decode`、`urlEncode`、`urlDecode`、`md2`、`md4`、`md5` | `hotList.js` → `config/hotCatalog.js`；`wallpapers.js` 零 import；`weather.js`/`almanac.js`/`crypto.js` 零 import；被 Weather/Almanac/HotList/WallpaperLibrary/App/CryptoToolModal 使用 |
| 工具层 `utils` | 导入导出/同步码/WebDAV、分组数据规整、面板图标文件夹（拖拽合并/重命名/解散）、主题色/跟随系统、自定义搜索引擎、尺寸解析、格式化/URL 判定、图片压缩/壁纸 URL 解析、跨组件事件总线、**懒加载挂载保持 `useLazyMounted`** | `src/utils/sync.js`（214）、`groups.js`（137）、`folders.js`（124）、`theme.js`（95）、`searchEngines.js`（90）、`widgetSize.js`（50）、`format.js`（62）、`image.js`（62）、`events.js`（15）、`lazy.js`（10） | `sync`：`buildExportPayload`、`downloadConfig`、`readConfigFile`、`makeSyncCode`、`parseSyncCode`、`copyText`、`backupToWebdav`、`restoreFromWebdav`、`probeWebdav`、`storageUsage`；`groups`：`GROUP_ICON_PRESETS`、`createWidgetsMap`、`createLayout`、`createGroupId`、`createGroup`、`migrateLegacyGroups`、`normalizeGroups`、`getActiveGroup`、`patchGroup`；`folders`：`DEFAULT_FOLDER_NAME`、`FOLDER_NAME_MAX`、`createIconId`、`isFolder`、`normalizeBoardIcons`、`boardHasSiteUrl`、`mergeBoardIcons`、`renameFolderInIcons`、`ungroupFolderInIcons`；`theme`：`useSystemDark`、`resolveIsDark`、`normalizeThemeColor`、`buildAccentPalette`、`applyAccentPalette`；`searchEngines`：`ENGINE_COLORS`、`normalizeEngineUrl`、`isBuiltinEngine`、`createEngineKey`、`sanitizeEngine`、`normalizeCustomEngines`、`getAllEngines`、`resolveEngine`、`buildSearchUrl`、`validateEngineDraft`；`widgetSize`：`resolveWidgetSize`、`SIZE_TIERS`；`format`：`pad`、`WEEK_TEXT`、`WEEK_SHORT`、`lunarText`、`faviconUrl`、`siteLetter`、`hueOf`、`letterGradient`、`looksLikeUrl`、`normalizeUrl`；`image`：`resolveWallpaperImageUrl`、`readImageAsDataUrl`；`events`：`emit`、`on`；`lazy`：`useLazyMounted(active)` | `groups`/`widgetSize`/`folders` → widgets；`theme`/`searchEngines`/`sync` → defaults；`lazy` 零依赖；其余零依赖 |
| 样式层 `styles` | 2 个全局文件（`global.css` 设计变量/材质 token/主题作用域/页面骨架/极简模式/抽屉与响应式/搜索栏与图标外观变量 2479 行；`widgets.css` 公共卡片/56px 网格瀑布流/FLIP 状态/布局切换态/通用尺寸档位 533 行）+ 27 个组件级 CSS（由组件按需 import） | `global.css`（2479）、`widgets.css`（533）、`WidgetBoard.css`、`GroupBar.css`、`GroupSidebarSettings.css`、`AddIconDialog.css`（1153）、`IconFormDialog.css`、`BookmarkIcon.css`、`ThemeSwitch.css`、`DateDetailModal.css`、`WeatherDetailModal.css`（975）、`WeatherWidget.css`、`HotListWidget.css`、`CountdownWidget.css`（1471）、`AlmanacWidget.css`、`DockWidget.css`、`BookmarksWidget.css`、`CalendarWidget.css`（724）、`MemoWidget.css`（960）、`QuickActionsWidget.css`、`WorldClockWidget.css`、`WallpaperLibrary.css`（1044）、`HotListModal.css`（1128）、`FolderPanel.css`（246）、`AboutSection.css`（172）、`CryptoToolWidget.css`（87）、`CryptoToolModal.css`（302）、`DaysWidget.css`（263）、`DaysModal.css`（762） | CSS 变量 `--text-1/2/3`、`--card-bg*`、`--card-border*`、`--chip-bg*`、`--divider`、`--panel-bg`、`--accent/-strong/-soft/-rgb`（JS 动态写入）、`--radius-card`、`--sb-height`/`--sb-radius`/`--sb-opacity`（搜索栏，SearchBar 内联）、`--clock-size`/`--clock-font`/`--clock-color`（Hero）、`--icon-name-size`/`--icon-name-color`（WidgetBoard）、`--cal-red`（日历红，`.calendar-widget` 内按 `[data-theme='light']` 覆盖）；类 `widget-slot`（含 `is-layout-switching` 布局切换态）、`widget-*`、`is-*`、`board-group-*`、`cal-*`（`cal-square-*` / `cal-month-*`）、`memo-*`、`ad-*`、`wcm-*`、`wi-*`、`wd-*`、`bm-*`、`topbar-*`、`hlm-*`、`wpl-*`、`folder-*`、`sd-*`（设置抽屉侧边导航）、`group-*`（分组表单）、`wi-*`（图标编辑器）、`about-*`、`ct-*`（加密工具弹窗，Modal `rootClassName` 为 `crypto-tool-modal`）、`crypto-*`（加密工具卡片）、`day-*`（倒数日） | `main.jsx:4-5` 全局引两份；27 个组件各自 `import '@/styles/Xxx.css'`；不依赖 JS 逻辑 |
| 扩展外壳 `public/` + `scripts/` | Chrome MV3 清单、service worker、图标生成与一键打包 | `public/manifest.json`（30）、`public/background.js`（4）、`public/icons/icon{16,32,48,128}.png`、`scripts/build-icons.mjs`（131）、`scripts/pack-extension.mjs`（175） | `npm run build:ext` → `release/itab-newtab-chrome-v{version}.zip`；`node scripts/build-icons.mjs` 重新生成图标 | 依赖 `vite.config.js` 的 `base: './'` 与 `package.json` 的 `version`；不进入 `src` 运行时依赖图 |

**目录结构（2 层，取自扫描结果；隐藏目录 `.workbuddy/` 为工作记忆）**

```
itab-link/
|
|-- memory/                 # 架构记忆（PROJECT_ARCHITECTURE.md 权威版 + MEMORY.md 索引 + 2026-12-22 历史归档 + scan/ 扫描快照；非运行时代码）
|-- public/                 # 扩展静态资源：manifest.json / background.js / icons/
|-- release/                # 扩展打包产物 itab-newtab-chrome-v1.0.0.zip（已提交）
|-- scripts/                # build-icons.mjs / pack-extension.mjs
|-- src/
|   |-- components/         # 27 个共享/页面组件 + widgets/（12 个小组件 + countdownShared.jsx / countdownShared 相关 / DaysModal.jsx / daysShared.js / DockManageModal.jsx）；组件各自引入同名 CSS
|   |   `-- widgets/        # 含 countdownShared.jsx / CountdownSettingsModal.jsx / DaysModal.jsx / daysShared.js / DockManageModal.jsx
|   |-- config/             # widgets.js / defaults.js / days.js / icons.js / sites.js / hotCatalog.js / wallpapers.js
|   |-- services/           # weather.js / almanac.js / hotList.js / wallpapers.js / crypto.js
|   |-- store/              # ConfigContext.jsx
|   |-- styles/             # global.css + widgets.css + 25 个组件级 CSS
|   |-- utils/              # events / folders / format / groups / image / lazy / searchEngines / sync / theme / widgetSize
|   |-- App.jsx
|   `-- main.jsx
|-- .gitignore
|-- index.html
|-- package.json
|-- package-lock.json
`-- vite.config.js
```

---

## 4. 关键数据流与调用链路

### 链路 1：启动与配置持久化（v3 多阶段迁移）

```
main.jsx createRoot → <ConfigProvider> → useState(loadConfig) 读 localStorage[STORAGE_KEY]
→ prepareConfig(raw)：
    migrateClockSizePx(migrateIconGridUnit(upgradeWeatherDefaultSize(raw)))  // 一次性迁移链，写 meta.clockSizePx / meta.weather2x2 / meta.iconGridUnit
    → mergeConfig(createDefaultConfig(), migrateLegacyGroups(...)) // 分组迁移 + 默认字段补齐
    → normalizeGroups → dropLegacyBookmarkIconSize → dropLegacyMemoSample → applyRememberGroup
→ App 渲染 → 任意配置变更 → useEffect 写回 localStorage
```

- 关键位置：`src/main.jsx:9-15`；`src/store/ConfigContext.jsx:11-31`（mergeConfig）、`:34-45`（dropLegacyMemoSample）、`:48-53`（applyRememberGroup：不记住分组时每次回到第一个分组）、`:56-62`（dropLegacyBookmarkIconSize 清理旧 `bookmarkStyle.iconSize`）、`:69-92`（upgradeWeatherDefaultSize：旧天气 1x1 → 2x2，`meta.weather2x2` 标记）、`:95-105`（mapIconUnitSizes）、`:112-128`（migrateIconGridUnit：`LEGACY_TO_ICON_SIZE` 换算，`meta.iconGridUnit` 标记）、`:145-161`（migrateClockSizePx：旧百分比字号 ×1.3 换算 px 并钳制 60–160，`meta.clockSizePx` 标记）、`:163-179`（prepareConfig 管线，顺序不可调换）、`:181-194`（loadConfig）、`:196-209`（Provider 与写回）、`:211-226`（四个写方法）；`src/utils/groups.js:60-79`（migrateLegacyGroups）、`:82-116`（normalizeGroups）；`src/config/widgets.js:39-77`（LEGACY_SIZE_ALIASES / LEGACY_TO_ICON_SIZE / normalizeWidgetSizeKey）；`src/config/defaults.js:4-5`（`STORAGE_KEY = 'itab.newtab.config.v1'`、`CONFIG_VERSION = 3`）、`:277-340`（createDefaultConfig，默认含 `countdown.incomeMode: 'daily'`、`meta.weather2x2: true`、`meta.iconGridUnit: true`、`meta.clockSizePx: true` 使新用户跳过迁移）。
- 持久化失败：`catch` 后 `console.warn('[iTab] 配置写入本地存储失败', error)` 并 `setStorageError('本地存储空间不足，壁纸图片可能过大')`（`ConfigContext.jsx:197-200`），设置抽屉展示。
- 导入同样走 `prepareConfig`：`replaceConfig`（`ConfigContext.jsx:212-216`）保证旧格式导出文件也能直接导入并触发同一次迁移。
- 可扩展挂载点：新增配置段 → 在 `createDefaultConfig()`（`defaults.js:277-340`）加字段带默认值；旧缓存自动由 mergeConfig 补齐；新增一次性迁移 → 在 `prepareConfig` 管线追加独立纯函数 + `config.meta.<flag>` 标记，且放在 `mergeConfig` 之前以识别旧值。

### 链路 2：主题 / 主题色 / 跟随系统（config 驱动四处表现）

```
TopBar / ThemeSwitch / SettingsDrawer 切换 → update({ theme, followSystem:false }) 或 patchConfig({ followSystem })
→ ConfigContext 持久化 → App：systemDark = useSystemDark()（matchMedia prefers-color-scheme）
→ isDark = resolveIsDark(config.theme, config.followSystem, systemDark)；themeColor = normalizeThemeColor(config.themeColor)
→ ① body.dataset.theme（Portal 节点读 CSS 变量）
→ ② applyAccentPalette(themeColor, isDark) 写 html 内联 --accent / --accent-strong / --accent-soft / --accent-rgb
→ ③ antd ConfigProvider：algorithm dark/default + token.colorPrimary = themeColor
→ ④ .app[data-theme] 与 CSS [data-theme='light'] 变量覆盖（global.css:4-37 为默认色兜底）
```

- 关键位置：`src/utils/theme.js:13-23`（useSystemDark + 订阅 change）、`:29-32`（resolveIsDark）、`:63-66`（normalizeThemeColor）、`:74-83`（buildAccentPalette）、`:89-96`（applyAccentPalette）；`src/App.jsx:75-76`（isDark/themeColor）、`:80`（body.dataset.theme）、`:85`（applyAccentPalette）、`:89-103`（AntConfigProvider token.colorPrimary / contentBg / Drawer bg）；`src/components/TopBar.jsx:44`（主题切换按钮，手动切换同时关 followSystem）、`ThemeSwitch.jsx:21`、`:30`；`src/components/SettingsDrawer.jsx:329`（外观卡片同时关 followSystem）、`:337`（跟随系统开关）、`:352`/`:373`（主题色预设/自定义）；`src/config/defaults.js:246-247`（`THEME_COLORS` 9 色 / `DEFAULT_THEME_COLOR`）。
- 弹窗内切换：`DateDetailModal.jsx:54` 与 `CountdownSettingsModal.jsx:166` 挂 `ThemeSwitch`，写回同一 `config.theme` 并关闭 followSystem；整页抽屉用 `rootClassName` 的 `sd-dark`/`sd-light`（`SettingsDrawer.jsx:1287`）。
- 可扩展挂载点：新增语义颜色先加 `global.css` 变量（暗/浅各一份）；需要主题色的视觉一律用 `var(--accent*)`，不要手写定值；新弹窗需要切换时挂 `<ThemeSwitch />`，不要自写主题状态。

### 链路 3：56px 网格瀑布流、5 种尺寸与 FLIP 拖拽换位

```
GroupBar 切换 / 看板滚轮 → update({ activeGroupId }) → WidgetBoard activeGroup = getActiveGroup(config)
→ cells = WIDGETS（有 NODES 的 12 个）+ 当前分组 boardIcons（key = bi:<id>，固定 layout:'1x1'）
→ visible 过滤 groupWidgets[key] !== false
→ resolveSize（groupLayout.sizes[key] || item.layout）→ resolveWidgetSize → { key, visual, cols, rows, tier, width, height }
→ 槽位 .widget-slot：gridColumn = span cols（窄屏 ≥4 列用 1 / -1）、gridRow = span resolveCardRowSpan(height)
→ <Component delay={index * 60} size={size} /> → Widget 输出 class "widget is-{tier} is-{visual}" → 各组件 xxxPlan(size) 按 visual/key 裁剪
→ 卡片下方 .widget-caption 显示组件名；ResizeObserver 同步行跨度防重叠
拖拽：handleDragStart（延后一帧加 is-dragging）→ handleBoardDragOver
→ findInsertBeforeKey（offsetLeft/offsetTop 布局坐标）→ insertKeyBefore 生成 previewOrder
→ prepareSlotFlip 记录旧 rect → useLayoutEffect 用 node.animate 播放 280ms FLIP 滑动
→ drop → patchActiveGroup({ layout: { order: nextOrder } }) → update(patchGroup)
右键：openContextMenu → 5 格 WIDGET_SIZES → applySize（同尺寸早退；否则 prepareSlotFlip + layoutSwitchRef=目标 key
      → patchActiveGroup layout.sizes → layoutSwitchKey 给槽位加 is-layout-switching
      → useLayoutEffect：目标槽位 WAAPI 同步过渡宽/高/位移 360ms + .widget-head/.widget-body 淡入 0.34s，
        其余槽位位移 FLIP 280ms → 440ms 后清除 is-layout-switching）/ 编辑图标 / 编辑主页 / 删除
```

- 关键位置：`src/components/WidgetBoard.jsx:47-59`（NODES）、`:69-82`（hasInnerScroll）、`:84-92`（resolveSize，iconSize/gap 来自 resolveIconStyle）、`:95-110`（`SWAP_SLIDE_*` 280ms、`LAYOUT_SWITCH_DURATION=360` / `LAYOUT_SWITCH_EASING`、`ROW_TRACK_HEIGHT=2`、`resolveCardRowSpan` 以动态 `rowUnit = (iconSize + rowGap) / 2` 计算）、`:111-137`（arraysEqual / insertKeyBefore）、`:140-200`（findInsertBeforeKey，使用 offsetLeft/offsetTop 避开动画位移干扰）、`:205-218`（iconStyle → boardStyle CSS 变量与 maxWidth）、`:278-301`（cells / visible）、`:348-367`（ResizeObserver 防重叠兜底，动画中的槽位跳过同步）、`:400-480`（prepareSlotFlip 记录旧矩形含宽高 + useLayoutEffect：切换槽位宽高/位移形变、其余槽位位移 FLIP + prefers-reduced-motion 检查）、`:503-548`（handleBoardWheel）、`:571-572`（patchActiveGroup）、`:601-784`（拖拽全链路：resolvePreviewOrder / handleDragStart / handleBoardDragOver / handleBoardDrop / handleDragEnd）、`:858-887`（openContextMenu / applySize）、`:894-936`（openIconEditor / openIconModal / `open-add-icon` 订阅 / removeBoardIcon）、`:938-980`（modals：WidgetIconEditor / AddIconDialog / FolderPanel 三个懒加载弹窗）、`:1160` 起（createPortal 右键菜单，5 格 `WIDGET_SIZES.map` 在 `:1169`）；`src/config/widgets.js:7-37`（CELL_SIZE=56、ROW_GAP=30、spanSize、5 种 WIDGET_SIZES 含 visual）；`src/utils/widgetSize.js:12-50`（SIZE_TIERS xs/sm/md、fallbackPresetKey、resolveWidgetSize）；`src/components/Widget.jsx:1-23`（`is-{tier}` 与 `is-{visual}`）；`src/styles/widgets.css:13-42`（`grid-template-columns: repeat(auto-fill, var(--icon-size, 56px))`、`grid-auto-rows: 2px`、`grid-auto-flow: row dense`）、`:86-150`（槽位、`is-layout-switching`、caption）、`:186-212`（拖拽/入场态）、`:401-494`（通用尺寸档位与 mini/bar/column）。
- 5 种尺寸与 `visual` 视觉档位映射（`config/widgets.js:29-35`）：`1x1 → mini`（56×56，xs）、`2x1 → bar`（142×56，xs）、`1x2 → column`（56×142，xs）、`2x2 → '1x1'`（142×142，sm，沿用旧 1x1 内容计划）、`4x2 → '2x1'`（314×142，md，沿用旧 2x1 内容计划）。各组件 `xxxPlan(size)` 统一以 `const key = size?.visual || size?.key || ''` 读取（如 `WeatherWidget.jsx:24-33`、`MemoWidget.jsx:22-44`、`CountdownWidget.jsx:17-26`、`CalendarWidget.jsx:20-28`）；内容计划可用布尔标志（`mini`/`bar`…）或 `view` 字段（日历 `today` / `square` / `month`，备忘录 `tile` / `bar` / `list` / `split`），`view` 分支用 `plan.view === 'xxx'` 条件渲染，组件根节点带 `is-{view}` 类（`CalendarWidget.jsx:75`）供 CSS 按视图覆盖。
- 可扩展挂载点：新增小组件 → 见 7.2；新尺寸预设 → `WIDGET_SIZES` + `SIZE_TIERS` + `LEGACY_SIZE_ALIASES` + `WidgetBoard` 右键 5 格样式（`WidgetBoard.css:54-84`）同步；新拖拽/菜单行为 → `WidgetBoard.jsx:601-784` / `:858-936`；给其它「布局变化」加过渡 → 复用 `prepareSlotFlip()` + `useLayoutEffect` FLIP（位移），需要宽高形变时照抄 `applySize` 的 `layoutSwitchRef` 标记方式（`:872-887`、`:436-463`），不要另写 transition。

### 链路 4：面板自定义图标卡片（boardIcons，按分组存储）

```
「添加图标」按钮 / 面板图标右键「编辑图标」
→ openIconModal → 共享 <AddIconDialog>（小组件 / 网址导航 / 自定义图标 三页，可选目标分组）
→ 写入目标分组：update(current => patchGroup(current, targetGroupId, { boardIcons / widgets }))
→ cells 中出现 key = bi:<id> 的 1x1 卡片（56px，与小组件同框拖拽）
→ 删除 → removeBoardIcon → 同时清当前分组 layout.order / layout.sizes / layout.icons 的 bi: 键
```

- 关键位置：`src/components/WidgetBoard.jsx:278-296`（cells：12 个小组件 + `bi:` 图标，`kind: 'icon'`、`layout:'1x1'`、高度 `iconSize + rowGap`）、`:911-914`（openIconModal）、`:919-936`（removeBoardIcon）、`:938-980`（modals：WidgetIconEditor / AddIconDialog / FolderPanel 三个懒加载弹窗；空面板分支在 `:1283` 同样挂载 `{modals}`）、`:956`（AddIconDialog 挂载）、`:1077-1147`（board-icon-card / 文件夹卡渲染，`--bm-size` 取 `iconSize`）；`src/components/AddIconDialog.jsx:54`（useConfig）、`:75-76`（targetGroup / targetGroupId）、`:103`（isWidgetAdded）、`:157-158`（小组件重新添加 patchGroup widgets）、`:164-170`（推荐站点写入 boardIcons）、`:280-300`（自定义图标编辑/写入）；`src/config/defaults.js:94-103`（`BOOKMARK_ICON_SIZE = 56`、`resolveBookmarkRadius`）、`:301-302`（`activeGroupId`、`groups: [createGroup({ id:'g-default', name:'主页', icon:'🏠' })]`）；`src/utils/groups.js:40-56`（createGroup 完整字段）。
- 共享方：`src/components/widgets/BookmarksWidget.jsx:7` import `IconFormDialog`、`:265` 起挂载；`IconColorsRow.jsx:4` 供两处配色调色板。
- 可扩展挂载点：装饰/面板自定义入口走分组的 boardIcons（`bi:` 前缀 + 固定 56px）；需要图标编辑时直接复用 `AddIconDialog` / `IconFormDialog`，不要新写表单；所有写入必须带 `targetGroupId` 走 `patchGroup`。

### 链路 5：跨组件事件总线（Dock → 网页收藏 / TopBar·快捷操作 → 壁纸库 / Dock → 添加图标弹窗）

```
DockWidget「添加图标」→ handleAdd（若 bookmarks 隐藏则提示并 emit('open-add-icon')）
→ emit('bookmark-create') → utils/events.js 派发 window CustomEvent 'itab:bookmark-create'
→ BookmarksWidget useEffect(() => on('bookmark-create', openCreate), [active])
→ on 返回的解绑函数作为 effect cleanup

TopBar「更换壁纸」→ emit('open-wallpaper-library')
→ App useEffect(() => on('open-wallpaper-library', () => setWallpaperOpen(true)), [])
→ WallpaperLibrary 弹窗打开

Dock「添加图标」且网页收藏已隐藏 → emit('open-add-icon')
→ WidgetBoard useEffect(() => on('open-add-icon', () => openIconModal()), [])
→ 懒加载的 AddIconDialog 打开，用户在其「小组件」页重新开启网页收藏
```

- 关键位置：`src/components/widgets/DockWidget.jsx:61`（emit open-add-icon）、`:64`（emit bookmark-create）；`src/components/TopBar.jsx:51`、`src/components/widgets/QuickActionsWidget.jsx:64`（emit open-wallpaper-library）；`src/utils/events.js:5-15`（PREFIX `itab:`、emit、on）；`src/components/widgets/BookmarksWidget.jsx:66`（订阅 bookmark-create）；`src/App.jsx:43`（订阅 open-wallpaper-library）；`src/components/WidgetBoard.jsx:916`（订阅 open-add-icon）。
- 当前 3 个事件名（4 处 emit / 3 处订阅）；新增事件保持 kebab-case 事件名；`emit` 是同步派发且不缓存，订阅方必须已挂载（`WidgetBoard` / `App` 常驻，故 `open-add-icon` / `open-wallpaper-library` 不会丢）。

### 链路 6：天气请求、多城市管理与降级

```
WeatherWidget useEffect(city, reloadKey) → setLoading(true) → loadWeather(city, location)
→ fetchLiveWeather：fetchJson(geocoding 或直用坐标) → fetchJson(forecast + air 并行, 6s AbortController)
→ 成功 setData（live: true）→ catch console.warn('[iTab] ...') → mockWeather(city)（城市+日期做种子，同日稳定）
城市列表：normalizeCities(weather) → cities[]（located 的「我的位置」排最前）+ activeId
→ persistCities(nextCities, nextActiveId) → patchConfig({ weather: { cityId, city, region, latitude, longitude, cities } })
详情弹窗：onClick 卡片 → <WeatherDetailModal> → 打开时补拉非当前城市摘要 loadWeatherSummary
→ 城市搜索 searchPlaces(keyword)（Open-Meteo geocoding，按人口/行政中心加权排序）
→ 自动定位 locateCity()（Geolocation → BigDataCloud 逆地理编码，失败仍按坐标查询）
```

- 关键位置：`src/components/widgets/WeatherWidget.jsx:24-33`（weatherPlan）、`:103`（normalizeCities）、`:156`（useMemo 派生 cities/activeId）、`:232-245`（详情弹窗摘要补拉）、`:260`（persistCities）、`:284-304`（addCity）、`:306-348`（addCityByName）、`:350-385`（handleLocate）、`:491-506`（WeatherDetailModal 回调注入）；`src/components/WeatherDetailModal.jsx`（660 行：城市列表增删切换、摘要卡片、逐小时与七日详情）；`src/services/weather.js:91-101`（fetchJson 超时）、`:122-154`（locateCity）、`:201-240`（searchPlaces 加权排序）、`:257-280`（fetchWeatherSummary）、`:282-300`（loadWeatherSummary 双层降级）、`:302-359`（fetchLiveWeather 双请求）、`:361-437`（mockWeather 全字段演示数据）、`:439-446`（loadWeather 降级出口）。
- 旧配置兼容：`weather.city/region/latitude/longitude` 顶层字段保留（`WeatherWidget.jsx:59-70` activeCityFromWeather），`cityId` 缺省回退 `city-active`；无 cities 时自动把当前城市补进列表。
- 可扩展挂载点：任何新的第三方 HTTP 数据源照抄三段式（`fetchJson` → 在线 → `mockXxx`），UI 用 `live`/`regionText` 表明「演示数据」；城市列表条目形状 `{ id, city, region, latitude, longitude, located }`（`WeatherWidget.jsx:45-57` cleanCityEntry），新增字段需同步 normalizeCities / persistCities / 详情弹窗三处。

### 链路 7：配置导入 / 导出 / 同步码 / WebDAV

```
导入：隐藏 <input type=file>（onChange 先 event.target.value='' 复位）
→ readConfigFile → assertConfigLike 校验 → replaceConfig（与默认配置深合并 + 多阶段旧格式迁移）
导出：downloadConfig(config) → buildExportPayload（剥离壁纸 image、清空 webdav.password、刷新 meta.syncedAt）
→ Blob + a[download] → itab-config-YYYY-MM-DD.json
同步码：makeSyncCode = 'ITAB1-' + base64(JSON(buildExportPayload))；parseSyncCode 反向解析
WebDAV：probeWebdav(PROPFIND) / backupToWebdav(MKCOL → PUT itab/itab-config.json) / restoreFromWebdav(GET → assertConfigLike)
```

- 关键位置：`src/utils/sync.js:4-18`（buildExportPayload）、`:20-32`（downloadConfig）、`:35-41`（assertConfigLike）、`:43-56`（readConfigFile）、`:78-90`（同步码）、`:92-106`（copyText 降级 execCommand）、`:110-202`（WebDAV 常量/鉴权/错误文案/三个 API）、`:204-214`（storageUsage）；调用方 `SettingsDrawer.jsx:97-112`（上传壁纸）、`:126-137`（导入文件）、`:139-148`（生成同步码）、`:150-163`（应用同步码）、`:189-218`（WebDAV 备份/恢复/探测）、`:952-979`（WebDAV 输入）、`:1016-1036`（本机存储/恢复默认）；`QuickActionsWidget.jsx:7`、`:37-53`（快捷导出/导入）。
- 可扩展挂载点：新增备份通道复用 `assertConfigLike` + `buildExportPayload` 口径；敏感字段（密码/密钥）必须像 `webdav.password` 一样不进入导出与同步码。

### 链路 8：日历（5 种视图）→ 日期详情弹窗

```
CalendarWidget：plan = calendarPlan(size) → plan.view
  1x1 / 2x1 / 1x2 → view 'today'（mini / bar / column 三种裁剪的今日卡）
  2x2 → view 'square'：红幅年月 + 大日期 + 「第N天 第W周」+ 农历与星期（todayInfo = dayOfYear / yearWeek / lunarParts）
  4x2 → view 'month'：左侧月份标题 + ‹ › 翻月（shiftMonth 改 viewMonth）+ 今日信息，右侧 6×7 月历网格
         （monthDays 42 格，从当月 1 号所在周的周一起；格子带 is-outside / is-weekend / is-today）
点击今日卡 / 任意日期格 → openDetail(date) → <DateDetailModal open value/>
→ dayAlmanac(active.toDate()) / dayLabel(...)（services/almanac.js）
```

- 关键位置：`src/components/widgets/CalendarWidget.jsx:20-28`（calendarPlan）、`:36`（today 挂载时取值）、`:38-41`（openDetail）、`:43-45`（shiftMonth）、`:54-59`（monthDays）、`:61-69`（todayInfo）、`:86-100`（square 视图）、`:102-153`（month 视图）、`:155-166`（today 视图）、`:208-212`（挂弹窗，`useLazyMounted` + `Suspense`）；`src/components/DateDetailModal.jsx:14-23`（状态与 useMemo）、`:54`（ThemeSwitch）；`src/services/almanac.js:292`（lunarParts）、`:406`（festivalsOf）、`:421`（dayLabel）、`:431`（dayAlmanac）、`:101-118`（dayOfYear / yearWeek / isoWeek）；样式 `src/styles/CalendarWidget.css:311-378`（`.cal-square*`）、`:380-564`（`.cal-month*`、`--cal-red`）。
- 可扩展挂载点：新增日历视图只在 `calendarPlan` 增加 `view` 分支 + 对应 JSX 块 + `CalendarWidget.css` 段，并保证 5 种 `visual` 档位都有归属；不要为日历小组件引入 antd `Calendar`（已自绘，`CalendarWidget.css:4-102` 的 `.ant-picker-*` 规则是不可达遗留，见 6.5）；需要「第 N 天 / 第 W 周 / 农历」派生信息复用 `services/almanac.js` 的 `dayOfYear` / `yearWeek` / `lunarParts`（参照 `todayInfo`）。

### 链路 9：看板分组（GroupBar / 滚轮切组 / 分组增删）

```
右侧边缘 pointermove（EDGE_ZONE 24px）→ GroupBar panelVisible → 点击分组标签 → update({ activeGroupId })
→ WidgetBoard groupIndex 变化 → useLayoutEffect 计算 slideDir（up/down）→ .widget-board.is-switch-up/down 动画
滚轮 → WidgetBoard handleBoardWheel：board.contains(event.target) 拦截 Portal 弹窗冒泡
→ hasInnerScroll 子容器可滚先滚子容器 → 到达顶/底 → 首尾循环切组（600ms 冷却 + 180ms 手势静默）
新增分组 → createGroup（可复制当前分组 boardIcons/layout/widgets；空白组 widgets=false）→ update 追加 groups + 切换 activeGroupId
删除分组 → modal.confirm → 至少保留 1 个，activeGroupId 失效时回退相邻分组
```

- 关键位置：`src/components/GroupBar.jsx:22-24`（EDGE_ZONE 24 / HIDE_DELAY 260）、`:42`（resolveGroupSidebar）、`:92-95`（window pointermove 右边缘显隐）、`:120`（submitDialog：编辑/新增 + 复制当前分组，表单 UI 已拆至懒加载 `GroupFormModal`）、`:149`（removeGroup）、`:176`（switchGroup）、`:17-18`（GroupFormModal / GroupSidebarSettings 懒加载）；`src/components/WidgetBoard.jsx:64-66`（WHEEL_SWITCH_COOLDOWN 600 / WHEEL_GESTURE_IDLE 180）、`:69-82`（hasInnerScroll）、`:226`（slideDir state）、`:482-501`（方向计算 useLayoutEffect）、`:503-548`（handleBoardWheel，`:511` 为 `board.contains(event.target)` 拦截，`:547` 写 `activeGroupId`）；`src/utils/groups.js:35-38`（createGroupId）、`:41-57`（createGroup）、`:119-124`（getActiveGroup）、`:126-138`（patchGroup）；样式 `src/styles/widgets.css:55-84`（切换动画）、`src/styles/WidgetBoard.css`、`:1`（看板）。
- 可扩展挂载点：分组级新属性 → 加进 `createGroup` / `normalizeGroups` 默认字段并在 `patchGroup` 白名单加字段（当前只支持 name/icon/boardIcons/widgets/layout）；分组切换动画只认 `is-switch-up` / `is-switch-down`。

### 链路 10：备忘录（MemoWidget）自动保存与窗口编辑

```
MemoWidget（按 size.visual/size.key → memoPlan(size)：tile/bar/list/split 四种视图）
→ 编辑标题/正文 → 停止输入 600ms 或失焦 → saveMemo(id, patch) → update 替换 config.memos 中对应项并刷新 updatedAt
→ 新建 createMemo → 展开窗口 Modal 复用同一 MemoList/MemoEditor
→ 删除 → Popconfirm → deleteMemo 过滤 memos
```

- 关键位置：`src/components/widgets/MemoWidget.jsx:22-44`（memoPlan：mini/column=tile、bar=bar、1x1/2x1=list、2x2/4x2=split）、`:140-146`（600ms 防抖自动保存定时器）、`:195`（`useMemo(() => memoPlan(size), [size])`）、`:208`（saveMemo）、`:218`（createMemo）、`:231`（deleteMemo）、`:246`/`:304`/`:364`/`:372`/`:399`/`:429`/`:464`/`:494`（新建入口）、`:419`/`:483`（split / 窗口 Modal `:434` 复用 MemoEditor）；`src/config/defaults.js:296`（`memos: []`）；旧示例备忘录清理见 `ConfigContext.jsx:31-43`。
- 可扩展挂载点：备忘录新字段 → 在 createMemo / saveMemo 统一读写 `config.memos`（属于顶层配置，不是分组数据）；新视图沿用 memoPlan 的 `view` 字段，不要改 `plan` 以外的判断路径。

### 链路 11：热搜榜实时接口（目录 + 榜单双端点，双层缓存降级）

```
HotListWidget 首屏 → getHotSnapshot(首个订阅平台) 同步取最佳快照（新鲜缓存 > 过期缓存 > 离线示例）
→ loadHotList(id)：新鲜缓存直接返回；否则 inflight Map 去重并发请求
→ requestJson：fetch(HOT_API_BASE + /api/top/list) + AbortController 8s 超时 + code===200 校验
→ 成功写内存 + localStorage（超过 30 条淘汰最旧）→ { items, live: true }
→ 失败回退过期缓存（stale: true）或离线示例（fallback: true），error 带原因
打开弹窗 → HotListModal：loadCatalog() 拉平台目录（12h 缓存）→ TABS 分类 → 订阅列表拖拽排序
→ prefetchHotLists(订阅 ids)：并发 2、最多 8 个后台预取
```

- 关键位置：`src/services/hotList.js:16-22`（缓存常量）、`:32-62`（内存+localStorage 仓库）、`:65-86`（requestJson 超时与校验）、`:107-137`（目录加载）、`:183-226`（loadHotList + inflight）、`:229-252`（prefetchHotLists）；`src/config/hotCatalog.js:11`（HOT_API_BASE）、`:26-28`（hotIconUrl）、`:31`（HOT_DEFAULT_SUBSCRIPTIONS）、`:34-50`（HOT_LEGACY_ALIASES）；`src/components/widgets/HotListWidget.jsx:35`（首屏快照）、`:65-67`（快照与加载）、`:146`（挂 HotListModal）；`src/components/HotListModal.jsx:84` 起（弹窗主体）。
- 订阅迁移：`normalizeSubscriptions`（`hotList.js:255-267`）把旧内置平台 key 经 `HOT_LEGACY_ALIASES` 映射为接口 id、去重并剔除目录中不存在的平台；全部失效回退默认订阅（`ConfigContext.jsx:134-143` 的 `migrateHotSubscriptions` 在 prepareConfig 中调用）。
- 可扩展挂载点：新外部榜单接口照抄「内存 + localStorage 双缓存 + inflight 去重 + stale/离线兜底」口径（7.22）；新增平台图标走 `hotIconUrl(id)`；订阅数据存 `config.hotList.subscriptions`（顶层段，顺序即侧栏顺序）。

### 链路 12：壁纸库（远程源 + 本地收藏 + 每日自动更新）

```
设置外观 → 壁纸入口 → WallpaperLibrary 弹窗
→ 分类切换：预设渐变/纯色（defaults.js WALLPAPERS/SOLID_COLORS）、动态壁纸（config/wallpapers.js DYNAMIC_WALLPAPERS，纯 CSS 动画）、
  必应历史（fetchBingWallpapers：并发 12 张 index=0..11，失败回退 codelife 今日单图）、Wallhaven（fetchWallhavenWallpapers 分页）、Deepin（DEEPIN_WALLPAPERS，jsDelivr + weserv 缩略图）
→ 远程源统一 6h localStorage 缓存（itab.wallpaper.cache.v1），失败回退 stale 缓存
→ 选中 → patchConfig({ wallpaper: { type, presetKey/image/color, favorites } })
→ 收藏 → favorites 数组（{ id, type, ... }，normalizeWallpaper 规整：类型白名单 preset/color/image/bing/dynamic + 收藏必须是带 id/type 的对象数组）
必应每日自动更新（config.wallpaper.type === 'bing'）：
→ App useEffect：跨天（bingDate !== today）且当天未请求过（bingAttemptRef）→ fetchBingToday()
→ patchConfig 回写 image/bingDate/bingCopyright；StrictMode 下 attemptRef 保证同一天只请求一次，patch 幂等
动态壁纸：Background 组件 .bg-layer.is-animated 播放纯 CSS 渐变位移动画，无网络请求
```

- 关键位置：`src/services/wallpapers.js:8-13`（缓存常量）、`:16-21`（formatBingDate）、`:41-51`（fetchJson）、`:84-112`（requestBing 并发 + 回退）、`:115-129`（fetchBingWallpapers）、`:132-161`（fetchBingToday）、`:176-191`（fetchWallhavenWallpapers）；`src/config/wallpapers.js:7-38`（DYNAMIC_WALLPAPERS）、`:41-66`（DEEPIN_WALLPAPERS）；`src/config/defaults.js:35-84`（WALLPAPERS）、`:86`（SOLID_COLORS）；`src/store/ConfigContext.jsx:146-158`（normalizeWallpaper 类型白名单与收藏规整）；`src/App.jsx:51-70`（每日自动更新 effect + bingAttemptRef `:56-57`）；`src/components/WallpaperLibrary.jsx:108` 起（弹窗主体）。
- 可扩展挂载点：新壁纸远程源照抄 7.21（fetchJson + 缓存 + stale 降级）；壁纸类型新增必须同步 `WALLPAPER_TYPES` 白名单（`ConfigContext.jsx:146`）与 WallpaperLibrary 分类；导出时 `buildExportPayload` 剥离 `wallpaper.image`（本地上传图），`presetKey`/动态壁纸 CSS 字符串保留。

### 链路 13：面板图标外观 / 搜索栏外观 / 时钟字号（resolveXxx → CSS 变量）

```
设置抽屉「图标」标签 → patchConfig({ iconStyle: { shape/size/radius/opacity/gap/gapSync/showName/nameSize/nameColor/maxWidthUnit/maxWidthPx/maxWidthPercent } })
→ WidgetBoard：iconStyle = resolveIconStyle(config.iconStyle)（补默认值 + 钳制非法值）
→ 看板容器内联 CSS 变量：--icon-name-size / --icon-name-color / maxWidth；图标卡片 --bm-size / --bm-radius / --bm-opacity
设置抽屉「搜索栏」标签 → patchConfig({ search: { showBar/barHeight/barRadius/barOpacity } })
→ SearchBar：bar = resolveSearchBar(config.search) → .search-box 内联 --sb-height / --sb-radius / --sb-opacity；showHistory=false 时不读写 history
Hero：clock.show=false 隐藏时钟；size（px）→ --clock-size（旧 % 已由 migrateClockSizePx 换算）
```

### 链路 14：倒计时收入模式（incomeMode，读取时推导）

```
CountdownSettingsModal 收入区：Radio 选「每月的收入」/「每天的收入」
→ changeIncomeMode → patchConfig({ countdown: { incomeMode } })
→ 改金额：changeMonthlyIncome 写 work.monthlySalary + incomeMode:'monthly'；changeDailyIncome 写 countdown.dailyIncome + incomeMode:'daily'
→ countdownShared.readSettings(config)：incomeMode 取合法存储值，否则按「仅有月薪」推导为 monthly
→ computeModel：hasIncome = incomeMode==='monthly' ? monthlySalary>0 : dailyIncome>0
→ income = monthly ? 月薪 / 当月工作日数 × 已工时占比 : 每日收入 × 已工时占比
```

- 关键位置：`src/config/defaults.js:296`（`work` 默认值）、`:297-305`（`countdown` 默认值，含 `incomeMode: 'daily'`）；`src/components/widgets/countdownShared.jsx:106-128`（readSettings，`:111-113` 推导 incomeMode）、`:138-194`（computeModel，`:173` hasIncome、`:178-180` 收入公式）、`:92-102`（workdayCache）；`src/components/widgets/CountdownSettingsModal.jsx:115-130`（三个写方法）、`:397-478`（两行收入 UI：`cd-income-row` + `cd-income-pick` Radio + `cd-stepper`）；样式 `src/styles/CountdownWidget.css:692-705`、`:938-957`、`:1176-1183`（深色）。
- 兼容口径：`incomeMode` **没有**走 `prepareConfig` + `meta.*` 迁移，而是在 `readSettings` 读取时推导；注意 `mergeConfig` 会先把缺失的 `incomeMode` 补成默认 `'daily'`，推导分支对已加载的旧配置实际不可达（见 9.2 疑似回归）。
- 弹窗每秒重渲染（`now` 定时器 `CountdownSettingsModal.jsx:43`）：传给 antd 受控组件的数组/对象值必须 `useMemo` 保持引用稳定（`timeRange` `:57-61`），`timeToDayjs` 归零毫秒（`countdownShared.jsx:86-89`），否则 `RangePicker` 会重置内部选中值。
- 可扩展挂载点：倒计时的新设置项一律加在 `CountdownSettingsModal`（写法照抄 `changeXxx` → `patchConfig`），读取兜底集中在 `readSettings`，计算集中在 `computeModel`；不要把工作时段 / 收入设置加回设置抽屉。

### 链路 15：加密工具（卡片 → 懒加载弹窗 → 纯函数服务）

```
CryptoToolWidget（所有尺寸都是同一个大图标按钮，cryptoPlan 只调图标占比）
→ 点击 .crypto-launch → modalMounted = useLazyMounted(modalOpen) → <CryptoToolModal open onClose/>（lazy）
→ 输入文本 → 点击 ACTIONS 里的操作（base64-encode / base64-decode / url-encode / url-decode / md2 / md4 / md5）
→ handleAction：空输入 message.warning；否则 action.run(input) → setOutput；抛错则 message.error(error.message)
→ 下载（Blob + a[download]）/ 复制（复用 utils/sync.js 的 copyText）/ 清除 / 最大化
```

- 关键位置：`src/components/widgets/CryptoToolWidget.jsx:6`（lazy）、`:31-39`（cryptoPlan：mini / bar / column / wide 标志）、`:41-64`（组件与挂载）；`src/components/CryptoToolModal.jsx:10-18`（`ACTIONS` 表）、`:40-58`（组件与 handleAction）、`:60-75`（handleDownload）、`:77-90`（handleCopy）、`:99-118`（antd Modal + `rootClassName="crypto-tool-modal"` + 截断 drag 事件）、`:134-182`（双 textarea / 操作 / 次级按钮）；`src/services/crypto.js:44-92`（Base64 / URL 编解码）、`:134`（md2）、`:158`（md4）、`:235`（md5）；注册 `src/config/widgets.js:97`（key `crypto`，默认 `2x2`，category 工具）、`src/components/WidgetBoard.jsx:58`（NODES）。
- 可扩展挂载点：新增一种编解码 / 摘要 = 在 `services/crypto.js` 加导出纯函数 + `CryptoToolModal.jsx` 的 `ACTIONS` 追加一项（`{ key, label, run }`），不要在组件里写算法；校验失败抛带中文文案的 `Error`（弹窗统一 `message.error`），不要 `console.warn` 后静默返回。

---

## 5. 设计模式与实现约定

### 全局单例配置 Context

- **实现位置**：`src/store/ConfigContext.jsx:206-249`
- **结构说明**：`ConfigProvider` 持有一个 `config` 状态与 `storageError`；loadConfig 与 replaceConfig 共用 `prepareConfig`（`:163-179`）；`useMemo` 组装 `{ config, update, patchConfig, replaceConfig, resetConfig, storageError }`；`useConfig()` 读取并校验必须包在 Provider 内（`:245-249`）。20 个文件消费（App、AddIconDialog、Background、GroupBar、GroupSidebarSettings、Hero、SearchBar、SettingsDrawer、ThemeSwitch、TopBar、WallpaperLibrary、WidgetBoard、BookmarksWidget、CountdownWidget、CountdownSettingsModal、DockWidget、HotListWidget、MemoWidget、QuickActionsWidget、WeatherWidget）。
- **解决的问题**：全部用户偏好与业务数据只有一份真源，写入即持久化；避免 prop drilling 与多份本地 state 失同步。
- **沿用要求**：新增任何用户配置必须挂进此 Context 的 `config`（经 `createDefaultConfig` 给默认值），禁止新建第二个全局 store 或组件级 localStorage 读写。

### 注册表驱动（纯数据注册表 + 组件挂载映射分离）

- **实现位置**：`src/config/widgets.js:86-97`（WIDGETS，含 `category/emoji/hue`）、`src/config/widgets.js:80`（WIDGET_CATEGORIES）、`src/components/WidgetBoard.jsx:47-59`（NODES 映射）、`:278-296`（cells 合并）、`src/utils/groups.js:17-29`（createWidgetsMap / createLayout 从 WIDGETS 自动生成默认显隐与尺寸）、`src/components/SettingsDrawer.jsx:535-545`（重置图标布局遍历 WIDGETS；设置抽屉已无组件显隐开关）、`src/components/AddIconDialog.jsx:108`（添加图标弹窗按 WIDGETS + category 展示小组件卡片，`:157-158` 写分组 `widgets[key]`）。
- **结构说明**：`WIDGETS` 项 `{ key, name, desc, className, layout, size, category, emoji, hue }`；`layout` 是默认尺寸 key（5 种之一），`size` 是未匹配预设时的栅格兜底；`NODES` 只做 `key → 组件` 映射。显隐由当前分组 `groupWidgets?.[key] !== false` 过滤（`WidgetBoard.jsx:299`）。
- **解决的问题**：新增小组件不需改设置抽屉（显隐入口只有「添加图标 → 小组件」）、不需手写显隐默认值；纯数据文件不 import 组件，避免 `widgets ↔ defaults` 循环依赖。
- **沿用要求**：新增小组件必须三处登记（组件文件 / WIDGETS / NODES），并补齐 category/emoji/hue 供添加图标弹窗展示；禁止在组件内自建 ORDER 或元数据。

### 递归深合并 + 一次性版本迁移管线

- **实现位置**：`src/store/ConfigContext.jsx:11-31`（mergeConfig）、`:34-179`（9 个迁移/清理函数与 prepareConfig）、`:181-194`（loadConfig）、`:211-216`（replaceConfig）；`src/config/widgets.js:39-77`（旧 key 映射）；`src/utils/groups.js:60-116`（分组迁移与规整）。
- **结构说明**：以默认配置为 base 逐 key 合并（数组整体替换、对象递归、额外自定义字段保留）；迁移管线先执行带 `meta` 标记的一次性升级（`migrateClockSizePx(migrateIconGridUnit(upgradeWeatherDefaultSize(raw)))`，避免新语义 key 被误当旧 key），再合并默认值、迁移旧分组、规整尺寸 key、删除废弃字段，最后按 `groupSidebar.rememberGroup` 决定是否复位 `activeGroupId`。`loadConfig` / `replaceConfig` 后强制回写 `CONFIG_VERSION = 3`。
- **解决的问题**：旧缓存、旧导出文件、旧云端备份在新网格体系下视觉尺寸不跳变；新字段自动补默认值，废弃字段自动清理。
- **沿用要求**：配置结构只增不删；新字段必须进 `createDefaultConfig()`；新增迁移只能加在 `prepareConfig` 管线并配 `config.meta.<flag>` 一次性标记；不要在组件里判断旧字段或另写浅合并逻辑。

### 事件总线（Observer，部分成立）

- **实现位置**：`src/utils/events.js:7-15`；生产用例 3 个事件名：`DockWidget.jsx:64` ↔ `BookmarksWidget.jsx:66`（bookmark-create）、`TopBar.jsx:51` / `QuickActionsWidget.jsx:64` ↔ `App.jsx:43`（open-wallpaper-library）、`DockWidget.jsx:61` ↔ `WidgetBoard.jsx:916`（open-add-icon，2026-12-26 新增）。
- **结构说明**：`emit(name, detail)` 派发 `window` 上的 `CustomEvent('itab:' + name)`；`on(name, handler)` 注册并返回解绑函数（可直接作为 `useEffect` cleanup）。
- **解决的问题**：互不 import 的组件互相触发动作，避免状态提升与额外依赖。
- **沿用要求**：仅在「两个组件无直接依赖但需触发动作」时使用；事件名 kebab-case；现有能力不满足时才扩展该总线，不把它当全局状态管理。

### 外部请求降级三段式

- **实现位置**：`src/services/weather.js:38-48`（fetchJson + AbortController 6s 超时）、`:66-94`（在线实现）、`:361-437`（mockWeather 稳定演示数据）、`:439-446`（loadWeather catch 降级）；`:257-300`（摘要版双层降级）。
- **结构说明**：`loadXxx()` 内 try 在线实现，catch 后 `console.warn('[iTab] ...')` 并返回本地确定性 mock（用输入 + 当天日期做种子）；UI 用 `live` 字段显示「演示数据」。
- **解决的问题**：外部服务不可用/超时/跨域失败时页面功能不空白。
- **沿用要求**：所有外部 HTTP 数据源必须走三层（超时控制 → 在线 → 降级 mock），禁止组件内裸 `fetch`、禁止无超时请求。

### 弹窗主题双轨（全局主题跟随 vs 固定浅色）

- **实现位置**：`src/components/WidgetIconEditor.jsx:7-13`（`LIGHT_MODAL_THEME` 定义）、`:15-67`（小组件角标弹窗自包裹 `AntConfigProvider`；弹窗已拆为懒加载组件，`WidgetBoard` 不再持有该常量）；`src/components/ThemeSwitch.jsx:10-38`；`src/components/DateDetailModal.jsx:54`；`src/components/widgets/CountdownSettingsModal.jsx:166`；全局主题接线 `src/App.jsx:75-103`。
- **结构说明**：① 跟随全局主题：大多数 Modal 不包 Provider，antd 控件随 `App` 的 algorithm 与 `token.colorPrimary=themeColor`；需要让用户切深浅色时在头部挂 `<ThemeSwitch />`。② 固定浅色：仅当「含 antd 表单且不做主题切换」时包 `<AntConfigProvider theme={LIGHT_MODAL_THEME}>`——当前仅 `WidgetIconEditor`（小组件角标弹窗）；`AddIconDialog` / `DateDetailModal` 跟随应用主题（不包该 Provider，`DateDetailModal.jsx:12` 注释有说明）。
- **解决的问题**：深色页面里 antd 表单可用性；同时让日期/倒计时弹窗可即时切换全站主题。
- **沿用要求**：新弹窗默认跟随全局主题；不要随意新增 `LIGHT_MODAL_THEME` 包装；倒计时弹窗的深色样式用 `body[data-theme='dark'] .cd-config ...`（`CountdownWidget.css`）约定。

### 布局尺寸档位（visual 视觉档位 + xxxPlan）

- **实现位置**：`src/config/widgets.js:7-37`（56px 单元、spanSize、5 种 WIDGET_SIZES 含 `visual`）、`src/utils/widgetSize.js:12-50`（`SIZE_TIERS` xs/sm/md、`fallbackPresetKey`、`resolveWidgetSize`）、`src/components/Widget.jsx:3-8`（`is-{tier}` 与 `is-{visual}`）、`src/styles/widgets.css:372-465`（档位与 mini/bar/column 通用样式）；12 个组件的 plan：`WeatherWidget.jsx:24`、`HotListWidget.jsx:17`、`CountdownWidget.jsx:17`、`DaysWidget.jsx:17`、`AlmanacWidget.jsx:8`、`DockWidget.jsx:20`、`BookmarksWidget.jsx:16`、`CalendarWidget.jsx:20`、`MemoWidget.jsx:22`、`QuickActionsWidget.jsx:12`、`WorldClockWidget.jsx:30`、`CryptoToolWidget.jsx:31`。
- **结构说明**：尺寸 key 仅 5 种合法值；`resolveWidgetSize` 返回 `{ key, visual, cols, rows, tier, width, height }`，`visual` 用于复用旧视觉档位的内容计划与样式（`2x2 → visual:'1x1'`、`4x2 → visual:'2x1'`、`1x1/2x1/1x2 → mini/bar/column`）；各组件 `const key = size?.visual || size?.key || ''`，`base` + 按 key 覆盖返回 plan；尺寸档位 `xs`（1x1/2x1/1x2）、`sm`（2x2）、`md`（4x2），未知 key 经 `normalizeWidgetSizeKey` 归一化或按兜底栅格选合法预设。
- **解决的问题**：56px 图标等大网格下，同一组件在 5 种布局中复用既有内容计划，不溢出且信息取舍一致。
- **沿用要求**：新小组件必须接 `size` prop、实现 `xxxPlan(size)` 且以 `size?.visual || size?.key` 分支，按 `mini / bar / column / 1x1 / 2x1 / 4x2` 顺序覆盖 `base`；不要用 CSS `display:none` 替代 plan 裁剪（除纯视觉微调）；改尺寸预设 key 时同步 `SIZE_TIERS`、`LEGACY_SIZE_ALIASES`、`LEGACY_TO_ICON_SIZE` 与 `WidgetBoard.css` 的 5 格布局菜单。

### 分组数据规整与白名单补丁（groups.js）

- **实现位置**：`src/utils/groups.js:3-12`（normalizeLayoutSizes）、`:58-78`（migrateLegacyGroups）、`:80-115`（normalizeGroups）、`:117-122`（getActiveGroup）、`:125-137`（patchGroup）；`src/store/ConfigContext.jsx:128-136`（prepareConfig 调用）。
- **结构说明**：旧版配置没有 `groups` → 把顶层 `boardIcons/layout/widgets` 收进「主页」分组并删除顶层字段；`normalizeLayoutSizes` 用 `normalizeWidgetSizeKey` 把每个 WIDGETS 项的尺寸收敛为 5 种合法 key；`normalizeGroups` 补全字段并保证 `activeGroupId` 有效；`patchGroup` 只接受 `name/icon/boardIcons/widgets/layout` 五个字段并按段浅合并。
- **解决的问题**：多分组能力与新网格体系上线后旧缓存与旧导出文件零配置迁移；组件无需关心分组来源。
- **沿用要求**：分组的任何新字段 → 在 `createGroup` 给默认值、在 `normalizeGroups` 补规整、在 `patchGroup` 白名单加字段，三处同步；不要在组件内 `update({ groups: ... })` 手拼整个数组（`GroupBar` 增删分组除外）。

### 主题色 CSS 变量注入

- **实现位置**：`src/utils/theme.js:74-83`（buildAccentPalette）、`:89-96`（applyAccentPalette）；`src/App.jsx:84-86`（themeColor/isDark 变化时调用）；`src/styles/global.css:17-37`（兜底值）。
- **结构说明**：主题色 `#rrggbb` + isDark → 深色向白提亮得到 `--accent` / `--accent-soft`、浅色向黑压暗得到 `--accent-strong`，并输出 `--accent-rgb`；写 `document.documentElement.style` 内联优先级高于 `:root` / `[data-theme]`；同一 themeColor 同步给 antd `token.colorPrimary`。
- **解决的问题**：全站 CSS 与 antd 控件统一跟随主题色，深浅色下对比度稳定。
- **沿用要求**：需要强调色的样式一律用 `var(--accent)` / `var(--accent-strong)` / `var(--accent-soft)` / `rgba(var(--accent-rgb), α)`，禁止在组件或 CSS 中重定义 `--accent*`；需要新色阶时在 `buildAccentPalette` 扩展。

### 纯函数服务层 + 模块级缓存

- **实现位置**：`src/services/almanac.js:50-79`（太阳视黄经 Meeus 低精度迭代 8 次 + `termCache = new Map()` 按年缓存 `solarTerms`）、`:292`（lunarParts）、`:406`（festivalsOf）、`:421`（dayLabel）、`:431`（dayAlmanac）；`src/components/widgets/countdownShared.jsx:92-102`（`workdayCache` 月级工作日计算）；`src/services/crypto.js:9-41`（字节工具）、`:44-282`（编解码与摘要纯函数，无缓存）。
- **结构说明**：纯函数入参 `Date` 出参结构化结果；模块级 `Map` 缓存 `year → terms[]`；无副作用、不碰 config/store。
- **解决的问题**：历法计算较贵且被多组件共享（Almanac / Countdown / Calendar / DateDetailModal），按年缓存避免重复迭代。
- **沿用要求**：新的历法/统计/编解码纯计算放 `services/`，写纯函数（结果会被反复用到时才加模块级缓存，如 `crypto.js` 就没有缓存）；不要在组件里实现算法。

### 材质系统（两级受光，global.css 统一定义）

- **类型**：样式 / 设计约定
- **实现位置**：`src/styles/global.css:22-75`（`:root` 深色与 `[data-theme='light']` 浅色各一份材质 token：浮层玻璃 `--glass-hi / --glass-lo / --glass-sheen / --glass-edge-a|b|c / --glass-bg / --glass-bg-solid / --glass-shadow`、内嵌薄片 `--tile-a / --tile-b / --tile-hi / --tile-line / --tile-hover-a|b / --tile-shadow`、内凹输入面 `--field-bg / --field-border / --field-inset`、图标磁贴 `--icon-tile-a|b / --icon-tile-edge / --icon-tile-shadow`、噪点 `--noise / --noise-opacity`、缓动 `--ease-out / --ease-spring`、指针追光 `--spot-alpha`）；`global.css:1880` 起「antd 浮层与控件材质」段（遮罩磨砂、Modal / 抽屉 / 下拉 / 气泡玻璃化、按钮釉面渐变、输入面内凹、分段器 / 开关 / 滑杆 / 勾选框起伏）；`src/App.jsx:89-110`（`button={{ autoInsertSpace: false }}` 去掉两字中文按钮的自动空格、`borderRadiusLG: 18`、Modal / Drawer 底色取 `var(--glass-bg)`）；`src/utils/spotlight.js`（`useSpotlight(ref, selector)`，`WidgetBoard.jsx:386` 挂 `useSpotlight(boardRef, '.widget-slot')`）；`src/styles/widgets.css:155-215`（`@property --spot`、`.widget::before` 用 `mask-composite` 做渐变描边 + 指针追光、`.widget::after` 噪点）
- **结构说明**：两级材质。**一级 · 浮层玻璃**直接浮在壁纸上——看板卡片 `.widget`、设置抽屉 `.ant-drawer-content`、antd Modal / 下拉 / 气泡 / 轻提示、各业务弹窗外壳、顶栏圆钮、搜索栏、右键菜单：半透明底 + `backdrop-filter` + 顶缘镜面高光（`inset 0 1px 0`）+ 底缘反光 + 多层投影，大面板另加细噪点（伪元素 `z-index:-1` 压在内容之下）；遮罩统一磨砂压暗。**二级 · 内嵌薄片**在浮层内部——分组卡片、磁贴、分段器滑块、描边按钮：只叠竖向渐变 + 顶缘高光，**不加 backdrop-filter**（嵌套模糊只白耗 GPU）。**内凹面**——输入框 / 选择器 / 分段器轨道 / 托盘：`--field-*` + 内阴影，聚焦时亮主题色光环。材质 token 只在 `:root` / `[data-theme='light']` 各写一份，Portal 节点经 `body[data-theme]` 自动取值，组件不再逐项写深色覆盖；强调色仍只用 `--accent*`。
- **解决的问题**：原先设置抽屉与各弹窗各自写死不透明底色（`#0f131a` / `#12161e` / `#171b24` / `#fff`）并沿用 antd 默认控件，呈「后台管理」味且与看板玻璃卡片割裂；统一后深浅色同一套受光逻辑，新增面板无需再逐项配色。
- **沿用要求**：新增面板 / 弹窗 / 卡片 / 按钮**必须**取上述 token，禁止再写不透明面板底色、独立阴影或在组件 CSS 重定义 `--accent*`；自定义外壳的弹窗不要给 `.ant-modal-content` 写 `background / border / box-shadow`（由 `global.css` 统一给），组件 CSS 只收 `padding / border-radius / overflow`；浮层内部卡片用 `--tile-*`，输入面用 `--field-*`；选中环等需要实色间隙时用 `--glass-bg-solid` 或薄片的近似实色；固定浅色的 `WidgetIconEditor` 弹窗是唯一例外（显式写浅色玻璃值）。

### 图标体系（lucide-react + 字形磁贴）

- **类型**：样式 / 设计约定
- **实现位置**：`src/components/WidgetGlyph.jsx`（小组件 key → lucide 字形的映射 `WIDGET_GLYPHS` + 默认导出磁贴组件）；`src/styles/global.css`「图标（lucide-react）」段（`svg.lucide` 1em 基线 + `.glyph-tile` 字形磁贴 + `.is-solid` 实心字形）；`src/config/widgets.js` 的 `WIDGETS[].hue`（磁贴色相，已去掉 `emoji` 字段）；各组件直接 `import { X } from 'lucide-react'`
- **结构说明**：UI 图标一律 lucide-react（线性圆润、圆头圆角）；`global.css` 把 `svg.lucide` 设为 `1em`，沿用项目里「按 font-size 定图标尺寸」的写法，原 `.anticon` 选择器已全部改成 `.lucide`（只剩 `ThemeSwitch.css` 的 `span:not(.anticon)`）。小组件 / 功能入口的**身份图标**用 `.glyph-tile`：`hsl(var(--hue))` 竖向饱和渐变 + 顶部提亮 + 白色双色字形（字形内部铺一层淡填充 `fill-opacity`），尺寸由 `--tile-size` 决定、`corner-shape: squircle`。实心图标（收藏爱心、星标、云、清除 ×）用 `fill="currentColor"` + `.is-solid`。顶栏圆钮 / 快捷操作 / Dock 有悬停字形微动。
- **解决的问题**：原 `@ant-design/icons` 线条生硬且各弹窗还混用 emoji 作身份图标（渲染随系统变化）；换成 lucide 后风格统一，主 chunk 反而小了约 9kB。
- **沿用要求**：新增图标从 `lucide-react` 导入，禁止再引 `@ant-design/icons` 或在 JSX 里写 emoji 当 UI 图标（用户可选的 emoji 图标数据除外：`EMOJI_PRESETS` / `GROUP_ICON_PRESETS` / `WidgetIconEditor` 预设 / 分组图标 / 站点 emoji 图标）；尺寸用 CSS `font-size` 或 `.glyph-tile` 的 `--tile-size`，不要给 lucide 传 `size` 像素值（会被 `svg.lucide { width: 1em }` 覆盖）；antd 自带弹窗的关闭按钮统一 `closeIcon={<X />}`；新增小组件在 `WidgetGlyph.jsx` 的 `WIDGET_GLYPHS` 加一行并在 `WIDGETS` 给 `hue`。

### 动效清单与约定（新增动效必读）

- **类型**：样式 / 交互约定
- **实现位置**：入场 `widgetIn`（`widgets.css`，`WidgetBoard` 按 `index * 60ms` 设 `animationDelay`）；FLIP 拖拽换位与布局切换形变（`WidgetBoard.jsx` + `widgets.css`，WAAPI）；切组 `boardSlideUp/Down`（`widgets.css`）；卡片描边指针追光 `@property --spot`（`widgets.css` + `utils/spotlight.js`）；浮层 `panelIn` / `widgetMenuIn` / `folderPop` / `mergeHintIn`（`global.css`、`WidgetBoard.css`）；**设置抽屉切换标签页** `sdTabIn` + 分组卡片错峰 `sdBlockIn`（`global.css` 的 `.sd-content`，`SettingsDrawer.jsx` 以 `key={activeTab.key}` 重挂载内容区）；**壁纸切换交叉淡入** `bgCrossfade`（`global.css` 的 `.bg-layer.is-current`，`Background.jsx` 叠层：新层淡入、旧层垫底、`animationend` 或 900ms 兜底移除）；**日历翻月** `calMonthNext/Prev`（`CalendarWidget.css`，`CalendarWidget.jsx` 以 `viewMonth` 为 key 重挂载 `.cal-month-days` 并按 `monthDir` 定方向）；**倒计时秒数跳动** `cdTick`（`CountdownWidget.css`，`countdownShared.jsx` 以 `model.seconds` 为 key 重挂载 `.cd-seconds`）；**主时钟秒数跳动** `clockSecTick`（`global.css` 的 `.clock-seconds`，`Hero.jsx` 以秒数为 key）；**时钟双击切换极简模式**（`Hero.jsx:49` `onDoubleClick` → `update({ minimal: !config.minimal })`，`App.jsx:111` 写 `data-minimal`，`global.css:768-800` 隐藏看板/页脚并显示 `.minimal-exit` 退出钮）**；世界时钟跨分钟** `worldMinuteTick`（`WorldClockWidget.css` 的 `.world-time`，以时间文本为 key）；**搜索引擎切换** `engineBadgeIn / engineNameIn`（`global.css` 的 `.search-box .engine-badge / .engine-name`，`SearchBar.jsx` 以引擎 key 重挂载）；**热搜换平台** `hotItemIn`（`HotListWidget.css` 的 `.hot-item` 错峰，`HotListWidget.jsx` 以 `activeKey` 为 `ol` key）；**顶栏 / 深浅色切换图标** `iconSwapIn`（`global.css` 的 `.topbar-actions .icon-btn svg.lucide`）、`themeSwitchPop`（`ThemeSwitch.css` 的 `button.is-on svg.lucide`）；**天气图标环境微动**（`WeatherIcon.css`：云 `wxFloat`、太阳 `wxPulse / wxSpin`、雨 `wxRain`、雪 `wxSnow`、闪电 `wxFlicker`、星星 `wxTwinkle`，`WeatherIcon.jsx` 给 SVG 元素加 `wx-*` 类，无限循环并自带 reduced-motion 停用分支）
- **沿用要求**：缓动用 `--ease-out` / `--ease-spring`（token 见 `global.css`）；重播型动画统一用「变化量作 React key 重挂载 + CSS animation」或 WAAPI，不要用 setTimeout 切类名；`global.css` 末尾的 `@media (prefers-reduced-motion: reduce)` 已把所有 `animation-duration / transition-duration` 压到 `0.001ms !important`，新增 CSS 动画无需再单独写减弱分支（靠 `animationend` 收尾的逻辑仍会触发；如动画可能被跳过，补一个超时兜底，参考 `Background.jsx`）；动效幅度克制（位移 ≤ 12px、时长 0.3–0.45s），不要给每秒重渲染的路径加重量级动画。

### 组件级 CSS 按需导入（@ 别名）

- **实现位置**：`vite.config.js:9-13`（`alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }`）；`src/main.jsx:4-5`（仅全局 `global.css` + `widgets.css`）；25 个组件末尾 `import '@/styles/<组件名>.css'`（如 `WidgetBoard.jsx:40`、`WeatherWidget.jsx:9`、`MemoWidget.jsx:14`、`AddIconDialog.jsx:31`）。
- **结构说明**：公共设计变量、页架、卡片基础、栅格与通用档位留在 `global.css` / `widgets.css`；各组件私有布局、弹窗、响应式断点拆到同名 CSS 文件，由组件自身引入；Vite 构建时把 `@` 解析成相对资源，产物兼容 `chrome-extension://`。
- **解决的问题**：原 7490 行 `widgets.css` 巨型文件难以维护，拆分后样式与组件同频改动、按需加载。
- **沿用要求**：新增组件必须建 `src/styles/<组件名>.css` 并在组件末尾 import；修改公共卡片/栅格/设计变量才动 `global.css` / `widgets.css`；别名 `@` 仅用于样式导入，业务 JS 仍使用相对路径。

### 网格瀑布流与 FLIP 拖拽换位

- **实现位置**：`src/components/WidgetBoard.jsx:95-110`（`SWAP_SLIDE_*`、`LAYOUT_SWITCH_*`、`ROW_TRACK_HEIGHT=2`、动态 `rowUnit`/`resolveCardRowSpan`）、`:140-200`（findInsertBeforeKey）、`:348-367`（ResizeObserver 同步行跨度）、`:400-480`（prepareSlotFlip 记录旧矩形含宽高 + useLayoutEffect：形变 / FLIP）、`:601-784`（拖拽全链路）、`:872-887`（applySize 布局切换入口）、`:1038-1045`（gridColumn/gridRow 计算）；`src/styles/widgets.css:13-42`、`:86-150`、`:186-212`；`src/styles/WidgetBoard.css:54-84`。
- **结构说明**：隐藏组件相对位置不变，拖拽期间仅改 `previewOrder` 映射 CSS `order`；指针锚点用 `offsetLeft/offsetTop` 而非 `getBoundingClientRect` 避开进行中动画位移；`useLayoutEffect` 在绘制前取消旧动画并基于新旧 rect 差启动 280ms `node.animate` FLIP；入场动画播完或拖拽开始即标 `is-entered`，换位只走 FLIP 不重播 `widgetIn`。右键改尺寸时 `applySize` 额外把目标 key 写入 `layoutSwitchRef` 并置 `layoutSwitchKey` state（槽位加 `is-layout-switching`，`LAYOUT_SWITCH_DURATION + 80`ms 后清除）；`useLayoutEffect` 一次性消费 `layoutSwitchRef`，对该槽位播放「位移 + 宽高」WAAPI 形变（360ms，`maxWidth: none` 保证缩小布局时旧宽度可完整过渡），其余槽位仍走 280ms 位移 FLIP；`ResizeObserver` 的 `syncSpan` 跳过动画中的槽位，避免把中间态写回 `grid-row`；CSS 侧 `.widget-slot.is-layout-switching` 抬高 `z-index` 并让 `.widget-head` / `.widget-body` 播放 `widgetLayoutContentIn` 淡入（`prefers-reduced-motion` 时关闭）。
- **解决的问题**：瀑布流密集回填下拖拽换位不跳变、不中断原生拖拽、不触发入场闪烁，且内容撑高不压下方元素。
- **沿用要求**：修改拖拽/排序逻辑必须保持 `previewOrderRef` / `dragKeyRef` / `committedDropRef` 与 `SWAP_MIN_INTERVAL=80` / `SWAP_MIN_MOVE=8` 防抖；布局切换必须保持「`prepareSlotFlip()` 在 `update` 之前调用、`layoutSwitchRef` 只在 `useLayoutEffect` 消费一次、卸载时 `clearTimeout(layoutSwitchTimerRef)`（`:325`）」；不要删除 `is-entered` 标记、`ResizeObserver` 兜底、`prefers-reduced-motion` 分支或 `offsetLeft` 坐标口径。

### 首屏代码分割（React.lazy + useLazyMounted）

- **实现位置**：`src/utils/lazy.js:4-10`（`useLazyMounted(active)`：首次激活后 `mounted` 恒 true，关闭抽屉/弹窗不卸载）；`src/App.jsx:19-20`（SettingsDrawer / WallpaperLibrary `lazy`）、`:27-28`（两个 `useLazyMounted`）、`:131-146`（`{mounted && <Suspense fallback={null}>…}`）；`src/components/WidgetBoard.jsx:42-44`（AddIconDialog / FolderPanel / WidgetIconEditor lazy）、`src/components/GroupBar.jsx:17-18`（GroupFormModal / GroupSidebarSettings lazy）、`src/components/widgets/CountdownWidget.jsx:9`（CountdownSettingsModal lazy）；`vite.config.js:15-23`（`manualChunks` 拆 react-vendor）；`index.html:8-87`（`#app-boot` 纯 CSS 占位骨架，App `useEffect` 首次提交后移除）
- **结构说明**：重型 UI（设置抽屉、壁纸库、图标弹窗、分组表单、倒计时配置弹窗）全部 `lazy(() => import(...))`；小组件级弹窗同样懒加载：`DateDetailModal`（CalendarWidget.jsx:9）、`WeatherDetailModal`（WeatherWidget.jsx:11）、`HotListModal`（HotListWidget.jsx:9）、`DockManageModal`（DockWidget.jsx:12）、`BookmarkFormDialog`（BookmarksWidget.jsx:13，用于拆出 antd Form / AutoComplete）、`CryptoToolModal`（CryptoToolWidget.jsx:6）——全仓 14 处 `lazy()`、10 个宿主；宿主用 `useLazyMounted(open)` 控制挂载——首次打开才下载代码，关闭后保持挂载不丢内部状态（如表单草稿）；`Suspense fallback={null}` 首次加载期间不渲染；react/react-dom/scheduler 单独成 chunk
- **解决的问题**：首屏 JS 从 1,280.59kB（gzip 415.59kB）降至主 chunk 592.07kB（gzip 204.44kB），新标签页打开即用
- **沿用要求**：新增重型弹窗/面板/抽屉**必须**走 `lazy + useLazyMounted + Suspense` 三件套，不要静态 import 进主包；轻量小组件（NODES 内 10 个）保持静态导入；不要给 `useLazyMounted` 加「关闭即卸载」逻辑（会丢状态）

**已排除的伪模式（扫描信号 ≠ 结论）**

- Factory —— 命中 `createRoot`（`main.jsx:9`）、`createDefaultConfig`（`defaults.js:276`）、`createGroup`/`createGroupId`（`groups.js:33-56`）、`createEngineKey`（`searchEngines.js:25-27`）、`createObjectURL`/`createElement`（DOM API）；均为普通工厂函数或 DOM API，无多态返回，不构成 Factory 模式。
- MVC —— `weather.js` 命中 "controller" 来自 `new AbortController()`（`:39`），与 MVC 无关。
- Chain of Responsibility —— `events.js` 命中 "handler" 只是回调参数名（`:11-14`）。
- Command —— `sync.js:103` 的 `execCommand` 是剪贴板 API，非命令模式。
- Observer 已部分成立（见上「事件总线」，现 3 个事件名用例），不升级为项目级强制范式；`utils/theme.js:15-21` 与 `GroupBar` 的 window 监听属 DOM 事件订阅，不是自定义事件总线。

---

## 6. 代码风格规范（强制）

> 本章约定直接用于代码审查。每条附证据文件。历史遗留偏离项见 6.5。

### 6.1 格式

| 项目 | 约定 | 证据 |
| --- | --- | --- |
| 缩进 | 2 空格，禁 Tab；JSX 嵌套按层级递增 2 空格；CSS 同样 2 空格 | `src/App.jsx:15-81`、`src/store/ConfigContext.jsx:8-29`、`src/components/Widget.jsx:1-23`、`src/styles/widgets.css:13-38`（扫描摘要的「4 空格」是多级缩进的行首统计误判，源码实际为 2 空格） |
| 引号 | JS 字符串用单引号；JSX 属性与 HTML 用双引号；模板字符串用反引号；跨行拼接用 `+` | `src/config/widgets.js:8-35`、`src/App.jsx:50`、`src/utils/sync.js:129` |
| 分号 | 语句末尾不加分号（扫描分号密度 0.0） | `src/utils/events.js:7-15`、`src/components/Widget.jsx:1-23` |
| 换行符 | LF（扫描 48/48 文件 LF） | — |
| 行宽 | 无成文上限；现有 92 行超过 120 字符，以语义完整为准，不要为凑行宽拆碎表达式 | 扫描 `style.long_lines_over_120` |
| 文件命名 | 组件 `PascalCase.jsx`；配置/服务/工具 `camelCase.js`；样式与组件同名 `PascalCase.css`（全局例外：`global.css` / `widgets.css`）；Node 脚本 `kebab-case.mjs` | `src/components/DateDetailModal.jsx`、`src/styles/WeatherWidget.css`、`src/styles/global.css`、`scripts/pack-extension.mjs` |
| CSS 组织 | 组件私有样式放 `src/styles/<组件名>.css`，由组件末尾 `import '@/styles/<组件名>.css'`；公共规则留 `widgets.css`，设计变量留 `global.css` | `src/main.jsx:4-5`、`src/components/WidgetBoard.jsx:40`、`src/styles/widgets.css:1-2` |
| CSS 命名 | kebab-case 类名；状态类 `is-*`；组件前缀（`widget-`、`sd-`、`dp-`、`cd-`、`bm-`、`cal-`、`wcm-`、`wi-`、`wd-`、`ad-`、`memo-`、`board-group-`、`engine-`、`appearance-`、`topbar-`、`hlm-`、`wpl-`、`folder-`、`group-`、`about-`、`ct-`（加密工具弹窗）、`crypto-`（加密工具卡片）） | `src/components/Widget.jsx:10`、`src/components/SettingsDrawer.jsx:1287`、`src/styles/widgets.css:86-115`、`src/styles/WidgetBoard.css:23-84` |
| CSS 变量注入 | 外观类配置由组件内联写 CSS 变量：`--sb-*`（SearchBar）、`--clock-size/--clock-font/--clock-color`（Hero）、`--icon-name-size/--icon-name-color` 与卡片 `--bm-size/--bm-radius/--bm-opacity`（WidgetBoard）；主题色 `--accent*` 例外，只由 `utils/theme.js` 写 | `src/components/SearchBar.jsx:101-107`、`src/components/Hero.jsx:22-24`、`src/components/WidgetBoard.jsx:211-218`、`:1083`、`:1138` |
| 悬停反馈 | 卡片 / 图标 / 磁贴悬停一律用 `box-shadow` 阴影反馈（含 `transition: box-shadow`），**禁用 `transform: translateY` 位移**（2026-12-26 `77e8eda` / `c868e7e` 统一：看板图标卡、书签图标、Dock 图标均从位移改为阴影） | `src/styles/WidgetBoard.css:315`、`src/styles/BookmarkIcon.css`、`src/styles/DockWidget.css`、`src/styles/BookmarksWidget.css` |

### 6.2 命名

| 实体 | 约定 | 证据 |
| --- | --- | --- |
| 变量 / 函数 | camelCase | `src/components/WidgetBoard.jsx:111-200` |
| 组件 | PascalCase，`export default function Xxx()`；需要缓存时配合 `memo(Xxx)` | `src/components/Widget.jsx:1`、`src/components/SearchBar.jsx:150`、`src/components/widgets/DockWidget.jsx:27` |
| 常量 | 模块级常量 UPPER_SNAKE（`STORAGE_KEY`、`CONFIG_VERSION`、`WIDGETS`、`WIDGET_SIZES`、`WIDGET_SIZE_KEYS`、`SIZE_TIERS`、`ROW_GAP`、`ROW_TRACK_HEIGHT`、`LAYOUT_SWITCH_DURATION`、`LAYOUT_SWITCH_EASING`、`LIGHT_MODAL_THEME`（`WidgetIconEditor.jsx:7`）；行跨度单位 `rowUnit` 已动态化，不再是常量 `ROW_SPAN_UNIT`） | `src/config/defaults.js:3-4`、`src/config/widgets.js:8-37`、`src/utils/widgetSize.js:12-18`、`src/components/WidgetBoard.jsx:95-110` |
| 模块私有函数 | camelCase 小写、不导出（`weatherPlan`、`findInsertBeforeKey`、`migrateIconGridUnit`、`webdavDirUrl`） | `src/components/widgets/WeatherWidget.jsx:24`、`src/components/WidgetBoard.jsx:140`、`src/store/ConfigContext.jsx:110`、`src/utils/sync.js:114-139` |
| 布尔值 | `is` 前缀或形容词（`isDark`、`isToday`、`live`、`narrow`、`mini`、`bar`、`column`） | `src/App.jsx:25`、`src/components/widgets/WeatherWidget.jsx:22`、`src/services/weather.js:82` |
| 事件处理 | 组件内 handler 用 `handleXxx`；回调 prop 用 `onXxx`（`onClick`、`onCancel`、`onSubmit`、`onOpenSettings`）；按钮必须 `type="button"` | `src/components/SearchBar.jsx:53-67`、`src/components/WidgetBoard.jsx:642-784`、`src/components/IconFormDialog.jsx:32-33` |
| 常量/颜色对象 | 配置段用 camelCase key；CSS 变量 kebab-case | `src/config/defaults.js:277-340`、`src/styles/global.css:4-21` |

### 6.3 注释

- **语言**：中文（UI 文案、注释、错误文案全中文）；代码标识符英文。
- **函数注释**：关键导出/非显而易见函数用 `/** ... */` 块注释说明用途、输入输出与边界；普通组件与简单函数不强制 JSDoc。证据：`src/services/weather.js:65`、`src/utils/sync.js:34`、`src/config/widgets.js:1-5`、`src/components/WidgetBoard.jsx:136-139`、`src/store/ConfigContext.jsx:62-66`。
- **行内注释**：用 `//` 或 JSX `{/* ... */}` 解释「为什么」或兼容边界（非显而易见逻辑必须写）；例：`src/components/WidgetBoard.jsx:97`、`:234`、`:352`、`:436`（布局切换动效口径）、`src/store/ConfigContext.jsx:130`。
- **强制场景**：配置兼容/一次性迁移、降级逻辑、FLIP/网格几何口径、跨组件事件契约、非显然的 DOM/主题适配处必须有中文注释。

### 6.4 结构

- **单文件组织顺序**：imports（含末尾组件 CSS import）→ 顶层常量/辅助函数（如 `xxxPlan`、`findInsertBeforeKey`）→ 默认导出组件 → hooks → 事件处理 → 派生数据（useMemo）→ JSX 返回（弹窗/portal 放末尾）。证据：`src/components/WidgetBoard.jsx:1-59`、`:938-980`；`src/components/widgets/WeatherWidget.jsx:1-151`。
- **import 顺序**：`react` 系 → 第三方（antd、lucide-react、dayjs）→ 本地共享组件 → store/config/services/utils → 组件 CSS `import '@/styles/Xxx.css'`；业务 JS 全用相对路径，仅 CSS 使用 `@/` 别名。证据：`src/components/WidgetBoard.jsx:1-40`；`src/components/SettingsDrawer.jsx:1-62`；`src/main.jsx:1-7`。
- **错误处理**：`try/catch` + `console.warn('[iTab] ...', error)` 统一前缀；用户反馈用 `const { message } = App.useApp()`（15 个文件：AboutSection、AddIconDialog、CryptoToolModal、GroupBar、HotListModal、IconFormDialog、SettingsDrawer、WallpaperLibrary、WidgetBoard、BookmarksWidget、CountdownSettingsModal、DockWidget、MemoWidget、QuickActionsWidget、WeatherWidget）；禁止静态 `message.xxx` 导入；用户输入校验失败可直接 `throw new Error('中文文案')`，由调用处 `message.error(error.message)` 展示（`services/crypto.js:55-73`、`CryptoToolModal.jsx:47-58`）。证据：`src/store/ConfigContext.jsx:147-150`、`:161-164`；`src/services/weather.js:439-446`；`src/components/GroupBar.jsx:35`。
- **异步写法**：IO 用 `async/await`（sync.js 的 WebDAV、SettingsDrawer 的导入、pack-extension 的 `await build()`）；天气加载用 `.then/.catch/.finally` + `alive` 标志防卸载后 setState；定时器在 `useEffect` 内 `setInterval/setTimeout` 并 `return () => clearInterval/clearTimeout(...)`；编辑器防抖自动保存 600ms（`MemoWidget.jsx:123`）。证据：`src/utils/sync.js:142-166`、`src/components/widgets/WeatherWidget.jsx:38-54`、`src/components/Hero.jsx:7-14`。
- **配置写入**：顶层嵌套段/单字段一律 `patchConfig({ 段: { 字段: 值 } })`（深合并）；分组内数据一律 `update((current) => patchGroup(current, getActiveGroup(current).id, { layout / widgets / boardIcons }))`（`WidgetBoard.jsx:571-572` 的 `patchActiveGroup` 即此写法）；依赖当前数组/旧值的操作（增删改书签、boardIcons、groups、memos）用函数式 `update((current) => ...)`。证据：`src/store/ConfigContext.jsx:167-182`；`src/components/WidgetBoard.jsx:741-777`；`src/components/widgets/MemoWidget.jsx:208-240`。
- **主题与颜色**：强调色只用 CSS 变量 `var(--accent)` / `var(--accent-strong)` / `var(--accent-soft)` / `rgba(var(--accent-rgb), α)`；不要在组件里写死主题蓝，也不要重定义 `--accent*`（由 `utils/theme.js:89-96` 动态写入）。证据：`src/styles/global.css:2-4`、`src/components/SettingsDrawer.jsx:66`。
- **条件渲染**：用三元/短路/plan 布尔标志；卡片内小按钮原生 `<button type="button">` + 自定义 class，表单/弹窗/抽屉/开关/滑杆/下拉用 antd。证据：`src/components/widgets/DockWidget.jsx:67-140`；`src/components/SettingsDrawer.jsx:2`。

### 6.5 风格例外

| 位置 | 偏离项 | 原因 | 处理 |
| --- | --- | --- | --- |
| `src/utils/sync.js:207` | `storageUsage` 硬编码 `'itab.newtab.config.v1'` 未 import `STORAGE_KEY` | 历史遗留（WebDAV 之前的旧代码） | 待统一；改存储键时两处必须同步（见 9.2） |
| `src/components/SearchBar.jsx` | 早期用 `update({ search: { ...config.search, ... } })` 展开旧值 | 2026-12-23 自定义搜索引擎改造后已全部改为 `patchConfig({ search: { ... } })`（`:37`、`:46`） | 已修复，保留记录 |
| 扫描摘要 `style.indentation` | 报告为「4 空格」 | 扫描器按行首空格总宽度统计，把 2 空格的多级缩进计为 4 | 以 6.1 的「2 空格」为准 |
| `src/utils/widgetSize.js:46` | `SIZE_TIERS[preset.key] \|\| 'lg'` 的兜底档位 `'lg'` 在当前 3 档（xs/sm/md）中不存在 | 旧 5 档体系遗留，当前 `preset.key` 恒为 5 种合法 key，实际不会触发 | 属无害死分支；若恢复更多档位需同步 `SIZE_TIERS` 与 `widgets.css` |
| `README.md:124` | 项目结构段仍写 `styles/ # global.css、widgets.css`，未反映 25 个组件级 CSS | 2026-12-24 `91e9bad` 拆分 CSS 后的文档滞后（README 其他段落已更新 5 尺寸与迁移） | 待补更新；以本文件第 3 章为准 |
| `src/components/widgets/DockWidget.jsx:122` | 「云端」按钮 `onClick={() => onOpenSettings?.('data')}` 引用未声明的 `onOpenSettings`（2026-12-26 `845b535` 把组件签名改为 `{ delay, size }` 后遗留） | 该按钮只在 `dockPlan` 的 `base` 兜底分支渲染，5 种合法尺寸均走不到，属死分支；一旦渲染并点击会抛 `ReferenceError` | 待清理：删除该按钮或改为经事件总线打开设置；无 ESLint，`no-undef` 只能靠人工发现 |
| `src/components/WidgetBoard.jsx:1071` | 仍向所有小组件透传 `onOpenSettings={onOpenSettings}` | 历史遗留（Dock 曾用其打开设置）；现已无组件接收该 prop | 待清理，属无害的多余 prop |
| `src/components/widgets/CalendarWidget.jsx:27`、`:47-52`、`:168-206`；`src/styles/CalendarWidget.css:8-13`、`:15-102`、`:193-309`、`:597-634` | `calendarPlan` 的 `week` 兜底分支（5 种合法尺寸均不返回）、`weekDays`、周视图 JSX，以及 `.calendar-wrap` / `.ant-picker-*` / `.cal-week-*` 规则均不可达 | 日历从 antd `Calendar` 改为自绘视图、又新增 square / month 视图后的遗留 | 保持现状（无害）；再改日历时可顺手清理，勿据此以为日历小组件仍在用 antd `Calendar` |

---

## 7. 复用模式清单（新增功能必读）

### 7.0 复用决策树

```
要加一个新小组件？
  ├─ 是 → 7.2 三触点：新建 components/widgets/XxxWidget.jsx（套 Widget 壳 + xxxPlan 按 visual 分支）
  │        + config/widgets.js 的 WIDGETS 登记（含 category/emoji/hue）+ WidgetBoard.jsx 的 NODES 挂载
  │        + 新建 src/styles/XxxWidget.css 并在组件末尾 import '@/styles/XxxWidget.css'（7.18）
  ├─ 只是面板上自定义网址/推荐站点 → 7.5 AddIconDialog + boardIcons（当前分组）
  ├─ 需要跨组件触发动作 → 7.8 utils/events.js（参考 Dock → Bookmarks；唤起「添加图标」弹窗直接 emit('open-add-icon')）
  └─ 开关小组件显隐 → 只走「添加图标 → 小组件」页（7.2 / 7.5），设置抽屉已无此页
要读写用户配置？
  ├─ 顶层嵌套段/单字段 → useConfig().patchConfig({ 段: { 字段: 值 } })（7.1 / 7.3）
  ├─ 分组内布局/图标/显隐 → getActiveGroup + patchGroup（7.14）
  ├─ 依赖旧数组/旧值 → useConfig().update((current) => ...)
  ├─ 新配置段 → 先在 config/defaults.js 的 createDefaultConfig 给默认值，再写 config.xxx?.yyy 读取
  ├─ 外观类配置（面板图标/搜索栏/时钟）→ 照抄 resolveIconStyle / resolveSearchBar：DEFAULTS + RANGES + resolveXxx（补默认值 + 钳制非法值）
  ├─ 旧配置字段迁移/清理 → ConfigContext.jsx 的 prepareConfig 管线 + config.meta.<flag> 标记（7.3）
  └─ 倒计时工作时段 / 收入方式 → 只改 CountdownSettingsModal + countdownShared 的 readSettings / computeModel（链路 14），不要加回设置抽屉
要做多分组 / 切组？
  ├─ 分组数据 → utils/groups.js（7.14）；分组栏 → components/GroupBar.jsx；分组表单 → GroupFormModal（懒加载）
  └─ 分组切换动画 → WidgetBoard slideDir + widgets.css .is-switch-up/down
要改主题 / 主题色 / 深色适配？
  ├─ 主题色、跟随系统 → utils/theme.js（7.15）+ App.jsx 接线
  └─ 样式取值 → var(--accent*) / [data-theme='light']（第 6.4 主题与颜色）
要改搜索引擎 / 搜索栏？
  ├─ 内置引擎 → config/defaults.js 的 SEARCH_ENGINES；搜索栏外观 → resolveSearchBar（showBar/barHeight/barRadius/barOpacity）
  └─ 自定义引擎校验/拼接 → utils/searchEngines.js（7.16）
要拉外部数据？
  ├─ HTTP 数据源 → 照抄 services/weather.js 三段式（7.9）
  ├─ 榜单/目录类接口（多端点、带缓存与预取）→ 照抄 services/hotList.js 双缓存降级（7.22）
  ├─ 图片类远程源（壁纸/图库）→ 照抄 services/wallpapers.js 缓存 + stale 降级（7.21）
  ├─ 纯计算数据（历法/统计）→ services/ 纯函数 + Map 缓存（7.11）
  └─ 编解码 / 摘要（Base64 / URL / MD2 / MD4 / MD5）→ services/crypto.js + CryptoToolModal 的 ACTIONS 表（链路 15）
要做 UI 弹窗/提示？
  ├─ 图标编辑 → 网页收藏用 IconFormDialog；面板图标用 AddIconDialog + IconColorsRow + config/icons.js（7.5）；小组件角标 → WidgetIconEditor（懒加载）
  ├─ 普通消息 → const { message } = App.useApp()
  ├─ 弹窗主题 → 7.10（默认跟随全局主题；仅「含表单且不切主题」才包 LIGHT_MODAL_THEME）
  └─ 重型弹窗/抽屉/面板 → lazy + useLazyMounted + Suspense（7.23），不要静态 import 进主包
要展示站点图标/卡片？
  ├─ 站点图标 → 复用 BookmarkIcon（7.7）
  ├─ 面板图标卡片 → AddIconDialog + boardIcons（7.5）；含文件夹 → utils/folders.js（7.20）
  └─ 卡片外壳 → 复用 Widget（7.6）
要改看板尺寸 / 拖拽 / 网格？
  ├─ 尺寸预设与旧 key 映射 → config/widgets.js + utils/widgetSize.js（7.4）
  ├─ 面板图标外观（大小/圆角/透明度/间距/名称/最大宽度）→ resolveIconStyle + WidgetBoard CSS 变量（链路 13）
  ├─ 拖拽/FLIP/行跨度/尺寸切换形变动效 → WidgetBoard.jsx + widgets.css（7.19）
  └─ 日历类展示（月历 / 今日卡 / 第 N 天·第 W 周·农历）→ services/almanac.js 纯函数（7.11）+ CalendarWidget 的 plan.view 模式（链路 8）
要发 Chrome 扩展包？
  └─ npm run build:ext（7.17）；新增静态文件须进 public/manifest.json 并由脚本校验
```

### 7.1 禁止重复实现清单

| 能力 | 载体文件 | 说明 |
| --- | --- | --- |
| 用户配置读写/持久化/版本迁移 | `src/store/ConfigContext.jsx` | 只经 `useConfig()`；禁止业务组件直接 `localStorage`；迁移只加在 `prepareConfig` |
| 分组读写/迁移/规整/尺寸收敛 | `src/utils/groups.js` | `getActiveGroup` / `patchGroup` / `createGroup` / `normalizeGroups` / `normalizeLayoutSizes`；禁止手拼 `config.groups`（增删分组除外） |
| 小组件注册/默认布局/5 种尺寸/旧尺寸映射 | `src/config/widgets.js` + `src/utils/widgetSize.js` | `WIDGETS` / `WIDGET_SIZES` / `LEGACY_SIZE_ALIASES` / `LEGACY_TO_ICON_SIZE` / `normalizeWidgetSizeKey` / `resolveWidgetSize` |
| 面板图标外观/搜索栏外观/时钟字号等外观配置 | `src/config/defaults.js` 的 `resolveIconStyle` / `resolveSearchBar` / `CLOCK_SIZE` | 照抄 7.24「DEFAULTS + RANGES + resolveXxx」三件套；禁止组件内散落兜底读取 |
| 重型弹窗懒加载 | `src/utils/lazy.js` + `React.lazy` + `Suspense` | 照抄 7.23 三件套；禁止把重型 UI 静态 import 进主包 |
| 主题深浅色/主题色 | `src/utils/theme.js` | `useSystemDark` / `resolveIsDark` / `normalizeThemeColor` / `applyAccentPalette`；禁止组件自建 matchMedia 或重定义 `--accent*` |
| 自定义搜索引擎 | `src/utils/searchEngines.js` | `getAllEngines` / `resolveEngine` / `buildSearchUrl` / `validateEngineDraft` / `sanitizeEngine` |
| 图标编辑表单与配色 | `src/components/IconFormDialog.jsx` + `AddIconDialog.jsx` + `IconColorsRow.jsx` + `src/config/icons.js` + `src/config/sites.js` | 收藏用 `IconFormDialog`；面板图标用 `AddIconDialog`；配色共享 `IconColorsRow` |
| 站点图标渲染（四级兜底） | `src/components/BookmarkIcon.jsx` | 不自己写 `img + onError` |
| 跨组件事件 | `src/utils/events.js` | `emit` / `on`；现有事件名 `bookmark-create` / `open-wallpaper-library` / `open-add-icon`；不新建 `window.dispatchEvent` |
| 配置导入导出/同步码/WebDAV | `src/utils/sync.js` | 复用 `buildExportPayload`、`readConfigFile`、`makeSyncCode`、`backupToWebdav` 等 |
| 图片压缩 / Bing 壁纸高清化 | `src/utils/image.js` | `readImageAsDataUrl(file, { maxWidth, quality })`、`resolveWallpaperImageUrl(url)` |
| 节气/农历/黄历/年内天序·周序 | `src/services/almanac.js` | `solarTerms`、`nextSolarTerm`、`lunarParts`、`festivalsOf`、`dayLabel`、`dayAlmanac`、`dayOfYear`、`yearWeek`、`isoWeek`；不要手写年内天序 / 周序 |
| Base64 / URL 编解码、MD2 / MD4 / MD5 摘要 | `src/services/crypto.js` | `base64Encode` / `base64Decode` / `urlEncode` / `urlDecode` / `md2` / `md4` / `md5`；不要在组件里另写算法，也不要为此引入 crypto-js 之类依赖 |
| 天气请求 + 演示降级 | `src/services/weather.js` | `loadWeather` / `loadWeatherSummary` / `mockWeather` / `searchPlaces` / `locateCity` |
| 热搜榜实时接口 + 双缓存降级 | `src/services/hotList.js` | `loadCatalog` / `loadHotList` / `getHotSnapshot` / `prefetchHotLists` / `normalizeSubscriptions`；平台目录与离线快照在 `config/hotCatalog.js` |
| 壁纸库远程源 + 缓存 | `src/services/wallpapers.js` | `fetchBingWallpapers` / `fetchBingToday` / `fetchWallhavenWallpapers` / `formatBingDate`；动态壁纸与 Deepin 清单在 `config/wallpapers.js` |
| 面板图标文件夹（合并/重命名/解散） | `src/utils/folders.js` | `normalizeBoardIcons` / `mergeBoardIcons` / `renameFolderInIcons` / `ungroupFolderInIcons` / `boardHasSiteUrl` / `createIconId` |
| 时间格式化 | `dayjs`（`App.jsx:15` 已设 zh-cn） | 不要手写日期运算（历法算法除外，放 almanac） |
| 消息提示 | `App.useApp().message` | 禁止静态 `message` 导入 |
| 小组件显隐开关 UI | `src/components/AddIconDialog.jsx`（小组件页，`:157-158` 写分组 `widgets[key]`） | 设置抽屉已无「小组件」页；不要在别处重建组件显隐列表 |
| 弹窗主题切换按钮 | `src/components/ThemeSwitch.jsx` | 弹窗头部直接挂载 |
| 组件级样式 | `src/styles/<组件名>.css` | 按组件拆分 + `import '@/styles/Xxx.css'`，禁止新私有样式堆进 `widgets.css` |
| 界面材质（浮层玻璃 / 内嵌薄片 / 内凹输入面 / antd 控件覆写） | `src/styles/global.css` 顶部材质 token + 「antd 浮层与控件材质」段（第 5 章「材质系统」） | 新面板 / 弹窗 / 卡片 / 按钮只取 `--glass-* / --tile-* / --field-* / --icon-tile-*`；禁止写不透明面板底色或逐组件重写 antd 控件外观 |
| UI 图标 / 小组件身份图标 | `lucide-react` + `src/styles/global.css` 的 `svg.lucide` / `.glyph-tile` + `src/components/WidgetGlyph.jsx`（第 5 章「图标体系」） | 图标只从 lucide-react 导入（禁止 @ant-design/icons 与 JSX 里写 emoji 当图标）；身份图标用 `WidgetGlyph` 或 `.glyph-tile` + `--hue`；antd 弹窗关闭按钮统一 `closeIcon={<X />}` |
| 重播型动画（切页 / 翻月 / 换壁纸 / 秒数跳动 / 时钟换值 / 切换引擎 / 切换热搜平台） | 第 5 章「动效清单与约定」 | 用「变化量作 React key 重挂载 + CSS animation」或 WAAPI，缓动取 `--ease-out / --ease-spring`；全局 reduced-motion 规则已兜底，但无限循环动画（如 `WeatherIcon.css`）需显式写 `animation: none !important` 停用分支 |
| 网格跨度 / FLIP 拖拽换位 | `src/components/WidgetBoard.jsx` + `src/styles/widgets.css` | `resolveCardRowSpan` / `findInsertBeforeKey` / `prepareSlotFlip`；不要再造一套拖拽排序 |
| 扩展打包 / 校验 / 图标生成 | `scripts/pack-extension.mjs` + `scripts/build-icons.mjs` | `npm run build:ext`；不要手写 zip 或手工校验 manifest |

### 7.2 复用模式：三触点注册制（新增小组件）

- **类型**：常量 / 注册表
- **载体文件**：`src/config/widgets.js:86-98`（WIDGETS，含 category/emoji/hue）、`src/config/widgets.js:80`（WIDGET_CATEGORIES）、`src/components/WidgetBoard.jsx:47-59`（NODES）、`:278-296`（cells 合并）、`src/utils/groups.js:17-29`（createWidgetsMap / createLayout 自动生成默认显隐与尺寸）
- **复用范围**：12 个小组件全部经此注册；「添加图标 → 小组件」页按 `WIDGETS` + `category` 展示并写分组 `widgets[key]`（`AddIconDialog.jsx:108`、`:157-158`）；设置抽屉仅在「重置图标布局」时遍历 `WIDGETS` 复位尺寸（`SettingsDrawer.jsx:535-545`）
- **复用方式**：

  ```jsx
  // ① 新建 src/components/widgets/XxxWidget.jsx：default export function XxxWidget({ delay, size })
  //    末尾 import '@/styles/XxxWidget.css'
  // ② config/widgets.js WIDGETS 追加 { key:'xxx', name:'…', desc:'…', className:'w-xxx', layout:'2x2', size:{ cols:2, height:142 }, category:'效率', emoji:'🧩', hue:222 }
  // ③ WidgetBoard.jsx NODES 追加 xxx: XxxWidget
  ```

- **新增功能时的动作**：**必须**按三触点注册并配套组件级 CSS；漏 NODES 会「添加图标里有卡片但面板不渲染」，漏 WIDGETS 则组件完全不出现；每分组 `layout.sizes` / `widgets` 显隐默认值由 `createGroup`（`utils/groups.js:40-56`）从 WIDGETS 自动生成，无需手改；`layout` 必须是 5 种合法 key 之一，`category` 必须是 `WIDGET_CATEGORIES` 之一（`widgets.js:80`）。
- **破坏风险**：修改 `WIDGETS` 项 key 会使各分组已有的 `layout.order` / `layout.sizes` / `widgets` 键失效（cells 只合并 `NODES` 中已挂载的 key，`WidgetBoard.jsx:279`），不得重命名既有 key；改 `className` 影响对应 `src/styles/XxxWidget.css` 规则。

### 7.3 复用模式：配置读写双 API + 一次性迁移管线

- **类型**：组合式 / 状态层
- **载体文件**：`src/store/ConfigContext.jsx:11-31`（mergeConfig）、`:34-158`（8 个迁移/清理函数与 prepareConfig）、`:203-218`（update / patchConfig / replaceConfig / resetConfig）；`src/config/widgets.js:39-77`（尺寸别名）
- **复用范围**：SettingsDrawer（约 30+ 处 patchConfig，如 `:329` 主题、`:962` 搜索历史）、CountdownSettingsModal（`:71`~`:388`）、WidgetBoard（走 `patchActiveGroup` 的 `:571-572`、`:741-777`、`:919-936`）、GroupBar（`update(patchGroup ...)` `:120-174`）、DockWidget、BookmarksWidget（函数式 update）、MemoWidget（函数式 update `:208-240`）、WeatherWidget（`patchConfig` `:260`）
- **复用方式**：

  ```js
  const { config, update, patchConfig } = useConfig()
  patchConfig({ weather: { city: next } })            // 顶层嵌套段深合并
  update((current) => ({ ...current, memos: current.memos.filter(x => x.id !== id) }))
  // 分组内字段：update((current) => patchGroup(current, getActiveGroup(current).id, { layout: { order } }))
  ```

- **新增功能时的动作**：任何「记住用户选择」需求 = 在 `createDefaultConfig()` 加字段（带默认值）→ 组件内 `useConfig()` → 顶层段用 `patchConfig`/函数式 `update`，分组内数据用 `patchGroup`；**不要**在组件里 `localStorage.setItem`。新增旧缓存迁移 = 在 `prepareConfig` 里加纯函数 + `config.meta.<flag>` 标记（参考 `upgradeWeatherDefaultSize`、`migrateIconGridUnit`），并保证在 `mergeConfig` 之前按旧语义读取。
- **破坏风险**：`update` 是顶层浅合并，传嵌套对象会整体替换该段（丢失未传字段）；`patchConfig` 递归合并但数组整体替换；`patchConfig({ groups: [...] })` 会整体替换分组数组，分组修改必须走 `patchGroup`；改 `STORAGE_KEY` 需同步 `sync.js:207`；`prepareConfig` 的迁移顺序调换会让新语义尺寸 key 被旧换算表再次映射（`ConfigContext.jsx:130` 注释）。

### 7.4 复用模式：5 种尺寸 + visual 视觉档位（size → xxxPlan）

- **类型**：工具层 + 组合式约定
- **载体文件**：`src/config/widgets.js:7-77`（CELL_SIZE=56、ROW_GAP=30、WIDGET_SIZES 5 项含 visual、LEGACY_SIZE_ALIASES、LEGACY_TO_ICON_SIZE、normalizeWidgetSizeKey）、`src/utils/widgetSize.js:12-50`（SIZE_TIERS xs/sm/md、fallbackPresetKey、resolveWidgetSize）、`src/components/Widget.jsx:3-8`、`src/styles/widgets.css:372-465`；12 个组件的 `xxxPlan(size)`（`WeatherWidget.jsx:24`、`HotListWidget.jsx:17`、`CountdownWidget.jsx:17`、`DaysWidget.jsx:17`、`AlmanacWidget.jsx:8`、`DockWidget.jsx:20`、`BookmarksWidget.jsx:16`、`CalendarWidget.jsx:20`、`MemoWidget.jsx:22`、`QuickActionsWidget.jsx:12`、`WorldClockWidget.jsx:30`、`CryptoToolWidget.jsx:31`）
- **复用范围**：全部 12 个小组件；`WidgetBoard.jsx:84-92`（resolveSize）、`:1071`（传入 `size`）
- **复用方式**：

  ```js
  function xxxPlan(size) {
    const key = size?.visual || size?.key || ''
    const base = { /* 默认内容标志 */ }
    if (key === 'mini') return { ...base, /* 1x1 迷你卡 */ }
    if (key === 'bar') return { ...base, /* 2x1 横条卡 */ }
    if (key === 'column') return { ...base, /* 1x2 竖条卡 */ }
    if (key === '1x1') return { ...base, /* 旧视觉 1x1 = 新 2x2 */ }
    if (key === '2x1') return { ...base, /* 旧视觉 2x1 = 新 4x2 */ }
    return base
  }
  const plan = useMemo(() => xxxPlan(size), [size])
  ```

- **新增功能时的动作**：新小组件必须接 `size` prop 并实现 `xxxPlan(size)`，按 `size?.visual || size?.key` 分支，覆盖 `mini / bar / column / 1x1 / 2x1` 并给 `base` 默认（需要整块不同视图时用 `view` 字段 + `plan.view === 'x'` 条件渲染，如 `CalendarWidget.jsx:20-28`、`:86-153`）；改尺寸预设 key 时同步 `SIZE_TIERS`、`LEGACY_SIZE_ALIASES`、`LEGACY_TO_ICON_SIZE` 与 `WidgetBoard.css:54-84` 的 5 格菜单；未知尺寸由 `normalizeWidgetSizeKey` + `fallbackPresetKey` 兜底到合法预设。
- **破坏风险**：`visual` 字段让 2x2 复用旧 `1x1` 计划、4x2 复用旧 `2x1` 计划，误改 `visual` 会整体错配内容计划与 CSS；`SIZE_TIERS` 与 `WIDGET_SIZES` 不同步会让档位落到兜底；各分组 `layout.sizes` 只存 5 种 key，新增预设必须同时提供 `LEGACY_SIZE_ALIASES` 映射；`plan` 新增字段时忘记给默认（如 `mini`/`bar`/`column`）会在 JSX 里静默隐藏。

### 7.5 复用模式：添加图标弹窗 + 图标编辑表单 + 面板图标卡片（boardIcons）

- **类型**：组合式 / 数据
- **载体文件**：`src/components/AddIconDialog.jsx:53-310`（面板「添加图标」弹窗：小组件 / 网址导航 / 自定义图标三页，`useConfig` + `getActiveGroup`/`patchGroup` 直接维护目标分组 `boardIcons` 与 `widgets`）、`src/components/IconFormDialog.jsx:19-54`（网页收藏用表单）、`src/components/IconColorsRow.jsx:4`、`src/config/icons.js:7-16`、`src/config/sites.js:7-132`（`SITE_CATEGORIES` 17 类 / `SITE_DIRECTORY` 推荐站点）、`src/components/WidgetBoard.jsx:278-296`（cells 合并）、`:911-936`（openIconModal / removeBoardIcon）、`:938-980`（modals 公共节点）、`:1077-1147`（图标卡片渲染）；收藏侧 `src/components/widgets/BookmarksWidget.jsx:13`（懒加载 `BookmarkFormDialog`）、`:258`
- **复用范围**：2 处宿主（网页收藏 → `IconFormDialog`；面板图标 → `AddIconDialog`）；图标配色、Emoji 预设、站点目录共享；`boardIcons` 为分组内持久化数据段（`utils/groups.js:46` 默认 `[]`）
- **复用方式**：

  ```jsx
  // 网页收藏（IconFormDialog）
  <IconFormDialog open={...} title="添加网页收藏" resetToken={token}
    initialValues={...} initialIcon={...} onCancel={...} onSubmit={...} />
  // 面板图标（AddIconDialog，自管新增/编辑/保存并继续，读写目标分组）
  <AddIconDialog open={...} editing={iconDataOrNull} resetToken={token} onClose={...} />
  ```

- **新增功能时的动作**：网页收藏的图标编辑继续用 `IconFormDialog`；面板「添加图标」的三类来源分别扩展 `WIDGETS` 元数据（category/emoji/hue）、`config/sites.js` 站点目录、`AddIconDialog` 自定义表单，不要另起弹窗；新增「面板上自定义条目」沿用目标分组的 boardIcons 模式：key 前缀 `bi:`、固定 56px（`BOOKMARK_ICON_SIZE`）、参与 `layout.order`；删除时同步清理 `layout.order`/`layout.sizes`/`layout.icons`（参考 `removeBoardIcon` `WidgetBoard.jsx:919-936`）。
- **破坏风险**：`IconFormDialog` 的 props/校验规则被收藏宿主使用；`AddIconDialog` 直接读写目标分组的 `boardIcons` 与 `widgets[key]`，改 `boardIcons` 字段形状需同步 `BookmarkIcon` / `WidgetBoard` 渲染与编辑回填；`bi:` 键参与 cells 排序，若代码假设「cells 全是 WIDGETS 组件」会报错（`WidgetBoard.jsx:676-677`、`:752` 已按 `bi:` 前缀分支）；弹窗主题样式依赖 `body[data-theme]` 与 `.ad-*` 变量别名（`AddIconDialog.css`）。

### 7.6 复用模式：Widget 卡片外壳

- **类型**：组合式
- **载体文件**：`src/components/Widget.jsx:1-23`；12 个小组件全部使用（如 `WeatherWidget.jsx:394`、`BookmarksWidget.jsx:156`、`DockWidget.jsx:78`、`CalendarWidget.jsx:74`、`CountdownWidget.jsx:46`、`MemoWidget.jsx:314`、`QuickActionsWidget.jsx:83`、`CryptoToolWidget.jsx:48`）
- **复用方式**：`<Widget className title extra delay size onClick>{children}</Widget>`；`Widget` 输出 `section.widget is-{tier} is-{visual}`、`header.widget-head` + `.widget-body`
- **新增功能时的动作**：所有新卡片必须包 `<Widget>`，把标题/右上角操作放 `title`/`extra`，不要自写 `<section class="widget">`；动画延迟用 `delay={index * 60}`（`WidgetBoard.jsx:1071`）与 `animationDelay`（`Widget.jsx:11`）。
- **破坏风险**：改 `Widget.jsx` 的 class 结构会影响 `widgets.css` 的 `.widget`、`.widget-head`、`.widget-body` 以及所有 12 个组件的尺寸档位样式与各组件级 CSS。

### 7.7 复用模式：BookmarkIcon 四级兜底

- **类型**：组件
- **载体文件**：`src/components/BookmarkIcon.jsx:1-55`（导出 `EMPTY_ICON`、`iconSignature`）；消费方 `BookmarksWidget.jsx:6`、`:209` 卡片、`DockWidget.jsx:5`、`:101`/`:112`/`:133`、`WidgetBoard.jsx:27`（面板图标卡片 `:1096`、`:1140`）
- **复用方式**：`<BookmarkIcon item={{ name, url, icon }} />`；图标形式优先级：emoji → letter → 自定义图片/站点 favicon → 首字母渐变；`key={iconSignature(icon, url)}` 在图标或网址变化时重挂载重置 `broken` 状态；尺寸/圆角由宿主传 CSS 变量 `--bm-size` / `--bm-radius`（`BookmarksWidget.jsx:57`、`WidgetBoard.jsx:1083`、`:1138`）
- **新增功能时的动作**：任何展示外部站点图标的位置直接复用，不要自写 `img + onError` 兜底；自定义图标值走 `AddIconDialog` / `IconFormDialog` 的规范化输出（`{ type, value, color }`）。
- **破坏风险**：`iconSignature` 逻辑或 `EMPTY_ICON` 形状变化会影响收藏、Dock、面板图标三处渲染与编辑回填。

### 7.8 复用模式：跨组件事件总线

- **类型**：工具层
- **载体文件**：`src/utils/events.js:7-15`；用例 `DockWidget.jsx:64`（发） ↔ `BookmarksWidget.jsx:66`（收）、`TopBar.jsx:51` / `QuickActionsWidget.jsx:64`（发） ↔ `App.jsx:43`（收）、`DockWidget.jsx:61`（发） ↔ `WidgetBoard.jsx:916`（收，打开「添加图标」弹窗）
- **复用范围**：3 个事件名 / 4 处 emit / 3 处订阅（bookmark-create、open-wallpaper-library、open-add-icon）
- **复用方式**：

  ```js
  // 发送方
  emit('bookmark-create')
  // 接收方：on 返回解绑函数，直接作为 useEffect cleanup
  useEffect(() => on('bookmark-create', openCreate), [active])
  ```

- **新增功能时的动作**：A 组件要唤起 B 组件动作、但不想互相 import 时复用；事件名用 kebab-case；接收方要保证订阅的 effect 依赖正确且在重挂载时重新绑定。
- **破坏风险**：事件名是隐式契约，改名需两端同步；`emit` 是同步派发，接收方未挂载（如收藏组件被隐藏）事件会丢失——DockWidget 已用 `getActiveGroup(config)?.widgets?.bookmarks === false` 先提示，并改为 `emit('open-add-icon')` 让看板打开「添加图标」弹窗（`WidgetBoard` 常驻挂载，该事件不会丢）。

### 7.9 复用模式：外部请求降级模板（weather）

- **类型**：服务层模板
- **载体文件**：`src/services/weather.js:38-48`（fetchJson + AbortController 6s 超时）、`:122-154`（locateCity：Geolocation + 逆地理编码）、`:201-240`（searchPlaces 城市搜索加权排序）、`:257-280`（fetchWeatherSummary 轻量摘要）、`:282-300`（loadWeatherSummary 双层降级）、`:302-359`（fetchLiveWeather 在线双请求）、`:361-437`（mockWeather 全字段演示数据）、`:439-446`（loadWeather 降级出口）
- **复用范围**：WeatherWidget（主天气）、WeatherDetailModal（非当前城市摘要 `WeatherWidget.jsx:232-245`）
- **复用方式**：`fetchJson` 内部 `AbortController` + `setTimeout` 6s，`finally` 清定时器；`loadXxx` 内 try 在线 → catch `console.warn('[iTab] ...')` → 返回 `mockXxx`（输入 + 当天种子保证稳定）；返回对象带 `live` 标记，UI 据此显示「演示数据」提示。城市搜索用 `searchPlaces`（按人口/行政中心 featureCode 加权排序，过滤同名村落），定位用 `locateCity`（逆地理编码失败仍返回坐标兜底）。
- **新增功能时的动作**：接任何第三方 API 复制这套三段式；必须给用户可见的「降级」提示；不要吞掉错误（保留 `[iTab]` 前缀 warn）；新增城市/地点类数据源复用 `searchPlaces` 的加权排序口径，不要自写 fetch。
- **破坏风险**：`loadWeather`/`loadWeatherSummary` 返回值字段（`live`、`city`、`temp`、`days`、`hourly` 等）被组件直接消费，改契约需同步组件；`fetchJson` 不应改成无超时；`mockWeather` 字段缺项会让 UI 显示 `undefined`，新字段必须同样兜底。

### 7.10 复用模式：antd 消息 + 弹窗主题双轨

- **类型**：样式 / 交互约定
- **载体文件**：`src/App.jsx:105`（`<AntApp>` 容器）；15 个文件用 `App.useApp()`；`ThemeSwitch.jsx:10-38`；`WidgetIconEditor.jsx:7-13`、`:15-67`（`LIGHT_MODAL_THEME` 唯一包装，弹窗自身懒加载）；`DateDetailModal.jsx:54`、`CountdownSettingsModal.jsx:166`（挂 ThemeSwitch）
- **复用方式**：

  ```js
  const { message } = App.useApp()                        // 禁用静态 message 导入
  <ThemeSwitch />                                          // 跟随主题弹窗头部
  <AntConfigProvider theme={LIGHT_MODAL_THEME}>…</AntConfigProvider> // 仅「含表单且不切主题」
  ```

- **新增功能时的动作**：需要提示/确认时用 `App.useApp()` + antd 组件（危险操作确认用 `modal.confirm`，如 `GroupBar.jsx:144`）；新弹窗默认跟随全局主题，仅当含 antd 表单且不做主题切换时才照抄 `LIGHT_MODAL_THEME` 包装；需要弹窗内切主题时挂 `ThemeSwitch` 写回 `config.theme` 并关闭 `followSystem`。
- **破坏风险**：移除 `<AntApp>` 会让所有 `App.useApp()` 失效；把全局主题弹窗误包 `LIGHT_MODAL_THEME` 会出现深浅色不一致；`ThemeSwitch`/`TopBar` 手动切主题必须同时传 `followSystem:false`，否则「跟随系统」开启时点击无效。

### 7.11 复用模式：纯计算服务层 + 模块级缓存

- **类型**：服务层 / 数据
- **载体文件**：`src/services/almanac.js:50-79`（`termCache` + `solarTerms`）、`:84-95`（`nextSolarTerm`/`solarTermOfDay`）、`:101-118`（`dayOfYear`/`yearWeek`/`isoWeek`）、`:292`（`lunarParts`）、`:406-438`（`festivalsOf`/`dayLabel`/`dayAlmanac`）；`src/components/widgets/countdownShared.jsx:92-102`（`workdayCache`）；消费方 `AlmanacWidget.jsx:3`、`countdownShared.jsx:2`、`CalendarWidget.jsx:5`（含 `dayOfYear` / `yearWeek` / `lunarParts`，`todayInfo` 见 `:61-69`）、`DateDetailModal.jsx:6`
- **复用方式**：纯函数入参 `Date` → 结构化结果；模块级 `Map` 按年/月缓存；不读 config、不依赖 React。
- **新增功能时的动作**：历法/统计类新算法放 `services/`，写成纯函数 + 模块级缓存，组件只调用不实现；需要实时刷新的展示组件用 `useMemo(() => fn(now), [now])` 派生。
- **破坏风险**：`almanac.js` 内部常量/缓存键改动影响 4 个消费组件；节气公式精度有限（黄经误差约 0.01°，约 15 分钟，`almanac.js:1-5` 注释），不要拿去当精确天文时刻。

### 7.12 复用模式：配置导入导出 / 同步码 / WebDAV

- **类型**：工具层
- **载体文件**：`src/utils/sync.js:4-214`（全部）；调用方 `SettingsDrawer.jsx:53-62`（import）、`:171-209`（导入/同步码）、`:217-263`（WebDAV）、`:1175-1242`（WebDAV 表单）；`QuickActionsWidget.jsx:7`、`:37-53`；`CryptoToolModal.jsx:6`、`:77-90`（复用 `copyText`）
- **复用方式**：导出 `buildExportPayload` → `downloadConfig`；导入 `readConfigFile`（内部 `assertConfigLike`）→ `replaceConfig`（内部走 `prepareConfig` 迁移旧格式与尺寸）；同步码 `makeSyncCode`/`parseSyncCode`（前缀 `ITAB1-`）；WebDAV `probeWebdav`/`backupToWebdav`/`restoreFromWebdav`（目录 `itab`、文件 `itab-config.json`，MKCOL 容忍 405/409）；隐藏 `<input type="file">` + onChange 先 `event.target.value = ''` 复位（`SettingsDrawer.jsx:144`、`:173`、`QuickActionsWidget.jsx:45`）
- **新增功能时的动作**：涉及配置迁移/备份直接 import 现有函数；敏感字段（如密码）必须像 `webdav.password` 一样在 `buildExportPayload` 中清空；云端备份载荷保留授权码但写入 `webdav.lastBackupAt`；恢复走 Popconfirm；旧版配置导入时自动走分组迁移与图标单元换算（`ConfigContext.jsx:128-136`）。
- **破坏风险**：`assertConfigLike` 是导入文件与云端备份共用校验；`buildExportPayload` 被导出/同步码/WebDAV 共用，改变字段剥离规则会影响三种迁移通道；`webdavDirUrl` 强制 `http(s)://`。

### 7.13 复用模式：秒级/低频自刷新定时器

- **类型**：组合式
- **载体文件**：`src/components/Hero.jsx:7-14`（`useNow` 1s）、`WorldClockWidget.jsx:43-46`（1s）、`CountdownWidget.jsx:34-37`（1s）、`CountdownSettingsModal.jsx:43`（1s）、`AlmanacWidget.jsx:21-24`（30s）
- **复用方式**：`const [now, setNow] = useState(() => new Date())`；`useEffect(() => { const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer) }, [])`；初值用惰性 `useState(() => ...)` 避免首次多余计算。
- **新增功能时的动作**：需要实时刷新的组件复制「setInterval + cleanup + 惰性初值」三行式；低频展示放宽到 30s；纯展示格式化直接用 dayjs/Intl，不引入额外时间库。
- **破坏风险**：未清理定时器会在 StrictMode 下双跑/卸载后泄漏；1s 定时器会让组件每秒重渲染，不要在每秒重渲染路径里做重计算或大列表渲染（用 useMemo/移出组件）。

### 7.14 复用模式：看板分组数据层（groups.js + GroupBar + WidgetBoard）

- **类型**：数据 / 状态层
- **载体文件**：`src/utils/groups.js:3-12`（normalizeLayoutSizes）、`:17-56`（createWidgetsMap / createLayout / createGroupId / createGroup）、`:58-115`（migrateLegacyGroups / normalizeGroups）、`:117-137`（getActiveGroup / patchGroup）；`src/components/GroupBar.jsx:115-173`（增删改切）；`src/components/WidgetBoard.jsx:218-224`（读取当前分组）、`:571-572`（patchActiveGroup）、`:503-548`（滚轮切组）；`src/store/ConfigContext.jsx:128-136`（迁移管线）；`src/components/AddIconDialog.jsx:157-173`、`src/components/SettingsDrawer.jsx:535-545`（仅「重置图标布局」写当前分组 `layout`）
- **复用范围**：`config.groups[]` 被 GroupBar / WidgetBoard / AddIconDialog / DockWidget / SettingsDrawer（仅重置图标布局）消费，`GroupFormModal` 只取 `GROUP_ICON_PRESETS`；`activeGroupId` 被 GroupBar、WidgetBoard 滚轮逻辑读取
- **复用方式**：

  ```js
  const { config, update } = useConfig()
  const active = getActiveGroup(config)
  update((current) => patchGroup(current, getActiveGroup(current).id, { layout: { sizes: { ... } } }))
  // 切换分组只改顶层指针：update({ activeGroupId: next.id })
  ```

- **新增功能时的动作**：分组级新字段 → `createGroup` 默认值、`normalizeGroups` 规整、`patchGroup` 白名单三处同步；组件读取一律 `getActiveGroup(config).xxx`，禁止读顶层 `config.layout/widgets/boardIcons`（已不存在）；切换/新增/删除分组复用 `GroupBar` 的写法（新增可复制当前分组 `clonePlain`，空白组 `createWidgetsMap(false)`，删除至少保留 1 个）。
- **破坏风险**：`GroupBar` 增删分组直接 `update` 整个 `groups` 数组；`WidgetBoard` 以 `key={groupId}` 重挂载看板（切组时清空菜单/拖拽态）；`id` 一旦生成不可变（`createGroupId` 时间戳 36 进制 + 自增序号），改 id 会让 `layout`/`widgets` 关联失效；`activeGroupId` 失效时 `getActiveGroup` 回退到第一个分组；不开启 `rememberGroup` 时每次启动强制复位到第一个分组（`ConfigContext.jsx:45-51`）。

### 7.15 复用模式：主题色 / 跟随系统（utils/theme.js）

- **类型**：工具层 + 状态约定
- **载体文件**：`src/utils/theme.js:13-23`（useSystemDark）、`:29-32`（resolveIsDark）、`:63-66`（normalizeThemeColor）、`:74-83`（buildAccentPalette）、`:89-96`（applyAccentPalette）；`src/App.jsx:29`（useSystemDark）、`:75-76`（isDark / themeColor）、`:79-86`（body.dataset.theme / applyAccentPalette）；`src/components/SettingsDrawer.jsx:92`、`:329`、`:337`、`:352`、`:373`；`ThemeSwitch.jsx:12-13`、`TopBar.jsx:14`、`:23`、`:44`；`src/config/defaults.js:246-247`；`src/styles/global.css:2-37`
- **复用范围**：App、SettingsDrawer、ThemeSwitch、TopBar 4 处解析 `isDark`；`--accent*` 被全局与 25 个组件级 CSS 引用
- **复用方式**：

  ```js
  const systemDark = useSystemDark()
  const isDark = resolveIsDark(config.theme, config.followSystem, systemDark)
  // 手动切换：update({ theme: 'light' | 'dark', followSystem: false })
  // 跟随系统：patchConfig({ followSystem: true })
  // 主题色：patchConfig({ themeColor: '#rrggbb' | THEME_COLORS[n] })
  ```

- **新增功能时的动作**：新组件需要判断深浅色 → 复用 `useSystemDark` + `resolveIsDark`（不要自己写 `matchMedia`）；新样式需要强调色 → `var(--accent*)`；主题色预设新增 → 同时改 `THEME_COLORS` 与设置面板圆点（自动遍历）；不要在组件里写 `#1677ff`、`colorPrimary` 常量。
- **破坏风险**：删除 `applyAccentPalette` 调用会让 `--accent*` 回退到 `global.css` 默认色（主题色失效）；`buildAccentPalette` 输出字段名改变会影响全部 CSS 的 `var(--accent-*)`；`followSystem` 开启时 `config.theme` 只是最近一次手选值，不参与 `isDark` 计算。

### 7.16 复用模式：自定义搜索引擎（utils/searchEngines.js）

- **类型**：工具层 + 配置
- **载体文件**：`src/utils/searchEngines.js:13-91`（normalizeEngineUrl / isBuiltinEngine / createEngineKey / sanitizeEngine / normalizeCustomEngines / getAllEngines / resolveEngine / buildSearchUrl / validateEngineDraft）；`src/config/defaults.js:7-15`（SEARCH_ENGINES 7 个内置）、`:284`（`search: { engine, history, customEngines: [] }`）；`SearchBar.jsx:19-33`、`:48`、`:70-120`（下拉 + 管理入口）；`SettingsDrawer.jsx:89`、`:265-311`（增删改引擎）、`:757-996`（searchSection：外观 + 管理表单与校验）
- **复用范围**：SearchBar 与 SettingsDrawer 共用 `getAllEngines` / `resolveEngine` / `validateEngineDraft`；`search.customEngines` 持久化在顶层 search 段
- **复用方式**：

  ```js
  const engines = getAllEngines(config.search.customEngines)       // 内置 + 规整后的自定义
  const engine = resolveEngine(engines, config.search.engine)     // 找不到回退内置第一项
  const target = buildSearchUrl(engine, keyword)                   // %s → encodeURIComponent
  ```

- **新增功能时的动作**：涉及搜索引擎的列表/展示统一走 `getAllEngines`（内部会 `normalizeCustomEngines` 清洗脏数据与冲突 key）；校验失败直接返回中文文案；新增引擎字段需同步 `sanitizeEngine` 白名单与设置表单；自定义 key 用 `createEngineKey()`，不得与内置 key 冲突。
- **破坏风险**：`search.engine` 指向已删除的自定义引擎时依赖 `resolveEngine` 回退；删除正在使用的引擎要在 `removeEngine`（`SettingsDrawer.jsx:299-311`）同时切回第一个内置引擎；`%s` 占位符是模板契约，缺占位符的表单会被 `validateEngineDraft` 拒绝，但 `buildSearchUrl` 仍保留直接拼接兜底。

### 7.17 复用模式：Chrome 扩展打包（manifest + pack-extension + build-icons）

- **类型**：生成 / 工程化
- **载体文件**：`public/manifest.json:1-30`（MV3、`chrome_url_overrides.newtab: index.html`、`background.service_worker: background.js`、icons 16/32/48/128、`host_permissions` http/https）、`public/background.js:1-4`（action 点击打开新标签页）、`scripts/pack-extension.mjs:1-175`（vite build → 校验 manifest/资源/PNG 尺寸/eval 检查 → 纯 Node zip → `release/itab-newtab-chrome-v{version}.zip`）、`scripts/build-icons.mjs:1-131`（4x4 超采样 + 手写 PNG 编码生成 `public/icons/icon*.png`）、`vite.config.js:6`（`base: './'`）、`vite.config.js:9-13`（`@` 别名）、`package.json:9`（`build:ext`）
- **复用范围**：`npm run build:ext` 一键构建并打包（`--skip-build` 复用现有 dist 仅校验打包）；`node scripts/build-icons.mjs` 重生成图标
- **复用方式**：

  ```powershell
  npm run build:ext          # 构建 + 校验 + 打包 → release/itab-newtab-chrome-v{version}.zip
  node scripts/pack-extension.mjs --skip-build   # 仅校验 + 打包
  node scripts/build-icons.mjs                    # 重新生成 public/icons/icon{16,32,48,128}.png
  ```

- **新增功能时的动作**：新增需要随扩展分发的静态文件放 `public/`（Vite 原样拷进 `dist/`），需在 `manifest.json` 引用的路径会被 `pack-extension.mjs` 自动校验；`package.json.version` 与 `manifest.json.version` 必须同步（脚本 `:33-35` 校验）；不得引入 `eval` / `new Function`；不要改 `base: './'` 或删除 `@` 别名（`main.jsx` 与 25 个组件依赖它）。
- **破坏风险**：`manifest.json` 引用的文件缺失、图标不是 PNG 或尺寸不符、index.html 出现绝对路径 `/xxx` 都会让打包失败；`release/` 未在 `.gitignore` 中且已提交 zip，每次重打包会产生二进制 diff（见 9.2）；`host_permissions` 为 `http://*/*` 与 `https://*/*`，新增权限需评估扩展商店审核文案。

### 7.18 复用模式：组件级 CSS 拆分与按需导入

- **类型**：样式 / 工程约定
- **载体文件**：`vite.config.js:9-13`（`@` 别名）、`src/main.jsx:4-5`（全局 2 份）、25 个组件末尾 `import '@/styles/<组件名>.css'`、`src/styles/widgets.css:1-2`（公共样式声明）、`src/styles/global.css:1-37`（设计变量）
- **复用范围**：27 个共享/业务组件各自一份 CSS，覆盖 12 个小组件、设置外弹窗、分组栏与设置抽屉；全局仅 2 份
- **复用方式**：

  ```jsx
  // 组件文件末尾（所有 JS import 之后）
  import '@/styles/XxxWidget.css'
  ```

- **新增功能时的动作**：**应新建** `src/styles/<组件名>.css`（与组件同名 PascalCase）并在组件末尾 import；公共 design token、卡片基础、网格与通用档位才**应扩展** `global.css` / `widgets.css`；不要在 `widgets.css` 里追加新组件私有规则。
- **破坏风险**：`@` 别名被删除会导致全部 25 个组件与 `main.jsx` 打包失败；组件 CSS 通过全局样式表注入（非 CSS Modules），同名类选择器会跨组件污染，新增类名务必加组件前缀；断点分散在各组件 CSS（560/760/860/900/1080/1180），改全局断点需逐文件核对。

### 7.19 复用模式：网格瀑布流与 FLIP 拖拽换位

- **类型**：组合式 / 交互
- **载体文件**：`src/components/WidgetBoard.jsx:95-110`、`:140-200`、`:348-367`、`:400-480`、`:601-784`、`:872-887`（applySize 布局切换）、`:1038-1045`；`src/styles/widgets.css:13-42`、`:86-150`、`:186-212`；`src/styles/WidgetBoard.css:54-84`
- **复用范围**：当前分组全部可见单元（12 个小组件 + `bi:` 自定义图标）共用同一套拖拽与网格对齐
- **复用方式**：直接复用 `WidgetBoard` 的槽位渲染，无需在子组件内实现拖拽；需要新网格行为时沿用 `prepareSlotFlip()` + `useLayoutEffect` + `node.animate` 与 `offsetLeft/offsetTop` 锚点计算；需要「尺寸变化过渡」时沿用 `applySize` 的布局切换标记（`prepareSlotFlip()` 先记旧矩形 → `layoutSwitchRef` 标记目标 → `useLayoutEffect` 对目标槽位播放宽高 + 位移形变，其余槽位位移 FLIP）
- **新增功能时的动作**：**应复用**现有看板容器与槽位 `data-key` / `.widget-slot` / `.is-widget-cell` 约定；新增卡片内容只改组件自身，不新增拖拽监听；若调整网格几何（`CELL_SIZE` / `ROW_GAP` / `ROW_TRACK_HEIGHT` / `grid-auto-rows`），必须同步 `config/widgets.js:7-35`、`WidgetBoard.jsx:84-110` 与 `widgets.css:13-42`、`:86-150`；**改 `iconStyle.size`/`gap` 会联动行跨度**（`rowUnit = (iconSize + rowGap) / 2`），改外观范围滑块时须回归瀑布流对齐
- **破坏风险**：`previewOrder` 仅改 CSS `order` 而 DOM 顺序不变，任何依赖 DOM 顺序的逻辑（如键盘导航、querySelectorAll 索引）会与视觉顺序不一致；`is-entered` 缺失会让换位重播 `widgetIn` 闪烁；`SWAP_MIN_INTERVAL=80` / `SWAP_MIN_MOVE=8` 防抖移除会造成边界抖动；`ResizeObserver` 缺失会导致内容撑高压住下方卡片；布局切换时若漏调 `prepareSlotFlip()` 或在 `update` 之后才调，会拿不到旧矩形而变成硬切；`syncSpan` 对动画中槽位的跳过判断（`:353`）移除会把形变中间态写回 `grid-row` 造成抖动。

### 7.20 复用模式：面板图标文件夹（utils/folders.js）

- **类型**：数据 / 纯函数
- **载体文件**：`src/utils/folders.js:7-124`（`DEFAULT_FOLDER_NAME`、`FOLDER_NAME_MAX`、`createIconId`、`isFolder`、`normalizeBoardIcons`、`boardHasSiteUrl`、`mergeBoardIcons`、`renameFolderInIcons`、`ungroupFolderInIcons`）；消费方 `src/components/FolderPanel.jsx:12`（文件夹展开面板）、`src/components/WidgetBoard.jsx`（拖拽合并入口）、`src/utils/groups.js:2`（normalizeGroups 调用 normalizeBoardIcons）、`src/store/ConfigContext.jsx`（prepareConfig 经 normalizeGroups 规整）
- **复用范围**：`boardIcons` 中的文件夹项被 WidgetBoard 渲染、拖拽合并、FolderPanel 展开消费；配置读取/导入/分组规整三处统一经 `normalizeBoardIcons` 规整
- **复用方式**：

  ```js
  // 数据结构：普通图标 { id, name, url, icon? }；文件夹 { id, type: 'folder', name, children: [普通图标...] }（不支持嵌套）
  const { boardIcons, folder, added } = mergeBoardIcons(icons, targetId, sourceId)
  update((current) => patchGroup(current, groupId, { boardIcons }))
  // 规整（配置读取/导入时）：normalizeBoardIcons(list) —— 丢弃空文件夹、单图标文件夹自动解散、子项只存普通图标
  ```

- **新增功能时的动作**：面板图标的新数据操作（合并/重命名/解散/查重）一律加在 `utils/folders.js` 纯函数里，组件只调用；写入仍走 `patchGroup` 的 `boardIcons` 字段；文件夹 id 用 `createIconId()`（`bi-` 前缀 + 时间戳 36 进制 + 自增序号），图标 id 与之同源。
- **破坏风险**：`mergeBoardIcons` 沿用目标 id 保证看板排序 key 不变（合并后位置稳定），改 id 规则会让 `layout.order` 关联失效；`normalizeBoardIcons` 在每次配置读取时执行，文件夹字段形状变化需同步 FolderPanel 渲染与编辑回填；`FOLDER_NAME_MAX = 16` 截断是数据契约。

### 7.21 复用模式：壁纸库远程源（services/wallpapers.js + config/wallpapers.js）

- **类型**：服务层 / 数据
- **载体文件**：`src/services/wallpapers.js:8-13`（CACHE_KEY `itab.wallpaper.cache.v1`、TTL 6h）、`:23-38`（readCache/writeCache）、`:41-51`（fetchJson 9-10s 超时）、`:84-112`（requestBing 并发 12 + codelife 回退）、`:115-161`（fetchBingWallpapers / fetchBingToday）、`:176-191`（fetchWallhavenWallpapers）；`src/config/wallpapers.js:7-38`（DYNAMIC_WALLPAPERS 6 款纯 CSS 动画）、`:41-66`（DEEPIN_WALLPAPERS jsDelivr + weserv 缩略图）；`src/components/WallpaperLibrary.jsx:108` 起（弹窗主体，五类来源 + 收藏）
- **复用范围**：WallpaperLibrary 弹窗的必应 / Wallhaven / Deepin / 动态 / 本地上传五类来源；App 的必应每日自动更新（`App.jsx:42-63`）；设置外观页的壁纸选择
- **复用方式**：

  ```js
  const { items, stale, error } = await fetchBingWallpapers({ force })   // 统一返回 { items, stale, error }
  // 动态壁纸无网络：type 'dynamic' + presetKey，Background 的 .bg-layer.is-animated 播 CSS 动画
  patchConfig({ wallpaper: { type: 'image', image: item.full } })
  ```

- **新增功能时的动作**：新图片类远程源照抄「fetchJson 超时 → 缓存命中 → 在线 → stale 缓存 → 空态 error」口径，加在 `services/wallpapers.js`；壁纸清单数据（渐变/动态/远程目录）放 `config/wallpapers.js` 或 `defaults.js`；新壁纸类型必须同步 `WALLPAPER_TYPES` 白名单（`ConfigContext.jsx:146`）与 WallpaperLibrary 分类；缩略图走 `bingThumb` / weserv 裁剪，不要拉原图。
- **破坏风险**：`buildExportPayload` 剥离 `wallpaper.image`（本地上传 dataURL），把远程 URL 当 image 存会导出失效链接；`normalizeWallpaper` 的收藏规整（必须是带 id/type 的对象数组）改动会影响导入兼容；必应回退链（biturl → codelife）任一环失败都回 stale 缓存，不要改成抛错中断。

### 7.22 复用模式：榜单/目录类接口双缓存降级（services/hotList.js）

- **类型**：服务层
- **载体文件**：`src/services/hotList.js:16-22`（LIST_TTL 5 分钟 / CATALOG_TTL 12 小时 / MAX_CACHED_LISTS 30 / FETCH_TIMEOUT 8s / PREFETCH_CONCURRENCY 2 / PREFETCH_LIMIT 8）、`:27-29`（memory 模块级缓存 + catalogPromise + inflight Map）、`:32-62`（localStorage 仓库读写与淘汰）、`:65-86`（requestJson 超时 + code===200 校验）、`:107-137`（loadCatalog 目录）、`:183-226`（loadHotList 榜单 + inflight 去重）、`:229-252`（prefetchHotLists 后台预取）；`src/config/hotCatalog.js:11-53`（HOT_API_BASE / hotIconUrl / HOT_DEFAULT_SUBSCRIPTIONS / HOT_LEGACY_ALIASES / HOT_CATEGORY_ORDER）、`:56-360`（HOT_CATALOG_FALLBACK 81 平台 + HOT_SAMPLE_ITEMS 离线示例）
- **复用范围**：HotListWidget 首屏快照与弹窗加载、HotListModal 目录与订阅；`App` 无关；normalizeSubscriptions 被 ConfigContext 迁移链复用
- **复用方式**：

  ```js
  const snapshot = getHotSnapshot(id)            // 同步：新鲜缓存 > 过期缓存 > 离线示例
  const result = await loadHotList(id, { force }) // { items, at, live, stale, fallback, error }
  prefetchHotLists(ids)                          // 后台并发预取，不阻塞 UI
  ```

- **新增功能时的动作**：接「目录 + 榜单」或「多端点带缓存」的第三方接口时照抄本模式：内存优先 + localStorage 持久化 + inflight Promise 去重 + TTL 判定 + 失败回退 stale/离线快照 + 返回 `{ live, stale, fallback, error }` 标记；目录类缓存 TTL 放宽（12h）、列表类收紧（5min）；离线兜底数据放 `config/` 纯数据。
- **破坏风险**：返回对象的 `live/stale/fallback/error` 字段被 HotListWidget / HotListModal 直接消费（UI 显示「演示数据」提示），改契约需同步两处；`inflight` Map 是模块级状态，组件卸载不清理（靠 Promise 自然结束）；订阅 id 是接口平台 id（`WnBe01o371` 这类），旧内置 key 只能经 `HOT_LEGACY_ALIASES` 迁移，不要在组件里硬编码平台 id。

### 7.23 复用模式：首屏代码分割（React.lazy + useLazyMounted）

- **类型**：工程化 / 组合式
- **载体文件**：`src/utils/lazy.js:4-10`（`useLazyMounted`）、`src/App.jsx:19-20`、`:131-146`（SettingsDrawer / WallpaperLibrary）、`src/components/WidgetBoard.jsx:42-44`（AddIconDialog / FolderPanel / WidgetIconEditor）、`src/components/GroupBar.jsx:17-18`（GroupFormModal / GroupSidebarSettings）、`src/components/widgets/CountdownWidget.jsx`（CountdownSettingsModal）、`vite.config.js:15-23`（manualChunks react-vendor）、`index.html:8-87`（`#app-boot` 占位骨架）
- **复用范围**：首屏 4 个宿主（App / WidgetBoard / GroupBar / CountdownWidget）共 8 个重型 UI 懒加载；另有 6 个小组件级弹窗同样 `lazy`（DateDetailModal / WeatherDetailModal / HotListModal / DockManageModal / BookmarkFormDialog / CryptoToolModal），全仓 14 处 `lazy()`、10 个宿主；首屏主 chunk 597.03kB（gzip 205.83kB，2026-12-26）
- **复用方式**：

  ```jsx
  const HeavyPanel = lazy(() => import('./HeavyPanel'))
  const mounted = useLazyMounted(open)   // 首次激活后保持挂载，关闭不丢状态
  // …
  {mounted && (
    <Suspense fallback={null}>
      <HeavyPanel open={open} onClose={…} />
    </Suspense>
  )}
  ```

- **新增功能时的动作**：**必须**——新增含 antd 表单的重型弹窗/抽屉/面板（预计 >30kB）走此三件套；宿主需保留内部状态（草稿/滚动位置）时用 `useLazyMounted` 而非 `open && <X/>`；`Suspense fallback` 用 `null`（首屏已有 `#app-boot`，弹窗内不用骨架）；不要给已拆分组件加回静态 import
- **破坏风险**：`useLazyMounted` 语义是「首次激活后常驻」，误改为随 open 卸载会丢表单草稿；`manualChunks` 只匹配 `node_modules` 内 react 系，改匹配规则会把业务代码卷进 vendor chunk；`#app-boot` 移除时机在 App 首个 `useEffect`，若首屏白屏先查该 effect 是否被异常中断

### 7.24 复用模式：外观配置 resolveXxx（DEFAULTS + RANGES + 钳制读取）

- **类型**：配置 / 纯函数
- **载体文件**：`src/config/defaults.js:107-158`（ICON_STYLE_DEFAULTS / ICON_STYLE_RANGES / ICON_NAME_COLORS / resolveIconStyle）、`:196-222`（SEARCH_BAR_DEFAULTS / SEARCH_BAR_HEIGHT / SEARCH_BAR_RADIUS / SEARCH_BAR_OPACITY / resolveSearchBar）、`:240-242`（CLOCK_SIZE）、`resolveGroupSidebar`（`:177-194`）、`resolveBookmarkRadius`（`:102-104`）；消费方 `WidgetBoard.jsx:205-218`（iconStyle → CSS 变量）、`SearchBar.jsx:21`（bar）、`Hero.jsx:13-22`（clock）、`SettingsDrawer.jsx:113-114`
- **复用范围**：面板图标外观（11 项）、搜索栏外观（4 项 + 历史开关）、时钟字号、分组侧边栏、收藏图标形状共 6 套外观配置全部走「默认值 + 滑杆范围 + resolve 钳制」口径
- **复用方式**：

  ```js
  // defaults.js：默认值、范围、读取器三件套
  export const XXX_DEFAULTS = { field: 56 }
  export const XXX_RANGES = { field: { min: 40, max: 88, step: 1 } }
  export function resolveXxx(source) { /* 补默认值 + clamp 钳制 + 白名单归一 */ }
  // 组件：const value = resolveXxx(config.xxx)
  ```

- **新增功能时的动作**：新增任何「滑杆/开关可调外观」照抄三件套：DEFAULTS 进 `createDefaultConfig`、`RANGES` 供设置表单 min/max/step、组件一律经 `resolveXxx` 读取（禁止在组件里 `Number(config.xxx?.size) || 56` 散落兜底）；设置表单字段名与配置字段名可不同（如 `showBar` ↔ `show`），映射只写在 resolve 内
- **破坏风险**：resolve 输出字段是 WidgetBoard / SearchBar / Hero 的消费契约，字段改名需三处同步；RANGES 与设置抽屉 Slider 的 min/max 必须一致（两处硬编码）；旧配置非法值由 resolve 钳制，跳过 resolve 直接读原始值会渲染出越界样式

---

## 8. 依赖与工程化约定

**依赖增删原则**

- **允许引入新依赖的情形**：现有 React 18 + antd 5 + dayjs + 标准浏览器 API 无法覆盖，且能显著减少代码/缺陷（如新的外部服务 SDK）；引入前先确认 `utils/`、`services/` 中没有同类实现。Node 脚本（`scripts/`）只用标准库，不引第三方。
- **必须复用现有依赖的情形**：UI 控件用 antd、时间计算用 dayjs（已配 zh-cn）、图标用 lucide-react、样式变量用 `global.css` 的 CSS 变量；不要引入第二个 UI 库、第二个图标库、日期库、状态库或农历库。
- **版本约束策略**：`package.json` 所有依赖为 `^` 范围（`package.json:11-21`），实际安装版本由 `package-lock.json` 锁定（react 18.3.1 / antd 5.29.3 / lucide-react 1.96.0 / dayjs 1.11.23 / vite 5.4.21 / @vitejs/plugin-react 4.7.0）。新增依赖后需提交 lockfile。

**构建配置要点**

| 配置项 | 值 | 位置 |
| --- | --- | --- |
| 插件 | `@vitejs/plugin-react` | `vite.config.js:2-3`、`:8` |
| base | `'./'`（相对路径，保证 `chrome-extension://` 下资源可加载；`pack-extension.mjs` 会校验 dist/index.html 无绝对路径） | `vite.config.js:6-7` |
| 路径别名 | `@` → `./src`（`fileURLToPath(new URL('./src', import.meta.url))`），供 `main.jsx` 与 25 个组件引入 `styles/*.css` | `vite.config.js:1`、`:9-13`；`src/main.jsx:4-5` |
| 开发服务器 | `host: '0.0.0.0'`、`port: 5179`、`strictPort: true`、`open: false`（端口写死在 vite.config.js，2026-12-24 迁移自 npm script） | `vite.config.js:14`；`package.json:7` |
| 端口 | dev 5179 / preview 4173；备用 `npm run dev:5178`（CLI 覆盖 config 端口） | `vite.config.js:14`；`package.json:7-8` |
| 代理 / 环境变量 | 无 | `vite.config.js` |
| 分包 / 优化 | `build.rollupOptions.output.manualChunks` 把 react/react-dom/scheduler 拆为 `react-vendor`（142.43kB / gzip 45.67kB）；重型 UI 走 `React.lazy`（7.23）；2026-12-26 实测主 chunk 597.03kB（gzip 205.83kB），仍有 `chunks are larger than 500 kB` 警告 | `vite.config.js:15-23`；2026-12-26 `npm run build` 输出 |
| 构建产物 | `dist/`（已 gitignore）；`public/` 下 manifest.json / background.js / icons/ 原样拷入 dist | `.gitignore:2`；`public/` |
| 扩展包 | `npm run build:ext` → `release/itab-newtab-chrome-v{version}.zip`（当前 1.0.0；校验 manifest_version=3、version 与 package.json 一致、引用文件存在、PNG 尺寸、无 eval） | `scripts/pack-extension.mjs:20-175`；`package.json:9` |
| 图标生成 | `node scripts/build-icons.mjs` 生成 16/32/48/128 PNG 到 `public/icons/` | `scripts/build-icons.mjs:8-131` |
| 忽略目录 | `node_modules`、`dist`、`.history`、`.screenshots`、`.trae-html-share-packages`、`*.log`、`.DS_Store`、`.workbuddy/`、`.workbuddy-ai/`（注意 `release/` 未忽略） | `.gitignore:1-9` |

**校验流程（改动后必须依次执行）**

```powershell
cd D:\project\person\itab-link
npm run build    # 2026-12-26 实测通过（vite 5.4.21，7.75s；主 chunk 597.03kB / gzip 205.83kB，react-vendor 142.43kB / gzip 45.67kB）；无 lint/test 可跑
npm run dev      # 本地启动后确认 http://127.0.0.1:5179/ 可访问
node scripts/pack-extension.mjs --skip-build   # 扩展校验 + 打包（会改写 release/ 下 zip，必要时还原）
```

- 项目无 ESLint / Prettier / 单元测试 / CI / git hooks；**构建通过 ≠ 无回归**。手动回归至少覆盖：深浅色 / 跟随系统 / 主题色（顶栏、设置外观卡片、弹窗内 ThemeSwitch）、分组栏显隐与增删改 / 滚轮切组、5 种尺寸切换（含布局切换形变动效）与 FLIP 拖拽换位、旧配置尺寸迁移、日历 2x2 方卡 / 4x2 月历与翻月、倒计时收入「每月 / 每天」切换、隐藏组件后经「添加图标 → 小组件」恢复、加密工具 7 种操作与下载 / 复制 / 最大化、收藏/面板图标与「添加图标」三页、备忘录自动保存与窗口编辑、自定义搜索引擎增删改与切换、导入导出/同步码、断网天气降级、日历详情弹窗、设置抽屉 7 个标签页（重点回归「图标」「搜索栏」；确认已无「小组件」页，且不存在 `onOpenSettings('widgets')` 类调用）、组件级 CSS 按需加载（检查打包后样式无缺失）。

**提交与分支约定**：当前分支 `main`；历史提交使用 Conventional Commits 前缀与 scope：`feat(widget-board): …`、`feat(calendar): …`、`feat(crypto): …`、`refactor(settings): …`、`feat(search-bar): …`、`feat(settings): …`、`perf(app): …`、`refactor(styles): …`、`refactor(board): …`、`fix(widgets): …`、`feat(weather) / feat(groups) / feat(memo) / feat(extension) / feat(theme) / feat(hotlist) / feat(wallpaper) / feat(topbar) / chore(config)`、`docs(memory): …`（截至 HEAD `ca17911`）；架构记忆更新以 `docs(memory):` 提交。无 commit hook 强制，属团队约定。

---

## 9. 风险、债务与迭代指引

### 9.1 高风险文件清单

| 文件 | 风险 | 改动注意事项 |
| --- | --- | --- |
| `src/store/ConfigContext.jsx`（249 行，核心链路） | 全部用户状态经它持久化；`prepareConfig`（`:163-179`）9 段迁移改坏会静默丢用户配置或重复换算尺寸；每次 config 变化全量 `JSON.stringify`（`:195`） | 新字段必须从 `createDefaultConfig` 给默认值；新增迁移配 `meta.<flag>` 且放在 `mergeConfig` 之前；`migrateClockSizePx(migrateIconGridUnit(upgradeWeatherDefaultSize(raw)))` 顺序不能调换；不要把 `localStorage` 访问扩散到组件 |
| `src/components/SettingsDrawer.jsx`（1339 行，全仓最大 JSX） | 7 个标签页集中（自定义侧边导航 `.sd-shell`）：外观 / 图标（11 项外观 + 重置布局）/ 时间 / 搜索栏（外观 + 引擎 + 历史）/ 侧边栏 / 同步 / 关于；「小组件」页已移除；已 `React.lazy` 懒加载不进首屏 | 改表单字段先对照 `createDefaultConfig` 字段名；外观配置一律走 `resolveXxx`（7.24）；上传文件回调务必保留 `event.target.value = ''` 复位（`:144`、`:173`）；改 `rootClassName`（`:1287`）会破坏抽屉明暗样式；未知 `tab` 回退第一个标签页（`:1278`），不要再传已删除的 `'widgets'`；新增标签页 = `tabs` 数组追加一项 + 对应 section 常量 |
| `src/components/AddIconDialog.jsx`（796 行） | 「添加图标」三页弹窗 + 自定义图标页（内嵌表单/列表/编辑），直接写目标分组 `boardIcons` 与 `widgets` | 三个标签页共用同一套表单与 `IconColorsRow`；写入必须带 `targetGroupId` 走 `patchGroup`（`:158`、`:167`、`:283`、`:298`）；改动图标数据结构需同步 `BookmarkIcon`、`WidgetBoard` 与编辑回填 |
| `src/components/widgets/CountdownWidget.jsx`（63 行）+ `countdownShared.jsx`（277 行）+ `CountdownSettingsModal.jsx`（478 行）+ `CountdownWidget.css`（1605 行，最大 CSS） | 渲染壳极薄：倒计时计算/常量/预览在 `countdownShared`（`readSettings`/`computeModel`/`buildCardStyle`/`CountdownContent`），配置弹窗独立懒加载；收入方式 `countdown.incomeMode`（`'daily'` / `'monthly'`）在 `readSettings` 读取时推导（链路 14） | 改 `computeModel`/`buildCardStyle` 影响 5 种尺寸展示与配置预览（弹窗内 `PREVIEW_PLAN` 固定大号形态）；`readSettings` 是配置读取契约（旧字段兜底集中在此，`countdownShared.jsx:106-128`）；弹窗每秒重渲染，传给 antd 受控组件的引用必须 `useMemo` 稳定（`timeRange`）；改主题样式需同时检查 `CountdownWidget.css` 的 `body[data-theme='dark'] .cd-config ...` 段与断点 |
| `src/components/widgets/CalendarWidget.jsx`（215 行）+ `CalendarWidget.css`（690 行） | 日历 5 种视图全靠 `plan.view` 分支 + 组件根节点 `is-{view}` 类驱动样式；月历视图含本地 `viewMonth` 翻月状态与 42 格日期按钮；`today` / `value` 在挂载时取值且无定时器 | 新增视图必须同时补 `calendarPlan` 分支、JSX 块、`CalendarWidget.css` 对应段，并覆盖 5 种 `visual` 档位（否则落到不可达的 `week` 兜底）；`todayInfo` 只依赖 `today`（`useMemo` 依赖 `[]`），跨午夜不刷新，需要刷新就按 7.13 加定时器或随分组切换重挂载；日历红是固定色（`--cal-red` / `.cal-square-band` 渐变），不要改成 `--accent*` |
| `src/services/crypto.js`（282 行）+ `src/components/CryptoToolModal.jsx`（196 行）+ `CryptoToolModal.css`（295 行） | 自实现 MD2 / MD4 / MD5（Web Crypto 不支持）与 Base64 / URL 编解码；弹窗用 `ACTIONS` 表驱动 7 个操作，原生 `<textarea>` + 原生按钮，antd 只提供 `Modal` 外壳与 `App.useApp()` | 改算法建议用 RFC 向量回归（空串、`a`、`abc`、`message digest` 与超过 64 字节的长文本），输出统一为 32 位小写十六进制；MD2 / MD4 / MD5 只作工具展示，不得用于鉴权 / 签名 / 加密存储；弹窗内 drag 事件必须保持 `stopPropagation`（`CryptoToolModal.jsx:109-118`），否则会冒泡到看板触发卡片拖拽；Portal 节点读 `body[data-theme]` 变量，深色样式按 `body[data-theme='dark'] .ct-…` 书写（`CryptoToolModal.css:19`、`:51`） |
| `src/components/WidgetBoard.jsx`（1286 行，全仓最大 JSX 之一） | 56px 网格瀑布流、FLIP 拖拽换位、右键 5 尺寸菜单 + 布局切换形变动效、滚轮切组、滑动动画、`iconStyle` 外观变量注入、boardIcons（含文件夹）与弹窗（3 个懒加载）全部集中 | 改 `cells` 要兼容 `kind: 'icon'` 分支；`previewOrder` 只改 `order` 不改 DOM 顺序；`findInsertBeforeKey` 必须用 `offsetLeft/offsetTop`；保留 `is-entered` / `ResizeObserver` / `prefers-reduced-motion` / `board.contains(event.target)`（`:511`）/ `SWAP_MIN_*` 防抖；布局切换动效依赖「`applySize` 先 `prepareSlotFlip()` 再 `update`、`layoutSwitchRef` 只在 `useLayoutEffect`（`:418-419`）消费一次、`syncSpan` 跳过动画中槽位（`:353`）」三处配合，缺一处即硬切或行跨度抖动；行跨度单位 `rowUnit = (iconSize + rowGap) / 2` 与 `iconStyle` 强耦合（`gapSync` 关闭时纵向沿用 `ROW_GAP=30`），`BOOKMARK_ICON_SIZE=56` 为默认；空面板分支同样要挂 `modals`（`:1283`） |
| `src/components/WeatherDetailModal.jsx`（660 行）+ `src/styles/WeatherDetailModal.css`（971 行） | 天气详情弹窗：城市列表增删切换、逐小时与七日详情、摘要卡片、定位/刷新/搜索 | 城市列表写回统一走 `persistCities` 回调（`WeatherWidget.jsx:260`）；摘要缺失自动补拉（`WeatherWidget.jsx:232-245`）；弹窗内滚动不得冒泡到看板（`WidgetBoard.jsx:511`）；触屏端有 `@media (hover: none)`（CSS `:510`） |
| `src/components/widgets/WeatherWidget.jsx`（511 行） | 多城市列表规整/去重、当前城市卡片、详情弹窗宿主、自动定位、按 `visual` 档位裁剪；refs 镜像 state 供异步回调读取 | normalizeCities / persistCities / addCity 三处是城市数据契约（`{ id, city, region, latitude, longitude, located }`）；切换城市先清旧数据防串显；不要在 effect 外直接读 `cities` state（用 `citiesRef`） |
| `src/components/widgets/MemoWidget.jsx`（499 行）+ `MemoWidget.css`（956 行） | tile/bar/list/split 四种视图 + 窗口 Modal + 编辑/预览双窗格 + 600ms 防抖自动保存 | memoPlan（`:22`）视图分支与编辑草稿/防抖保存（`:140-146`）是最易回归点；窗口 Modal 复用同一 `MemoEditor`；写入是顶层 `config.memos`（非分组数据） |
| `src/components/GroupBar.jsx`（298 行） | 右侧悬浮分组栏：右边缘 24px 显隐 + 标签页 + 分组右键菜单 + 新增/编辑/删除确认（表单 UI 已拆至懒加载 `GroupFormModal`）+ 底部齿轮打开分组侧边栏配置弹框（懒加载） | 显隐由右边缘 `pointermove` 驱动（`:92-95`），不要改成常驻；新增/编辑走 `GroupFormModal`（`editing` 区分），新增默认复制当前分组（`clonePlain`）；删除需 `modal.confirm` 并至少保留 1 个分组（`:149-174`）；切换只写 `activeGroupId`（`:176-178`） |
| `src/config/widgets.js`（99 行）+ `src/utils/widgetSize.js`（50 行）+ `src/utils/groups.js`（137 行） | 56px 网格几何、5 种尺寸与 `visual` 映射、旧尺寸别名/换算、分组规整的唯一来源；被 store、WidgetBoard 与全部 12 个组件消费 | 配置字段只增不删；重命名 WIDGETS key 会使各分组 `layout.order/sizes/widgets` 失效；改 `WIDGET_SIZES` key 同步 `SIZE_TIERS`、`LEGACY_SIZE_ALIASES`、`LEGACY_TO_ICON_SIZE`、`normalizeLayoutSizes` 与 `WidgetBoard.css` 5 格菜单；**禁止**让 `groups.js` import `defaults.js`（会成环） |
| `src/styles/widgets.css`（533 行）+ `src/styles/global.css`（2479 行）+ 27 个组件级 CSS | 公共卡片/网格/动画与设计变量在全局，组件私有样式按需注入 | 公共规则与组件私有规则边界见 7.18；改 `widgets.css` 的 `.widget-slot` / `.widget-caption` / `.is-layout-switching` / `.is-mini` / `.is-bar` / `.is-column` 会影响全部 12 个组件；`--accent*` 只读不重定义；响应式断点 560/760/860/900/1080/1180 分散在多份 CSS |
| `src/utils/sync.js`（214 行） | 导入导出/同步码/WebDAV 共用一个校验与导出载荷；含硬编码存储键（`:207`）与 CORS 提示文案 | 改导出剥离字段会同时影响 JSON 导出、同步码、WebDAV 三种通道；WebDAV 端点/目录名 `itab/itab-config.json` 是外部契约；旧格式导入自动迁移靠 `ConfigContext.replaceConfig` |
| `scripts/pack-extension.mjs`（175 行）+ `public/manifest.json`（30 行）+ `vite.config.js`（15 行） | 扩展打包与发布校验（manifest 版本、引用文件、PNG 尺寸、无 eval、相对路径）与 `@` 别名解析 | 新增校验失败即中断打包；改 zip 结构需同步 `manifest.json` 路径；`base: './'` 与 `resolve.alias['@']` 必须保持；`package.json.version` 与 `manifest.json.version` 必须一致 |

### 9.2 已知债务与不一致项

| 类型 | 位置 | 说明 | 建议 |
| --- | --- | --- | --- |
| 硬编码 | `src/utils/sync.js:207` | `storageUsage` 硬编码 `'itab.newtab.config.v1'` 未 import `STORAGE_KEY` | 改成 import `STORAGE_KEY`（`config/defaults.js:3`）；改存储键时两处必须同步 |
| 层级倒置 | `src/config/defaults.js:1` → `src/utils/groups.js` | config 层反向 import utils（`createGroup`），而 `utils/groups.js` 又 import `config/widgets.js` | 目前无环（defaults → groups → widgets）；不得让 `groups.js` / `widgets.js` 再 import `defaults.js` |
| 遗漏剥离 | `src/utils/sync.js:4-18` | `buildExportPayload` 只剥离 `wallpaper.image` 与 `webdav.password`；`bookmarks[].icon.value`（自定义图片 dataURL）与 `countdown.background.image`（可能 dataURL）未剥离，导出文件/同步码可能很大 | 改导出格式时评估是否剥离/压缩；同步码 base64 后体积约 ×4/3 |
| 存储容量 | `src/store/ConfigContext.jsx:195`、`src/utils/image.js:39-62` | 壁纸（maxWidth 1920）、收藏图标（128）、倒计时背景、壁纸 Bing 高清 URL 均占存储；`memos` 与多分组 `boardIcons` 持续增长；每次配置变化全量序列化写入；超额只 `storageError` 提示不自动清理 | 新增大图上传前评估体积；可考虑 IndexedDB（未做）；提示文案已引导导出备份 |
| 安全/明文 | `src/config/defaults.js:305`、`src/components/SettingsDrawer.jsx:1017` 附近 | `config.webdav.password` 明文存 localStorage（UI 有提示）；导出/同步码已剥离，云端备份载荷保留授权码（备份文件受网盘账号保护） | 保持现状；不要新增会泄露到导出物的敏感字段 |
| 浏览器限制 | `src/utils/sync.js:124-131` | 坚果云等 WebDAV 不返回 CORS 头，纯浏览器无法直连；错误文案已引导用 Alist 等支持 CORS 的 WebDAV 或扩展部署 | 接新网盘前先用 `probeWebdav`/curl 验证 CORS 预检 |
| 死常量 / 死分支 | `src/config/widgets.js:10`、`src/utils/widgetSize.js:46` | `CELL_SIZE`/`ROW_HEIGHT`/`ROW_GAP` 仅部分用于 `WidgetBoard` 与 spanSize；`SIZE_TIERS[preset.key] \|\| 'lg'` 的 `'lg'` 档位已不在 xs/sm/md 三档内（合法 key 恒命中，实际不触发） | 清理或统一常量来源；若将来扩展档位需同步 `SIZE_TIERS` 与 `widgets.css` |
| 重复分支 | 12 个组件的 `xxxPlan` | 每个 plan 都手写 `mini / bar / column / 1x1 / 2x1` 分支，靠注释与约定保持语义一致而非共享函数 | 属可接受复用；调整 `visual` 语义需同步 11 处 plan，改动前先 grep `size?.visual` |
| 历史迁移代码 | `src/store/ConfigContext.jsx:31-60`、`:62-126` | `dropLegacyMemoSample` 硬编码旧示例备忘录正文；`upgradeWeatherDefaultSize` / `migrateIconGridUnit` / `dropLegacyBookmarkIconSize` 为 v2/v3 一次性迁移 | 保留至确认无旧缓存用户后再删；新增迁移须沿用 `meta.*` 标记模式 |
| 二进制产物入库 | `release/itab-newtab-chrome-v1.0.0.zip`（约 391.6KB，已 git 跟踪） | 每次 `npm run build:ext` 都会产生二进制 diff；`.gitignore` 未忽略 `release/` | 如不希望 diff 噪声，可改为发布页产物或加入 `.gitignore`（属团队决策，未改动） |
| 文档漂移 | `README.md:124`、`memory/PROJECT_ARCHITECTURE_2026-12-22.md` | README 项目结构段仍写 `styles/ # global.css、widgets.css`（未反映 25 个组件级 CSS）；README:97 端口说明仍写 5178（实际 5179）；README 功能介绍未提及日历 2x2 方卡 / 4x2 月历与倒计时收入模式；归档的 2026-12-22 版架构记忆部分行号/行数已过期 | 以本文件为准；旧文件仅作历史记录；README 待补更新 |
| 重复实现 | `src/utils/sync.js:20-32`（`downloadConfig`）/ `src/components/CryptoToolModal.jsx:60-75`（`handleDownload`） | 两处各自实现「Blob + `URL.createObjectURL` + `a[download]`」文本下载 | 可抽 `downloadTextFile(name, content, mime)` 到 `utils/`；现状无害，改下载行为时两处同步 |
| 未声明标识符（死分支） | `src/components/widgets/DockWidget.jsx:122` | 「云端」按钮调用未声明的 `onOpenSettings`（`845b535` 移除该 prop 后遗留）；仅 `dockPlan` 的 `base` 兜底分支渲染，5 种合法尺寸均不触发 | 删除该按钮或改为 `emit('open-settings')` 类事件；无 ESLint，此类 `no-undef` 只能靠人工发现 |
| 疑似回归（静态阅读，未运行验证） | `src/components/widgets/countdownShared.jsx:111-113`、`src/store/ConfigContext.jsx:11-31` | `countdown.incomeMode` 的旧配置推导只在值缺失/非法时生效，但 `mergeConfig` 会先把缺失字段补成默认 `'daily'`（`defaults.js:303`）。旧用户若只填过「月薪」（`work.monthlySalary > 0`、`dailyIncome = 0`），升级后收入格会消失，需手动在倒计时设置里选「每月的收入」 | 若需保留旧行为：在 `prepareConfig` 增加一次性迁移（`meta.*` 标记：无标记且 `monthlySalary > 0`、`dailyIncome === 0` → `incomeMode: 'monthly'`），或让 `incomeMode` 不进 `createDefaultConfig` 默认值；验证方法：构造仅含月薪的旧配置加载后观察收入格 |
| 不跨午夜刷新 | `src/components/widgets/CalendarWidget.jsx:31`、`:36` | `value` / `today` 在挂载时取值，组件无定时器；新标签页常驻过午夜时「今日」高亮、第 N 天与农历不更新 | 需要实时性时按 7.13 加低频定时器（如 60s）驱动；当前靠刷新页面 / 切组重挂载 |
| ⚠️ 推断 | 23 个组件级 CSS 文件中的细节样式/断点与拆分前等价性 | 本轮按提交 `91e9bad`（9005 行新增 / 8876 行删除）与抽样文件确认拆分映射，未逐行比对全部 23 份 CSS | 验证方法：对任一组件 CSS 与 `git show 91e9bad^:src/styles/widgets.css` 的分节做 diff 抽查 |

### 9.3 待补齐项

| 缺失项 | 现状 | 建议补齐路径 |
| --- | --- | --- |
| 单元测试 | 无测试文件、无测试框架（`package.json` 无 test 脚本） | 先对纯函数下手（`services/almanac.js`、`config/widgets.js` 的 `normalizeWidgetSizeKey`、`utils/widgetSize.js`、`utils/groups.js`、`utils/theme.js`、`utils/searchEngines.js`、`utils/format.js`、`ConfigContext.jsx` 迁移链）引入 vitest；再补组件关键路径（plan 分支、sync 校验、分组迁移、FLIP 插入锚点） |
| Lint / 格式化 | 无 ESLint / Prettier / EditorConfig | 可加 ESLint flat config + Prettier 固化第 6 章约定（2 空格、单引号、无分号、LF）；先只检查新改文件避免全仓格式化噪音 |
| CI | 无 CI/CD 配置 | 平台无关的最小流水线：`npm ci && npm run build && node scripts/pack-extension.mjs --skip-build`；有测试后加 `npm test` |
| 构建分包 | react-vendor 已拆出（142.43kB / gzip 45.67kB），主 chunk 597.03kB（gzip 205.83kB，2026-12-26）仍 >500kB（antd 全量进主包） | 剩余主包以 antd 为主：评估 `manualChunks` 继续拆 antd/icons，或评估 `vite-plugin-style-import` 等按需引入；不要破坏现有单入口与扩展相对路径 |
| 类型系统 | 无 TypeScript / JSDoc 类型检查 | 可先给 `config/defaults.js` 的 `createDefaultConfig` 与 `utils/sync.js`、`utils/groups.js`、`ConfigContext.jsx` 公共函数补 JSDoc `@param/@returns` |
| 扩展形态 | 已实现 Chrome MV3 扩展打包（`npm run build:ext` → `release/`）；未做 Firefox / Edge 商店发布与上架文案 | 继续沿用 `STORAGE_KEY` 不改存储键；新增 `manifest` 权限需评估商店审核 |
| 文档同步 | `README.md` 项目结构段未同步组件级 CSS 拆分 | 将 `styles/` 说明更新为「global.css、widgets.css + 25 个组件级 CSS」 |
| 性能 | 主 chunk 597.03kB（gzip 205.83kB）+ 全量序列化持久化 | 评估 `manualChunks` 与持久化分层（见 9.5） |

### 9.4 平台 / 版本特异性代码

| 位置 | 特异性 | 说明 |
| --- | --- | --- |
| `src/utils/format.js:8-15` | `Intl.DateTimeFormat('zh-CN-u-ca-chinese')` | 浏览器不支持农历日历时 catch 返回空串，UI 以 `lunar` 为空则隐藏（`Hero.jsx:34-35`） |
| `src/utils/format.js:18-25` | Google s2 favicon 外链 | 部分网络不可达；`BookmarkIcon.jsx:35-53` 在 `onError` 后回退首字母渐变 |
| `src/utils/theme.js:13-23` | `matchMedia('(prefers-color-scheme: dark)')` + `addEventListener('change')` | 跟随系统深浅色；`resolveIsDark` 统一判定，不要在各组件重复写匹配逻辑 |
| `src/services/weather.js:66-94` | Open-Meteo 双请求 + 6s 超时 | 任一失败/超时由 `loadWeather` 降级 `mockWeather` |
| `src/utils/sync.js:124-131` | 浏览器 CORS 限制 | WebDAV 跨域失败时抛带中文提示的错误；坚果云无 CORS 头不可直连（`:129` 文案） |
| `src/components/WidgetBoard.jsx:348-367` | `ResizeObserver`（无则跳过；动画中的槽位跳过同步，`:353`） | 同步 `[data-auto-span="true"]` 槽位的 `grid-row` 跨度，防止卡片内容撑高压住下方元素；不支持的浏览器退化为固定行跨度 |
| `src/components/WidgetBoard.jsx:400-480` | Web Animations API `node.animate` + `prefers-reduced-motion` + CSS `widgetLayoutContentIn` | 拖拽换位 FLIP 滑动 280ms；右键改尺寸时目标槽位宽高 + 位移形变 360ms（`:436-463`，`widgets.css:94-121`）；无 `animate` 或开启减少动画时直接跳到目标位置，CSS 淡入同样被 `prefers-reduced-motion` 关闭（`widgets.css:116-121`） |
| `src/components/WidgetBoard.jsx:368-382` | `matchMedia('(max-width: 760px)')` | 窄屏下 `cols >= 4` 的宽卡用 `gridColumn: '1 / -1'` 避免撑出隐式列 |
| `src/components/WidgetBoard.jsx:642-784` | HTML5 Drag & Drop + `requestAnimationFrame` 延后一帧设置拖拽态 | 避免部分浏览器 dragstart 期间重绘导致拖拽中断；输入控件内不启动拖拽（`handleDragStart` `:642-664`）；不要改成同步 setState |
| `src/components/WidgetBoard.jsx:503-548` | `onWheel` 非 passive（React 合成事件）+ `board.contains(event.target)` + 子容器滚动优先 + 首尾循环 | 拦截 Portal 弹窗冒泡（`:511`）；触控板/Mac 惯性滚动依赖 `WHEEL_SWITCH_COOLDOWN=600` 与 `WHEEL_GESTURE_IDLE=180`；动画只认 `.is-switch-up` / `.is-switch-down` |
| `src/components/GroupBar.jsx:92-95` | `window` 级 `pointermove` + 右边缘 24px 触发 + `HIDE_DELAY=260ms` | 触屏/指针事件缺失环境不显示分组栏；不要把显隐改成 hover CSS |
| `src/components/widgets/BookmarksWidget.jsx:96-110` | 右键菜单外部点击判定 `.closest('.ant-popover')` + 捕获阶段 scroll 监听 | 防止点击 Popconfirm 气泡被误判为外部点击 |
| `src/components/CryptoToolModal.jsx:109-118`、`HotListModal.jsx:373-378`、`WallpaperLibrary.jsx:629-630` | Portal 弹窗内的 drag 事件会沿 React 树冒泡到看板的 HTML5 DnD 监听 | 新增含可拖拽内容的 Portal 弹窗必须照抄 `onDrag*={(event) => event.stopPropagation()}`，否则弹窗内拖动会触发看板卡片误拖 |
| `src/styles/global.css:1358`、`:1364`、`:1421`；各组件级 CSS 的 `@media` | 响应式断点 1180 / 760 / 900 / 560 / 860 / 1080 等；`prefers-reduced-motion`（`global.css:1421`）关闭动画；`WeatherDetailModal.css:510` 的 `@media (hover: none)` | 面板最大宽 1350px（`widgets.css:29`）；移动端列距收窄为 16px（`widgets.css:352-361`）；新增组件样式沿用所在 CSS 的断点约定 |
| `src/App.jsx:80`、`:85` | `document.body.dataset.theme` + `documentElement.style` 内联 `--accent*` | antd Portal（Modal/Drawer）在 body 下，需 body 上同步主题属性才能读 CSS 变量；Drawer 另用 `rootClassName` `sd-dark/sd-light`（`SettingsDrawer.jsx:1287`） |
| `src/App.jsx:14-15` | antd `zh_CN` locale + dayjs `zh-cn` | 新时间格式必须与中文 locale 一致 |
| `public/manifest.json`、`public/background.js`、`vite.config.js:6-13` | Chrome MV3：`chrome_url_overrides.newtab`、`action.onClicked` 打开新标签页、`host_permissions` http/https、单扩展 CSP 禁 eval/inline script、`@` 别名 | 扩展环境无 `window.open` 限制时直接 `chrome.tabs.create`；`base: './'` 与 `@` 别名必须保持 |

### 9.5 性能敏感路径

| 位置 | 敏感原因 | 优化约束 |
| --- | --- | --- |
| `src/store/ConfigContext.jsx:157-165` | 每次 config 变化都 `JSON.stringify(config)` 写 localStorage；config 含壁纸/收藏图标/倒计时背景的 dataURL（最大 1920px 宽图片）与 12 个小组件/多分组/备忘录数据 | 高频率操作（滑杆 drag 等）注意 antd onChange 频次；大图上传先压缩（`utils/image.js`）；不要在高频回调里直接 `patchConfig` 未节流的图片数据；备忘录已用 600ms 防抖（`MemoWidget.jsx:123`） |
| `src/components/WidgetBoard.jsx:348-367`、`:400-480`、`:601-784` | `ResizeObserver` 监听全部 `[data-auto-span]` 槽位；每次换位 / 布局切换触发 `prepareSlotFlip` 全量 `getBoundingClientRect` + `useLayoutEffect` 全量 rect 计算与 `node.animate`；高频 `dragover` 事件 | 保持 `SWAP_MIN_INTERVAL=80` / `SWAP_MIN_MOVE=8` 防抖与 `arraysEqual` 早退；新增卡片不要引入大 DOM 子树；不要改成同步修改 DOM 顺序 |
| `src/components/Hero.jsx:7-14`、`src/components/widgets/WorldClockWidget.jsx:43-46`、`CountdownWidget.jsx:34-37`（1s）；`AlmanacWidget.jsx:21-24`（30s） | 1s 定时器每秒触发对应组件重渲染；Countdown 每秒重算 `computeModel` + 工作日缓存 | 保持 `useMemo` 依赖最小化；不要把全局面板 state 提到这些组件；重计算放 `useMemo`/services 缓存 |
| `src/components/WidgetBoard.jsx:226-301`、`:482-548`、`:1002-1073` | 拖拽/切组/布局切换过程中 `dragKey`/`overKey`/`previewOrder`/`slideDir`/`layoutSwitchKey` state 变化重渲染整个面板；滚轮事件高频触发 | 不要在 `cells` 里做重计算；滚轮 handler 已有 600ms 冷却与可滚子容器判断，不要移除防抖逻辑；拖拽 handler 不要加多余 setState |
| `src/services/weather.js:91-101` + `:302-359` | 每次切换城市/刷新发起 2 个请求（forecast + air 并行），各 6s 超时；详情弹窗打开时对每个非当前城市补拉摘要（单请求） | 不要在 render 里调 `loadWeather`；摘要补拉已有「缺失才拉」判断（`WeatherWidget.jsx:232-245`），避免无谓刷新；切换城市 effect 先清旧数据防串显 |
| `npm run build` 产物（2026-12-26） | 主 chunk 597.03kB（gzip 205.83kB）+ react-vendor 142.43kB（gzip 45.67kB）；SettingsDrawer 61.56kB、CountdownSettingsModal 82.02kB、CryptoToolModal 8.38kB、WallpaperLibrary 17.19kB、AddIconDialog 25.99kB 等懒加载块；Vite 仍警告主 chunk >500kB | 新增重依赖先评估；antd 若继续膨胀可再拆 vendor chunk，但注意懒加载弹窗首次打开的下载延迟 |
| `src/components/widgets/BookmarksWidget.jsx:45-50`、`DockWidget.jsx:43-51` | 书签数量增长时分类/分组 `useMemo` 全量遍历；Dock 文件夹取前 4 个**缩略图** | 控制书签数量上限或分页（未做）；新增的书签视图避免 O(n²) 过滤 |
| `src/components/WidgetBoard.jsx:578-598`、`BookmarksWidget.jsx:96-110` | 右键菜单打开时在 `window` 挂 4 个监听（pointerdown/keydown/resize/scroll capture）并带 cleanup | 复用时务必保持 effect 依赖 `[menu]` 与全部 removeEventListener 成对 |
| `src/App.jsx:84-86`、`src/utils/theme.js:89-96` | 主题色/深浅色变化时重算 4 个 CSS 变量并写内联样式 | 只在 `themeColor`/`isDark` 变化时执行（依赖数组已限定）；不要把颜色计算放进 render 或每秒定时器路径 |

### 9.6 校验与增量更新记录

| 日期 | 变更 | 覆盖范围 |
| --- | --- | --- |
| 2026-12-22（`memory/` 历史版） | 首次生成：React18+Vite5+antd5 纯前端新标签页，30 文件 / 7 小组件，8 条复用模式（新增小组件四触点注册制） | 全量 |
| 2026-12-22（历史版） | 第二次校验：覆盖 6 个功能提交（963d57c→6bfc742），30→40 文件，7→9 小组件（+Dock/旧历）、`config.widgets` 三触点、`layout` 段/事件总线/节气服务/BookmarkIcon、antd 化 + LIGHT_MODAL_THEME、复用模式 8→10 条 | 增量 |
| 2026-12-22（历史版） | 第三次校验：覆盖 6bfc742 后 10 个功能提交（f06a469..ecfdfb5），40→46 文件；面板图标卡片 `boardIcons`、`IconFormDialog` 共享、`widgetSize` 尺寸档位、书签右键菜单、设置抽屉竖排标签；复用模式 11→12 条 | 增量 |
| 2026-12-23 11:07 | 迁移并重建固定入口：写至 `.workbuddy/memory/PROJECT_ARCHITECTURE.md` 与 `.workbuddy/memory/MEMORY.md`；基线 HEAD `720b88a`；源码 37 文件（25 `.jsx` + 10 `.js` + 2 `.css`），JS 5414 行 / CSS 4967 行；全量复核 9 个小组件 plan、13 个 useConfig 消费方、WebDAV/boardIcons 链路、行号锚点 | 全量 |
| 2026-12-23 14:05（增量校验） | 基线刷新 `720b88a` → `13dabb9`（16 个提交）：① 深浅色「跟随系统」+ 主题色；② 看板多分组；③ 备忘录小组件（10 个小组件）；④ 自定义搜索引擎；⑤ Chrome MV3 扩展；⑥ 各小组件 plan 增加「通栏一行」分支与分组内读写；44 个 `src/` 文件，JS 8039 行 / CSS 7696 行；复用模式 12→16 条；已复核 `npm run build`、`npm run dev`、`--skip-build` | 增量 |
| 2026-12-24（增量校验） | 基线刷新 `13dabb9` → `c2f6dfa`（6 个提交）：① 天气详情弹窗；② 多城市天气列表管理；③ 天气自动定位；④ 分组侧边栏配置；⑤ 修复弹窗内滚动冒泡；⑥ README。复用模式 7.9 重写；第 4 章链路 6 重写 | 增量 |
| 2026-12-24 16:20（本次全量复核重建） | 基线刷新 `c2f6dfa` → `91e9bad`（9 个提交）+ 已暂存 `vite.config.js`/`README.md`：① 拖拽换位 FLIP 动效 + 图标固定 56px + 移除图标大小滑杆 + 卡片下方标题；② 看板重构为 56px 图标单元网格瀑布流（`grid-auto-flow: row dense`）；③ 精简为 5 种尺寸（1x1/2x1/1x2/2x2/4x2）+ `visual` 视觉档位；④ 2x1 横条卡 / 1x2 竖条卡支持与溢出裁剪修复；⑤ **全局 CSS 拆分为 19 个组件级 CSS + `@` 别名按需导入**（2→21 个 CSS，`widgets.css` 7490→465 行）。行数变化：`WidgetBoard` 590→912、`ConfigContext` 107→196、`groups.js` 129→137、`widgets.js` 59→97、`widgetSize.js` 62→50、`defaults.js` 308、`SettingsDrawer` 1068→1069、`WeatherWidget` 538→463、`MemoWidget` 506→490、`CountdownWidget.css` 1580、`global.css` 1428；`CONFIG_VERSION` 1→3 并新增 `meta.weather2x2` / `meta.iconGridUnit` 一次性迁移；复用模式 16→19 条（新增 7.18 / 7.19，重写 7.3 / 7.4）；第 4 章链路 1 / 3 / 4 / 9 / 10 重写；`npm run build` 2026-12-24 实测通过（3096 modules，10.37s，CSS 153.69kB / gzip 25.69kB，JS 1,207.70kB / gzip 389.76kB） | 全量 |
| 2026-12-24（同上轮） | 口径修正：useConfig 消费方 16→17 个文件（+GroupSidebarSettings）；`App.useApp()` 11 个文件 | 增量 |
| 2026-12-24 18:10（增量校验） | 基线刷新 `91e9bad` → `50d3c55`（10 个提交）：① 热搜数据源硬编码升级为实时接口（`services/hotList.js` + `config/hotCatalog.js` + `HotListModal.jsx` + `HotPlatformIcon.jsx`，双缓存降级与后台预取）；② 面板图标文件夹（`utils/folders.js` + `FolderPanel.jsx`，拖拽合并/重命名/解散）；③ 壁纸库与动态壁纸（`services/wallpapers.js` + `config/wallpapers.js` + `WallpaperLibrary.jsx`，必应/Wallhaven/Deepin/纯 CSS 动画）；④ 顶栏重构为右上角悬浮操作栏 + 自动隐藏（TopBar 61→72 行，emit open-wallpaper-library）；⑤ 开发端口迁移至 `vite.config.js`（5179 + strictPort）；⑥ 修复弹窗拖拽事件冒泡导致看板卡片误拖；⑦ 修复 StrictMode 下必应壁纸请求被取消（App `bingAttemptRef`）。行数变化：`WidgetBoard` 912→1245、`ConfigContext` 196→232（8 段迁移）、`defaults.js` 308→224、`App.jsx` 94→134、`SettingsDrawer` 1069→1097、`WeatherWidget` 463→504；CSS 19→22 个组件级文件（+WallpaperLibrary/HotListModal/FolderPanel.css）；复用模式 18→21 条（新增 7.20/7.21/7.22，重写 7.8）；第 4 章链路 5 重写 + 新增链路 11/12；`npm run build` 2026-12-24 实测通过（3108 modules，CSS 194.83kB / gzip 33.59kB，JS 1,280.59kB / gzip 415.59kB） | 增量 |
| 2026-12-24 16:20（长期记忆位置迁移） | 按用户要求把权威长期记忆由 `.workbuddy/memory/` 迁至 `memory/`：主文档与索引落地 `memory/PROJECT_ARCHITECTURE.md`、`memory/MEMORY.md`；2026-12-22 历史版归档为 `memory/PROJECT_ARCHITECTURE_2026-12-22.md`；`.workbuddy/memory/` 仅保留指针文件与工作日志以保证自动加载链路；扫描快照同步至 `memory/scan/` | 增量 |
| 2026-12-25 18:05（增量校验） | 基线刷新 `50d3c55` → `6190cd1`（5 个提交）：① 设置抽屉重构为自定义侧边导航（`.sd-shell`/`.sd-nav`，antd `Tabs` 移除，8 标签页 + 关于页）；② 新增面板图标外观配置（`iconStyle` 11 项 + `resolveIconStyle`，WidgetBoard CSS 变量注入）与「重置图标布局」；③ 搜索栏外观自定义（`showBar/barHeight/barRadius/barOpacity` + `resolveSearchBar`）与搜索历史开关（`showHistory`）；④ 时钟设置重构（`clock.show` 总开关、`CLOCK_SIZE` 60–160px、`CLOCK_COLORS` 换色、`migrateClockSizePx` 一次性迁移）；⑤ CountdownWidget 694→63 行拆分（`countdownShared.jsx` 纯函数 + `CountdownSettingsModal.jsx` 懒加载）；⑥ GroupBar 表单拆出 `GroupFormModal`（懒加载）；⑦ 首屏代码分割（`React.lazy` + `useLazyMounted` + `manualChunks` react-vendor + `#app-boot` 占位），首屏主 chunk 1,280.59kB → 592.07kB（gzip 415.59kB → 204.44kB）。行数变化：`App.jsx` 134→151、`SettingsDrawer` 1097→1427、`WidgetBoard` 1245→1228、`defaults.js` 224→339、`ConfigContext` 232→249、`GroupBar` 336→298、`Hero` 59→64、`SearchBar` 174→184、`global.css` 1428→1917；CSS 22→23 个组件级文件（+AboutSection.css）；复用模式 21→24 条（新增 7.23 首屏代码分割 / 7.24 外观配置 resolveXxx）；第 4 章新增链路 13；`npm run build` 2026-12-25 实测通过 | 增量 |
| 2026-12-26 12:10（增量校验） | 基线刷新 `6190cd1` → `ca17911`（4 个提交）：① 日历新增 2x2 红幅方卡（`view: 'square'`）与 4x2 月历（`view: 'month'`，6×7 网格 + 翻月），`calendarPlan` 的 `'1x1'` / `'2x1'` 分支由 `today` 改为 `square` / `month`；② 倒计时收入模式 `countdown.incomeMode`（`'daily'` / `'monthly'`，`readSettings` 读取时推导，`computeModel` 按模式计算）+ 配置弹窗两行 Radio 选择；③ 设置抽屉移除「小组件」页（8 → 7 标签页，`SettingsDrawer` 1427→1339 行），组件显隐唯一入口改为「添加图标 → 小组件」，Dock 隐藏收藏时改为 `emit('open-add-icon')`（事件总线 2 → 3 个事件名）；④ 看板右键改尺寸新增布局切换形变动效（`LAYOUT_SWITCH_DURATION=360`、`layoutSwitchRef` / `layoutSwitchKey` / `is-layout-switching`、`prepareSlotFlip` 记录宽高）；⑤ 第 11 个小组件「加密工具」（`services/crypto.js` 自实现 Base64 / URL 编解码与 MD2 / MD4 / MD5 + `CryptoToolWidget.jsx` + 懒加载 `CryptoToolModal.jsx` + 2 份 CSS，`WIDGETS` / `NODES` 各加一行）。行数变化：`WidgetBoard` 1228→1286、`widgets.js` 97→98、`widgets.css` 465→494、`CalendarWidget` 119→215、`CalendarWidget.css` 435→690、`countdownShared.jsx` 268→277、`CountdownSettingsModal.jsx` 415→478、`CountdownWidget.css` 1580→1605、`DockWidget` 156→155、`defaults.js` 339→340；新增 `crypto.js` 282、`CryptoToolModal.jsx` 196、`CryptoToolWidget.jsx` 67、`CryptoToolModal.css` 295、`CryptoToolWidget.css` 72。规模：106 个文件、`.jsx` 41→43、CSS 25→27（组件级 23→25）、小组件 10→11、`lazy()` 13→14。复用模式仍 23 条（7.2–7.24；旧索引所记 24 条为计数误差，本轮更新 7.1 / 7.2 / 7.4 / 7.8 / 7.10 / 7.11 / 7.12 / 7.13 / 7.14 / 7.15 / 7.16 / 7.18 / 7.19 / 7.23 / 7.24 的锚点与范围）；第 4 章重写链路 3 / 5 / 8，新增链路 14 / 15；同时修正既有漂移：`App.useApp()` 11→15 个文件、`useConfig()` 消费方 20 个（`AboutSection` 不消费）、`LIGHT_MODAL_THEME` 实际在 `WidgetIconEditor.jsx:7-13`、`workdayCache` 在 `countdownShared.jsx:92-102`、antd `Tabs` 已无使用、dev 端口 5179、`BookmarkFormDialog` / `DockManageModal` 未入模块表。`npm run build` 2026-12-26 实测通过（`ca17911`，7.75s，主 chunk 597.03kB / gzip 205.83kB）；本轮未执行 `npm run dev` / `preview` / `build:ext`；未变更文件的行号锚点只做了抽查，未逐一复核。**注意：本轮更新期间工作区还有未提交的「倒数日」小组件改动（`DaysWidget` / `DaysModal` / `daysShared.js` / `config/days.js`），未纳入本文；其提交后需再跑一次增量更新** | 增量 |
| 2026-12-26 13:45（增量校验） | 基线刷新 `ca17911` → `58c4965`（`694a05a` 统一浮层玻璃与磁贴材质体系、`58c4965` 统一组件玻璃态视觉风格；另有工作区未提交的 6 个 CSS 收尾改动：`global.css` / `CountdownWidget.css` / `CalendarWidget.css` / `WeatherWidget.css` / `MemoWidget.css` / `ThemeSwitch.css`）。本轮为「去 UI 味 · 加质感」：① 新增「材质系统」（第 5 章新增小节、7.1 新增一行）——`global.css` 顶部材质 token + 「antd 浮层与控件材质」覆写段（遮罩磨砂、Modal / 抽屉 / 下拉 / 气泡 / 轻提示玻璃化、按钮釉面渐变、输入面内凹、分段器 / 开关 / 滑杆 / 勾选框起伏）；`App.jsx` 关闭 `autoInsertSpace`（「取 消」→「取消」）、`borderRadiusLG: 18`、Modal / Drawer 底色取 `var(--glass-bg)`；② `src/utils/spotlight.js` 新增 `useSpotlight`（看板卡片描边指针追光；`widgets.css` 的 `.widget::before` 用 `mask-composite` 做渐变描边、`::after` 做噪点，`@property --spot` 让追光可过渡）；③ 各业务弹窗（日期详情 / 倒数日 / 加密工具 / 倒计时设置 / 备忘录 / 热搜 / 壁纸库 / 添加图标 / 图标编辑 / 分组侧边栏弹框）与右键菜单外壳统一为浮层玻璃，删除各自的深色覆盖分支（`CountdownWidget.css` 1605→1454 行、`global.css` 1917→2250 行、`widgets.css` 494→533 行、`App.jsx` 151→156 行）；④ 图标磁贴 `BookmarkIcon.css`（瓷白渐变 + 釉面高光 + `corner-shape: squircle`）、Dock、加密工具卡、快捷操作 / 世界时钟 / 日历 / 天气内嵌磁贴、顶栏圆钮、搜索栏、`.chip`、`ThemeSwitch` 对齐薄片 / 内凹面；添加图标弹窗的硬编码蓝色改为跟随主题色。**未引入任何新依赖**（效果均为纯 CSS + 原生 API）。`npm run build` 2026-12-26 实测通过（25.36s；主 chunk 603.16kB / gzip 207.82kB，仍 >500kB 警告）；浏览器实测覆盖深浅色主页面、设置抽屉（外观 / 图标 / 搜索栏 / 时间页）、添加网页收藏 / 添加图标 / 加密工具 / 倒计时设置 / 日期详情 / 热搜 / 壁纸库弹窗与弹窗内下拉、右键菜单（计算样式）；`preview` / `build:ext` / `pack-extension --skip-build` 本轮未执行。上一行所记的「倒数日」小组件改动已入库 | 增量 |
| 2026-12-26 14:40（增量校验） | 基线刷新 `58c4965` → `90b9e71`（`a03c40e` 图标迁移 lucide-react、`ee53455` 替换依赖、`90b9e71` 加密锁磁贴加大；另有未提交的 `global.css` / `AddIconDialog.css` / `package-lock.json` 收尾）。① **图标体系**：22 个文件、约 60 个 `@ant-design/icons` 图标全部换成 `lucide-react`（1.96.0，新增直接依赖；`@ant-design/icons` 移出 package.json，antd 内部仍走传递依赖）；`global.css` 新增「图标（lucide-react）」段（`svg.lucide` 1em 基线、`.glyph-tile` 字形磁贴、`.is-solid`）；`.anticon` 选择器 13 处改 `.lucide`；`WIDGETS` 去掉 `emoji`（`days` hue 210→336）；新增 `src/components/WidgetGlyph.jsx`（12 个小组件身份字形，添加图标弹窗的小组件卡片由 emoji 换为字形磁贴）；加密工具锁改紫罗兰渐变 `LockKeyhole` 磁贴、热搜迷你卡火焰改 `Flame`、备忘录徽标 `NotebookPen`、Dock 常用/云端改色相渐变圆钮、快捷操作四钮按功能配色（258/330/150/205）、关于页 7 行 emoji 换 `.about-glyph` 磁贴、antd 默认弹窗补 `closeIcon={<X />}`。② **动效**：设置抽屉切换标签页（`sdTabIn` + `sdBlockIn` 错峰）、壁纸切换交叉淡入（`Background.jsx` 叠层重写 + `bgCrossfade`，`bg-layer` 去掉无效的 `background-image` 过渡）、日历翻月滑入（`calMonthNext/Prev`）、倒计时秒数跳动（`cdTick`）；新增第 5 章「图标体系」「动效清单与约定」两个小节、7.1 两行。③ 修复上一轮遗留：`Button type="primary" ghost`（应用同步码）被实色按钮釉面渐变盖住文字，补 `.ant-btn-color-primary.ant-btn-background-ghost` 规则；主按钮禁用态撤掉渐变。`npm run build` 2026-12-26 实测通过（7.65s；主 chunk 594.50kB / gzip 204.31kB，较上一轮 -8.7kB）；浏览器实测深浅色主页面、设置抽屉（导航 / 关于 / 同步 / 图标 / 外观）、添加图标弹窗小组件页、添加网页收藏、热搜榜、壁纸库、日历翻月、倒计时秒数 tick、壁纸交叉淡入（2 层→1 层）；`preview` / `build:ext` 未执行 | 增量 |

| 2026-12-28（增量校验） | 基线刷新 `90b9e71` → `d80eebe`（5 个提交：`4ede5ed` 壁纸叠层交叉淡入、`680900a` lucide 图标收尾 + 动效体系、`77e8eda` 样式层级与图标卡悬停、`c868e7e` 悬停位移改阴影、`d80eebe` 双击时钟极简模式）。① **第 12 个小组件「倒数日」正式入库**（上一轮记为未提交，本轮纳入）：`DaysWidget.jsx`（125 行渲染壳）+ `daysShared.js`（90 行纯函数：readEvents/findCategory/computeEvent/unitValue）+ 懒加载 `DaysModal.jsx`（513 行；分类管理 / 重复方式 / 置顶）+ `config/days.js`（35 行：`DAY_CATEGORIES` 6 类 / `DAY_REPEATS` / `DAY_UNITS` / `DEFAULT_DAY_EVENTS`）+ `defaults.js` 新增 `days` 配置段；`WIDGETS` / `NODES` / `WidgetGlyph.WIDGET_GLYPHS`（`CalendarHeart`）各加一行，`daysPlan(size)` 按 `visual` 分支；② **双击时钟切换极简模式**：`Hero.jsx:49` `onDoubleClick` → `update({ minimal: !config.minimal })`，`App.jsx:111` 写 `data-minimal`，`global.css:768-800` 隐藏看板/页脚并显示 `.minimal-exit` 退出钮；③ **悬停反馈统一为阴影**：看板图标卡 / 书签图标 / Dock 图标移除 `translateY` 位移改 `box-shadow`（含过渡），`GroupBar` z-index 25→65；④ 图标 / 动效收尾（lucide 全量替换完成，`release/` 扩展包重新生成）。行数变化：`Hero` 64→69、`Background` 45→86、`WidgetBoard` 1286→1284、`SettingsDrawer` 1339→1342、`AddIconDialog` 796→797、`App.jsx` 151→156、`widgets.js` 98→99、`defaults.js` 340→344、`global.css` 2250→2479；新增 `DaysWidget.jsx` 125、`DaysModal.jsx` 513、`daysShared.js` 90、`config/days.js` 35、`DaysWidget.css` 263、`DaysModal.css` 762。规模：118 个文件、`src/` 100 个、CSS 30 个（组件级 25→27）、小组件 11→12。全文「11 个小组件」计数统一改为 12，第 6 章新增「悬停反馈」约定行，第 5 章动效清单补双击极简模式。`npm run build` 2026-12-28 实测通过（26.44s；主 chunk 594.94kB / gzip 204.45kB） | 增量 |

**增量触发提示（改哪些文件要回来更新本文）**：`package.json` / `vite.config.js` / `public/manifest.json` / `scripts/*.mjs` / `index.html` → 第 2/7.17/7.23/8 章；`config/widgets.js` 注册表/5 尺寸/`visual`/旧尺寸映射 → 第 3/4 链路 3/5/7.2/7.4/7.19 章；`defaults.js` 配置字段（含新增 resolveXxx 外观配置）→ 第 3/4 链路 1/13/7.3/7.12/7.24 章；`store/ConfigContext.jsx` 迁移链 → 第 3/4 链路 1/5/7.3/9.1 章；`utils/groups.js` 或 `GroupBar.jsx` / `GroupFormModal.jsx` → 第 3/4 链路 9/5/7.14 章；`utils/lazy.js` 或任何 `React.lazy` 宿主 → 第 5/7.23 章；`utils/theme.js` 或 `App.jsx` 主题接线 → 第 4 链路 2/5/7.15/9.4 章；`utils/searchEngines.js` 或 `SearchBar.jsx` → 第 4/7.16 章；`WidgetBoard.jsx` 网格/拖拽/右键/切组/`iconStyle` 逻辑 → 第 3/4 链路 3/4/9/5/7.19/9.1 章；`src/styles/` 任意 CSS 拆分或断点调整 → 第 1/3/6/7.18/9.1/9.4 章；`widgets/countdownShared.jsx` / `CountdownSettingsModal.jsx` → 第 3/7.4 章；`MemoWidget.jsx` → 第 3/4 链路 10/7.4 章；`services/weather.js` / `WeatherWidget.jsx` / `WeatherDetailModal.jsx` → 第 3/4 链路 6/7.9/9.1 章；新外部 API → 第 2/4/7.9 章；新 utils/sync 能力 → 第 3/7.12 章；大文件行数变化 → 第 3/9.1 章与本文头部日期；`CalendarWidget.jsx` / `CalendarWidget.css` → 第 3/4 链路 8/5/7.4/7.11/9.1 章；`countdownShared.jsx` / `CountdownSettingsModal.jsx` → 第 3/4 链路 14/5/9.1/9.2 章；`SettingsDrawer.jsx` 的 `tabs` 数组或标签页 → 第 3/8/9.1 章；`utils/events.js` 新增事件 → 第 4 链路 5/5/7.8 章；`WidgetBoard.jsx` 的 `applySize` / 布局切换动效 → 第 4 链路 3/5/7.19/9.4/9.5 章；`CryptoToolWidget.jsx` / `CryptoToolModal.jsx` / `services/crypto.js` → 第 1/2/3/4 链路 15/5/7.1/9.1 章；`widgets/DaysWidget.jsx` / `DaysModal.jsx` / `daysShared.js` / `config/days.js` → 第 3/4/7.2/7.4 章。
