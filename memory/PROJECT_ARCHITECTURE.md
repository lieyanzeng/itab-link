# 项目架构记忆 — itab-newtab

- 项目根目录：D:/project/person/itab-link
- 生成时间：2026-12-29
- 上次校验：2026-12-29
- 扫描时间：2026-12-29（来自 memory/scan/scan_summary.md）
- 证据约定：`path:line` 相对项目根目录；未直接验证的内容以 `⚠️ 推断` 开头
- 扫描局限：扫描 141 个文件（文本 128 个），源码以 JavaScript/JSX 为主；CSS 34 个文件未逐行精读

---

## 1. 项目概览与定位

iTab 是一个 Chrome 浏览器新标签页扩展，以小组件式新标签页形式替代默认空白页，提供时钟、天气、待办、热搜、快捷书签等小组件，所有数据保存在浏览器 localStorage 中。

| 项 | 内容 | 证据 |
| --- | --- | --- |
| 项目类型 | Node/Web（Chrome 扩展新标签页） | `package.json` name=itab-newtab；`public/manifest.json` |
| 仓库结构 | 单仓，非 Monorepo | 扫描结果 Monorepo: 否 |
| 核心产物 | Chrome 扩展（`build:ext` 打包 zip） | `package.json` scripts.build:ext；`scripts/pack-extension.mjs` |
| 目标运行环境 | Chrome 浏览器扩展（chrome-extension:// 协议） | `vite.config.js` base:'./'；`public/manifest.json` |

## 2. 技术栈与依赖

### 2.1 核心栈（按角色）

| 角色 | 技术 / 库 | 版本约束 | 证据（manifest / 配置 / import） |
| --- | --- | --- | --- |
| 语言与运行时 | JavaScript (JSX) | Node.js（ESM） | `package.json` type:module；源码 .jsx/.js |
| 前端框架 | React 18 | ^18.3.1 | `package.json` react；`src/main.jsx` ReactDOM.createRoot |
| UI 组件库 | Ant Design 5 | ^5.22.5 | `package.json` antd；`src/App.jsx` AntConfigProvider |
| 构建工具 | Vite 5 | ^5.4.11 | `package.json` vite；`vite.config.js` |
| 日期库 | dayjs | ^1.11.13 | `package.json` dayjs；`src/App.jsx` dayjs.locale |
| 图标库 | lucide-react | ^1.96.0 | `package.json` lucide-react；各组件 import |
| 路由 / 状态 / 请求 | 无前端路由；状态由 ConfigContext 管理；数据请求直接 fetch | — | `src/store/ConfigContext.jsx`；`src/services/*.js` |
| 数据层 | localStorage（无后端 / 无数据库） | — | `src/store/ConfigContext.jsx` STORAGE_KEY；`localStorage.getItem/setItem` |
| 样式 / UI | 原生 CSS + CSS 变量（设计 token 系统） | — | `src/styles/global.css`；`src/utils/theme.js` applyAccentPalette |

### 2.2 工具链与工程化

| 角色 | 工具 | 关键配置 | 证据 |
| --- | --- | --- | --- |
| 包管理器 | npm | package-lock.json | `package.json` |
| 构建 | Vite + @vitejs/plugin-react | base:'./', alias '@' → src | `vite.config.js` |
| 测试 | 无测试框架，无测试文件 | — | 扫描结果：测试文件 0 个 |
| Lint / 格式化 | 无配置（无 eslint / prettier / editorconfig） | — | 扫描结果：未发现 |
| CI / 部署 | 无 CI 配置 | — | 扫描结果：未发现 |

### 2.3 疑似遗留或存疑依赖

- 无。所有声明依赖均在代码中被 import 使用。

## 3. 目录结构与模块边界

### 3.1 目录结构摘要

```
src/
  components/          # UI 组件（50 个文件）
    widgets/          # 小组件实现（21 个文件）
  config/             # 纯数据配置（10 个文件）
  services/           # 远程数据服务（5 个文件）
  store/              # React Context 状态管理（1 个文件）
  styles/             # CSS 样式（34 个文件）
  utils/              # 纯工具函数（13 个文件：事件总线、主题、懒挂载、文件夹操作、图片存储、同步导出）
  App.jsx             # 应用根组件
  main.jsx            # 入口文件
public/               # Chrome 扩展清单与背景脚本
scripts/              # 构建脚本（打包扩展）
docs/                 # 文档与截图
memory/               # 项目记忆
```

