# MEMORY

## 项目架构记忆（必读）

本项目的架构约定与复用模式记录于：`memory/PROJECT_ARCHITECTURE.md`
绝对路径：`D:\project\person\itab-link\memory\PROJECT_ARCHITECTURE.md`

**项目定位**：纯前端小组件式浏览器新标签页 itab-newtab（React 18 + Vite 5 + antd 5，可打包为 Chrome MV3 扩展）；12 个小组件（天气含多城市列表/自动定位/详情弹窗；加密工具自实现编解码与 MD2 / MD4 / MD5 摘要；倒数日支持分类管理与重复方式）+ 面板自定义图标卡片 + 56px 图标单元 5 尺寸（1x1/2x1/1x2/2x2/4x2）网格瀑布流多分组看板（GroupBar + FLIP 拖拽 + 分组侧边栏配置）+ 自定义搜索引擎 + 备忘录，无后端无路由，配置只存 localStorage，支持深浅色/跟随系统/主题色、JSON 导入导出 / `ITAB1-` 同步码 / WebDAV 备份；时钟双击切换极简模式，悬停反馈统一为阴影（禁位移）。

**迭代前必读**：修改代码前先读第 6 章（代码风格规范）与第 7 章（复用模式清单，先看 7.0 决策树与 7.1 禁止重复实现清单）。

**三条核心约定**：
1. 缩进 2 空格 / 单引号 / 无分号 / LF；组件文件名 PascalCase 且 `export default function Xxx`；注释与 UI 文案中文；组件样式放 `src/styles/<组件名>.css` 并在组件末尾 `import '@/styles/<组件名>.css'`（全局仅 `main.jsx` 引 `global.css` + `widgets.css`）；悬停反馈一律 `box-shadow` 阴影，禁 `translateY` 位移（`WidgetBoard.css:315` 等，2026-12-26 起统一）。
2. 用户配置只经 `src/store/ConfigContext.jsx` 的 `useConfig()`（`update` / `patchConfig` / `replaceConfig` / `resetConfig`）读写；分组内数据（`boardIcons` / `layout` / `widgets`）只经 `src/utils/groups.js` 的 `getActiveGroup` / `patchGroup` 更新当前分组；业务组件禁止直接操作 localStorage；新增旧配置迁移只加在 `prepareConfig` 管线并配 `config.meta.*` 一次性标记。
3. 新小组件走「三触点注册制」：`src/components/widgets/XxxWidget.jsx`（套 `Widget` 壳 + 同名组件 CSS）+ `src/config/widgets.js` 的 `WIDGETS` 登记 + `WidgetBoard.jsx` 的 `NODES` 挂载，并实现 `xxxPlan(size)`（以 `size?.visual || size?.key` 分支，覆盖 5 种尺寸映射的 visual 档位）；复杂小组件按「渲染壳 + `xxxShared.js` 纯函数 + 懒加载 `XxxModal.jsx`」拆分（参照 `countdownShared.jsx` / `DaysModal.jsx`）。小组件显隐只走「添加图标 → 小组件」页（设置抽屉已无「小组件」页）；需要从组件内唤起该弹窗用 `emit('open-add-icon')`。`vite.config.js` 的 `base: './'`、别名 `@ → src` 与 `public/manifest.json` 是构建与扩展打包前提，勿改。

**复用模式入口**：第 7 章共 23 条（7.2–7.24；7.2 三触点注册制 / 7.3 配置双 API 与迁移管线 / 7.4 5 尺寸与 visual / 7.5 AddIconDialog 与 boardIcons / 7.9 请求降级 / 7.12 导入导出与 WebDAV / 7.14 看板分组数据层 / 7.15 主题色与跟随系统 / 7.16 自定义搜索引擎 / 7.17 Chrome 扩展打包 / 7.18 组件级 CSS 拆分 / 7.19 网格瀑布流与 FLIP 拖拽 / 7.20 面板图标文件夹 / 7.21 壁纸库 / 7.22 热搜双缓存 / 7.23 首屏代码分割（lazy + useLazyMounted）/ 7.24 外观配置 resolveXxx 三件套）。

**捷径**：扩展打包 `npm run build:ext`（校验 + 输出 `release/itab-newtab-chrome-v1.0.0.zip`）；主题色/深浅色一律走 `src/utils/theme.js` + `var(--accent*)`；尺寸/旧尺寸换算一律走 `src/config/widgets.js` + `src/utils/widgetSize.js`；本地测试端口固定 `5179`（`vite.config.js` 的 `server.port: 5179` + `strictPort: true`，`npm run dev` 即启动 `http://localhost:5179`）；备用端口 `5178` 用 `npm run dev:5178`（`vite --port 5178`）。

**生成时间**：2026-12-26 12:10（基线 `ca17911`）→ 最近校验 2026-12-28（基线 `d80eebe`）。覆盖 `90b9e71` → `d80eebe` 共 5 个提交：① 第 12 个小组件「倒数日」正式入库（`DaysWidget.jsx` 125 行 + `daysShared.js` 90 行纯函数 + 懒加载 `DaysModal.jsx` 513 行 + `config/days.js` 35 行 + 2 份 CSS；`defaults.js` 新增 `days` 配置段）；② 双击时钟切换极简模式（`Hero.jsx:49` → `update({ minimal })`，`App.jsx:111` `data-minimal`，`global.css:768-800`）；③ 悬停反馈统一为 `box-shadow` 阴影、移除 `translateY` 位移（`77e8eda` / `c868e7e`），`GroupBar` z-index 25→65；④ 壁纸叠层交叉淡入与 lucide 图标收尾入库。规模：118 文件、`src/` 100 个、CSS 30 个（组件级 27）、小组件 11→12。复用模式仍 23 条（7.2–7.24）。架构文档 1179 行。上一轮 `npm run build` 2026-12-26 实测通过（主 chunk 594.50kB / gzip 204.31kB）；本轮 2026-12-28 复验通过（26.44s，主 chunk 594.94kB / gzip 204.45kB）。已知风险见文档 9.2：`DockWidget.jsx:122` 引用未声明的 `onOpenSettings`（死分支）；只填过月薪的旧用户升级后收入格可能消失（`incomeMode` 兼容推导被 `mergeConfig` 默认值短路，静态阅读结论，未运行验证）。

> 历史版本：`memory/PROJECT_ARCHITECTURE_2026-12-22.md`（2026-12-22）仅作历史记录，以本路径为准。