### 3.2 模块边界表

| 模块 | 路径 | 职责（一句话） | 对外入口 | 关键文件（≤3） | 允许依赖 / 禁止依赖 |
| --- | --- | --- | --- | --- | --- |
| 入口层 | `src/main.jsx`, `src/App.jsx` | 应用装配与根组件渲染 | — | `src/main.jsx`, `src/App.jsx` | 依赖 store / components / services / utils |
| 组件层 | `src/components/` | UI 组件与弹窗 | 各组件 default export | `src/components/WidgetBoard.jsx`, `src/components/SettingsDrawer.jsx` | 依赖 config / store / services / utils；禁止反向依赖上层 |
| 小组件层 | `src/components/widgets/` | 具体小组件实现 | 各组件 default export | `src/components/widgets/WeatherWidget.jsx` | 依赖 config / services / utils；通过 Widget 基础组件渲染 |
| 配置层 | `src/config/` | 纯数据常量（注册表、默认值、目录） | 各文件具名导出 | `src/config/defaults.js`, `src/config/widgets.js` | 不引用任何组件或 store（避免循环依赖） |
| 服务层 | `src/services/` | 远程数据获取与缓存 | 各文件具名导出（async 函数） | `src/services/wallpapers.js`, `src/services/hotList.js` | 依赖 config（目录常量）；不依赖组件或 store |
| 状态层 | `src/store/` | React Context 全局配置状态 | `ConfigProvider`, `useConfig` | `src/store/ConfigContext.jsx` | 依赖 config / services / utils；不依赖组件 |
| 工具层 | `src/utils/` | 纯函数工具（事件总线、主题、懒挂载、文件夹操作、图片存储、同步导出） | 各文件具名导出 | `src/utils/events.js`, `src/utils/theme.js`, `src/utils/assets.js` | 不依赖 store 或组件 |
| 图片存储层 | `src/utils/assets.js` | IndexedDB Blob 存储：配置只存 `idb://` 引用，图片二进制存 IndexedDB，避免撑爆 localStorage | `resolveAssetUrl`, `putAssetBlob`, `hydrateAssetRefs` | 依赖 `image.js`（压缩）；被 `useAssetUrl.js` 与 `sync.js` 引用 |
| 同步导出层 | `src/utils/sync.js` | 配置导出/导入/同步码/WebDAV 备份，导出前将 IndexedDB 引用还原为 data URL | `buildExportPayload`, `downloadConfig`, `makeSyncCode` | 依赖 `assets.js`（hydrateAssetRefs）；不依赖组件 |
| 样式层 | `src/styles/` | CSS 设计 token 与组件样式 | CSS 导入 | `src/styles/global.css` | 被组件 import；不依赖 JS |

### 3.3 边界验证记录

- 依赖方向：components → config / store / services / utils（单向无环）；config 不引用组件（`config/widgets.js:4` 注释明确说明）；services 不引用组件或 store；utils 不引用 store 或组件。验证方式：grep import 语句确认无反向依赖。
- 出口约定：组件层无统一桶文件，各组件直接 import；config / services / utils 通过具名导出被各层引用。
- 发现的边界异常：无双向依赖或跨层调用。

## 4. 关键执行链路

### 4.1 应用启动与装配

1. `src/main.jsx` 创建 React Root，挂载 ConfigProvider → App — `src/main.jsx:9`
2. ConfigProvider 初始化：loadConfig 从 localStorage 读取配置，经 prepareConfig 合并默认值 + 迁移 — `src/store/ConfigContext.jsx:267`
3. ConfigProvider 注册防抖写盘（180ms）与页面隐藏时立即落盘 — `src/store/ConfigContext.jsx:273-305`
4. App 组件从 useConfig 获取 config，通过 AntConfigProvider 设置主题（深色/浅色 + 主题色） — `src/App.jsx:76-109`
5. App 渲染骨架：Background → TopBar → Hero → GroupBar → WidgetBoard — `src/App.jsx:113-121`
6. WidgetBoard 从 config 读取当前分组，渲染小组件与面板图标 — `src/components/WidgetBoard.jsx:199-200`

### 4.2 配置读取与持久化

1. 用户操作触发 update / patchConfig — `src/store/ConfigContext.jsx:307-314`
2. React state 更新触发 useEffect 防抖写盘 — `src/store/ConfigContext.jsx:273-284`
3. persistConfig 序列化配置写入 localStorage — `src/store/ConfigContext.jsx:224-249`
4. 配额不足时清理可选缓存（壁纸 / 热搜缓存）后重试 — `src/store/ConfigContext.jsx:208-249`

### 4.3 远程数据获取（壁纸为例）

1. WidgetBoard 或 SettingsDrawer 调用 services/wallpapers.js 的 fetchBingWallpapers — `src/services/wallpapers.js:115`
2. readCache 检查 localStorage 缓存（6 小时 TTL） — `src/services/wallpapers.js:23-30`
3. 缓存过期时 fetchJson 请求必应 API（带 AbortController 超时） — `src/services/wallpapers.js:41-51`
4. 请求失败回退过期缓存或返回空列表 — `src/services/wallpapers.js:123-128`

## 5. 设计模式与实现惯例

### 5.1 已确认的设计模式（完成"确认三步"）

| 模式 | 落点（path:line） | 职责 | 新代码如何沿用 |
| --- | --- | --- | --- |
| 事件总线（observer-events） | `src/utils/events.js:7-15` | 组件间轻量通信，emit/on 基于 CustomEvent，避免组件直接耦合 | 新增跨组件触发时用 emit('event-name', detail)，监听方用 on 订阅，返回 unsubscribe |
| 注册表模式（factory） | `src/config/widgets.js:86-100` WIDGETS 数组 + `src/components/WidgetBoard.jsx:42-56` NODES 映射 | 小组件注册表：数据声明 + 组件映射，新增组件只需登记两处 | 新增小组件时在 WIDGETS 加数据行，在 NODES 加 key→组件映射 |
| 配置迁移链 | `src/store/ConfigContext.jsx:179-190` prepareConfig | 旧配置版本升级：递归合并 + 多个迁移函数链式调用 | 新增配置字段时在 createDefaultConfig 加默认值，旧数据由 mergeConfig 自动补全 |
| 懒挂载 | `src/utils/lazy.js:4-10` useLazyMounted | 首次激活后保持挂载，配合 React.lazy 实现"打开才加载，关闭不丢状态" | 弹窗类组件用 lazy() import + useLazyMounted(open) 控制挂载 |
| 纯函数数据操作 | `src/utils/groups.js`, `src/utils/folders.js` | 分组与文件夹的增删改以纯函数实现，输入配置输出新配置，不修改原对象 | 新增数据操作时在 utils 下写纯函数，由组件调用后通过 update 写回 |
| IndexedDB 资产存储 | `src/utils/assets.js:1-248` | 图片二进制存 IndexedDB，配置只存 `idb://img-xxx` 引用，避免 base64 撑爆 localStorage 5MB 配额 | 新增本地图片资源时用 putAssetBlob 存 Blob、resolveAssetUrl 读 URL；导出/同步前用 hydrateAssetRefs 还原为 data URL |

### 5.2 命名线索（未确认，不作为约束依据）

- layered-naming 命中 26 处：实际是组件内局部变量命名（如 `handleDragStart`），非分层架构命名，不构成分层模式。
- hooks-composables 命中 4 处：useSystemDark / useSpotlight / useLazyMounted 确实是跨组件复用的 hook，但属于工具 hook 而非状态管理 hook，不单独作为模式。

## 6. 风格约定

| 维度 | 约定（可判定） | 证据 |
| --- | --- | --- |
| 缩进 | 2 空格缩进 | 扫描结果 style.indent.dominant=2；`src/App.jsx`, `src/components/WidgetBoard.jsx` |
| 引号 | 单引号优先（约 64%），双引号用于 JSX 属性字符串 | 扫描结果 style.quotes.dominant=single；`src/App.jsx:1-16` |
| 分号 | 不写分号 | 扫描结果 style.semicolons.dominant=no-semicolon；`src/App.jsx`, `src/store/ConfigContext.jsx` |
| 行宽 | 单行不超过 100 列（P95=90） | 扫描结果 style.line_width.p95=90 |
| 换行符 | CRLF（Windows） | 扫描结果 style.line_endings.dominant=CRLF |
| 命名-文件 | 组件文件 PascalCase（App.jsx, WidgetBoard.jsx）；工具文件 camelCase（events.js, lazy.js） | 扫描结果 style.naming.files；`src/components/` 目录 |
| 命名-代码 | 函数 camelCase；常量 SCREAMING_SNAKE_CASE；组件 PascalCase | 扫描结果 style.naming.functions；`src/config/defaults.js` 常量 |
| 导入组织 | 顺序：React → 第三方库 → 本地模块（相对路径或 @/ 别名） | `src/App.jsx:1-16`, `src/components/WidgetBoard.jsx:1-35` |
| 模块导出 | 组件 default export；工具/服务/config 具名导出 | `src/components/Widget.jsx:1` default；`src/utils/events.js:7-15` 具名 |
| 错误处理 | 服务层 catch 返回 error 字段；组件层用 antd message 提示；配置读取失败回退默认值 | `src/services/wallpapers.js:123-128`；`src/store/ConfigContext.jsx:260-263` |
| 日志 | 统一 console.warn('[iTab] ...') 前缀 | `src/store/ConfigContext.jsx:229,236,261` |
| 配置读取 | 集中由 ConfigContext.loadConfig 读取，经 prepareConfig 合并默认值 | `src/store/ConfigContext.jsx:251-264` |
| 测试组织 | 无测试 | 扫描结果：测试文件 0 个 |
| 注释与文档 | 业务代码少注释；复杂函数有 JSDoc 注释说明意图；中文注释 | `src/utils/events.js:1-4`；`src/store/ConfigContext.jsx:11-12` |

## 7. 复用模式清单

### 7.1 新增一个小组件

- **适用场景**：需要新增一个可拖拽、可调整尺寸、可显隐的小组件
- **标准实现位置**：`src/config/widgets.js:86-100`（WIDGETS 注册表）、`src/components/WidgetBoard.jsx:42-56`（NODES 映射）、`src/components/widgets/`（组件文件）
- **依赖基础设施**：Widget 基础组件（`src/components/Widget.jsx`）、ConfigContext（useConfig / patchConfig）、小组件尺寸体系（WIDGET_SIZES）
- **新增功能时的动作**：
  1. 在 `src/components/widgets/` 下新建组件文件（如 `MyWidget.jsx`），default export 组件，接收 `{ delay, size, onOpenSettings }` props
  2. 在 `src/config/widgets.js` 的 WIDGETS 数组添加一行：`{ key: 'my', name: '我的', desc: '...', className: 'w-my', layout: '2x2', size: { cols: 2, height: 142 }, category: '效率', hue: 200 }`
  3. 在 `src/components/WidgetBoard.jsx` 的 NODES 对象添加：`my: MyWidget`，并 import 组件
  4. 在 `src/config/defaults.js` 的 createDefaultConfig 中确认默认显隐（createWidgetsMap 默认全开）
- **不要照抄的变体**：不要在组件内直接操作 config.groups，应通过 useConfig().update / patchConfig 写回；不要在组件内直接 fetch，应调用 services 层

### 7.2 新增一个远程数据服务

- **适用场景**：需要对接新的外部 API（带缓存与降级）
- **标准实现位置**：`src/services/wallpapers.js`（完整范例：缓存 + 超时 + 降级）、`src/services/hotList.js`（内存 + localStorage 双缓存 + 预取）
- **依赖基础设施**：fetch + AbortController（超时控制）、localStorage（缓存）、config 中的 API 常量
- **新增功能时的动作**：
  1. 在 `src/services/` 下新建文件，导出 async 函数（返回 `{ items, stale, error }` 格式）
  2. 定义缓存 key 常量（如 `MY_CACHE_KEY = 'itab.my.cache.v1'`）与 TTL
  3. 实现 readCache / writeCache（try-catch 包裹 localStorage 操作）
  4. 实现 fetchJson（AbortController 超时 + HTTP 状态检查）
  5. 请求失败时回退过期缓存或返回空列表 + error 文案
- **不要照抄的变体**：不要在组件内直接 fetch（应通过 services 层）；不要忽略缓存降级（接口不可用时应回退缓存而非报错）

### 7.3 新增一个配置字段

- **适用场景**：需要在 config 中新增一个用户可配置的字段
- **标准实现位置**：`src/config/defaults.js:279-360` createDefaultConfig、`src/store/ConfigContext.jsx:12-32` mergeConfig
- **依赖基础设施**：createDefaultConfig（默认值）、mergeConfig（递归合并）、ConfigProvider（状态管理）
- **新增功能时的动作**：
  1. 在 `src/config/defaults.js` 的 createDefaultConfig 返回对象中添加字段（含默认值）
  2. 旧配置由 mergeConfig 自动补全（递归合并 base + incoming，incoming 未定义的 key 取 base 值）
  3. 如需迁移旧数据格式，在 prepareConfig 中添加迁移函数（如 migrateIconGridUnit）
  4. 组件通过 useConfig().config 读取，通过 update / patchConfig 写入
- **不要照抄的变体**：不要在组件内直接读 localStorage；不要绕过 ConfigProvider 修改配置

### 7.4 新增一个弹窗 / 抽屉

- **适用场景**：需要新增一个 Modal / Drawer / Dialog
- **标准实现位置**：`src/App.jsx:20-21`（lazy import + useLazyMounted）、`src/components/widgets/WeatherWidget.jsx:11,167`（组件内弹窗）
- **依赖基础设施**：React.lazy、useLazyMounted、Suspense、antd Modal/Drawer
- **新增功能时的动作**：
  1. 新建弹窗组件文件（如 `MyModal.jsx`），接收 `open` / `onClose` props
  2. 用 `lazy(() => import('./MyModal'))` 导入
  3. 用 `useLazyMounted(open)` 控制挂载状态（首次打开后保持挂载）
  4. 渲染时用 `<Suspense fallback={null}><MyModal open={open} onClose={...} /></Suspense>`
  5. 大弹窗（SettingsDrawer / WallpaperLibrary）提升到 App 层；小组件内弹窗在组件内管理
- **不要照抄的变体**：不要用条件渲染 `{open && <Modal>}`（会丢失内部状态）；不要用同步 import 大弹窗（增加首屏包体积）

### 7.5 组件间通信

- **适用场景**：两个无父子关系的组件需要触发动作（如 Dock 添加图标 → 打开新增弹窗）
- **标准实现位置**：`src/utils/events.js:7-15`（emit / on）
- **依赖基础设施**：window CustomEvent
- **新增功能时的动作**：
  1. 定义事件名（如 `'open-add-icon'`）
  2. 触发方调用 `emit('open-add-icon', detail)`
  3. 监听方用 `useEffect(() => on('open-add-icon', handler), [])` 订阅，返回 unsubscribe 在 cleanup 中调用
  4. 事件名统一用 kebab-case，以 `itab:` 为前缀（由 events.js 自动添加）
- **不要照抄的变体**：不要用全局变量或 props 透传多层组件；不要用 React context 传递动作触发器（事件总线更轻量）

### 7.6 存储本地图片资源（IndexedDB）

- **适用场景**：需要上传本地图片（壁纸、自定义图标、倒计时背景）并持久化保存，避免 base64 撑爆 localStorage 5MB 配额
- **标准实现位置**：`src/utils/assets.js:115-133`（putAssetBlob 写入）、`src/utils/assets.js:95-112`（resolveAssetUrl 读取）、`src/utils/useAssetUrl.js:9-46`（React hook 读取）
- **依赖基础设施**：IndexedDB（DB_NAME='itab-assets'，STORE_NAME='assets'）、image.js（readImageAsDataUrl 压缩）、URL.createObjectURL（内存缓存）
- **新增功能时的动作**：
  1. 上传入口调用 `saveImageAssetFromFile(file, options)`（内部经 readImageAsDataUrl 压缩 → putAssetFromDataUrl → putAssetBlob），返回 `idb://img-xxx` 引用
  2. 配置中只存 `idb://img-xxx` 引用字符串，不存 base64
  3. 渲染时用 `useAssetUrl(value)` hook（自动解析引用为 object URL）或 `resolveAssetUrl(value)` 异步获取
  4. 导出/同步前调用 `hydrateAssetRefs(config)` 将所有 `idb://` 引用还原为 data URL，保证跨设备可用
  5. 定期调用 `pruneUnusedAssets(collectAssetRefs(config))` 清理孤儿图片
- **不要照抄的变体**：不要在配置中直接存 base64 data URL（会撑爆 localStorage）；不要绕过 assets.js 直接操作 IndexedDB（统一入口保证缓存与清理一致）；不要在导出前忘记 hydrateAssetRefs（同步码会含无效引用）

## 8. 风险、债务与风格例外

### 8.1 风险与债务

| 风险 | 位置 / 证据 | 影响 | 建议 |
| --- | --- | --- | --- |
| 无测试 | 扫描结果：测试文件 0 个 | 改动缺少回归保护，重构风险高 | 至少为核心纯函数（groups.js, folders.js, mergeConfig）添加单元测试 |
| 无 Lint / 格式化配置 | 扫描结果：未发现 eslint / prettier / editorconfig | 代码风格依赖人工维护，可能不一致 | 添加 .prettierrc（2 空格、单引号、无分号）与 eslint 基础配置 |
| 无 CI | 扫描结果：未发现 CI 配置 | 无自动化构建 / 检查流水线 | 添加 GitHub Actions 或等效 CI：lint + build |
| 大文件 | `src/components/widgets/TodoModal.jsx` 1538 行、`src/components/SettingsDrawer.jsx` 1342 行、`src/components/WidgetBoard.jsx` 1286 行 | 单文件过大，难以维护与审查 | 按功能拆分（如 TodoModal 拆出 TodoForm / TodoList / TodoItem） |
| localStorage 配额风险 | `src/store/ConfigContext.jsx:195-249`；已迁移至 IndexedDB（`src/utils/assets.js`） | 配置 + 缓存共用 localStorage，配额不足时配置写入可能失败；图片已通过 IndexedDB 迁移缓解 | 已有降级策略（清理可选缓存）；大图片走 IndexedDB（putAssetBlob），不再撑爆 localStorage |
| 无 TypeScript | 全项目 .jsx / .js | 无类型检查，重构时易引入隐蔽 bug | ⚠️ 推断：项目规模增长后可渐进迁移至 .tsx |

### 8.2 风格例外

| 例外 | 范围 / 证据 | 与主约定差异 | 备注 |
| --- | --- | --- | --- |
| 双引号用于 JSX 属性字符串 | `src/App.jsx:102` fontFamily 用双引号 | 主约定单引号，JSX 属性内字符串用双引号是常见惯例 | 可接受，不强制统一 |
| 部分文件混合引号 | 扫描结果 single 64.3% / double 35.7% | 双引号多用于 JSX 属性与 HTML 字符串 | 非严格统一，但以单引号为 JS 代码默认 |

## 9. 增量更新与校验记录

| 日期 | 触发原因 | 改动章节 | 说明 |
| --- | --- | --- | --- |
| 2026-12-29 | 初始生成 | 全文 | 基于 memory/scan 扫描与阶段 2 精读生成 |
| 2026-12-29 | 增量更新：图片存储迁移至 IndexedDB | 第 2、3、5、7、8、9 章 | 新增 assets.js（IndexedDB Blob 存储）、useAssetUrl.js（资源解析 hook）、sync.js（导出/同步前 hydrateAssetRefs）；ConfigContext 新增 migrateInlineImages 迁移链；localStorage 配额风险已缓解；复用模式新增 7.6 |
