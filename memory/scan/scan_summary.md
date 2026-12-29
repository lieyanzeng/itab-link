# 项目扫描摘要 — itab-newtab

- 扫描时间：2026-12-29T13:09:42+08:00
- 项目根目录：`D:/project/person/itab-link`
- 项目类型：Node/Web
- Monorepo：否
- 文件统计：共扫描 141 个文件，其中文本/源码 128 个；达到 --max-files 上限：否
- 包管理器线索：npm
- 锁文件：package-lock.json

## 1. 技术栈与依赖线索

**语言分布（代码语言，按行数）**

| 语言 | 文件数 | 总行数 | 估算代码行 |
| --- | ---: | ---: | ---: |
| JavaScript | 85 | 21,126 | 18,696 |

其他文本（标记/配置/文档）：CSS 34 个、Markdown 6 个、JSON 2 个、HTML 1 个

**框架/库信号（来自依赖清单与文件特征）**

- UI 组件库：Ant Design（`package.json (antd)`）
- 前端框架：React（`package.json (react)`）
- 构建工具：Vite（`package.json (vite)`）

**依赖清单**

- `package.json` [npm] name=itab-newtab，version=1.0.0，deps=5，devDeps=2（如：antd, dayjs, lucide-react, react, react-dom）
  - scripts: build, build:ext, dev, dev:5178, preview

**工程配置**

- 构建/工作区：`vite.config.js`
- 文档：`README.md`
- 版本/钩子：`.gitignore`

## 2. 目录结构（深度 3）

```
itab-link/  (141 个文件)
  .workbuddy/  (1)
    memory/  (1)
  .workbuddy-ai/  (1)
    memory/  (1)
  docs/  (6)
    screenshots/  (6)
  memory/  (3)
    MEMORY.md
    PROJECT_ARCHITECTURE.md
    PROJECT_ARCHITECTURE_2026-12-22.md
  public/  (6)
    icons/  (4)
    background.js
    manifest.json
  release/  (1)
    itab-newtab-chrome-v1.0.0.zip
  scripts/  (2)
    build-icons.mjs
    pack-extension.mjs
  src/  (115)
    components/  (50)
      widgets/  (21)
    config/  (10)
    services/  (5)
    store/  (1)
    styles/  (34)
    utils/  (13)
    App.jsx
    main.jsx
  .gitignore
  index.html
  package-lock.json
  package.json
  README.md
  vite.config.js
```

## 3. 入口与主流程候选（entries，按行数降序）

| 文件 | 行数 | 类型 | 依据 |
| --- | ---: | --- | --- |
| `src/components/widgets/TodoModal.jsx` | 1538 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/SettingsDrawer.jsx` | 1375 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/WidgetBoard.jsx` | 1286 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/DateDetailModal.jsx` | 978 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/widgets/CountdownSettingsModal.jsx` | 901 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/AddIconDialog.jsx` | 806 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/WallpaperLibrary.jsx` | 712 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/HotListModal.jsx` | 660 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/WeatherDetailModal.jsx` | 660 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/widgets/DaysModal.jsx` | 513 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/components/widgets/WeatherWidget.jsx` | 512 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/services/almanac.js` | 496 | main-flow-candidate | 代码行数靠前的非测试源码文件（主流程候选） |
| `src/App.jsx` | 158 | entry | 常见入口文件名模式 |
| `src/main.jsx` | 15 | entry | 常见入口文件名模式 |

> 精读时按 `lines` 从大到小选择入口与主流程文件。

## 4. 代码风格指纹（脚本启发式，需精读确认）

- 统计范围：缩进/换行/行宽基于 85 个源码文件；引号/分号/命名/模式基于 85 个等距抽样非测试文件
- 缩进：**2 spaces**（空格行 100.0% / Tab 行 0.0%；宽度投票 {'2': 85, '4': 0, 'tab_files': 0}；样本：vite.config.js, public/background.js, scripts/build-icons.mjs）
- 引号：**single**（单引号 64.7% / 双引号 35.3%；样本：vite.config.js, public/background.js, scripts/build-icons.mjs）
- 分号：**no-semicolon**（带分号行占比 0.0%；样本：vite.config.js, public/background.js, scripts/build-icons.mjs）
- 换行：**CRLF**（LF 0.0% / CRLF 100.0%；CRLF 样本：vite.config.js, public/background.js, scripts/build-icons.mjs）
- 行宽：平均 37.2 / P95 90 / 最大 510；超过 100 字符行占 2.9%，超过 120 字符行占 0.8%
- 文件名：**PascalCase**（PascalCase 49, lowercase 25, camelCase 9, kebab-case 2；样本：src/App.jsx, src/components/AboutSection.jsx, src/components/AddIconDialog.jsx, src/components/Background.jsx, src/components/BookmarkFormDialog.jsx）
- 类/类型名：**CONSTANT_CASE**（CONSTANT_CASE 3；样本：src/utils/assets.js: URL, src/utils/assets.js: URL, src/utils/useAssetUrl.js: URL）
- 函数名：**camelCase**（camelCase 591, PascalCase 78, lowercase 53, CONSTANT_CASE 2；样本：scripts/build-icons.mjs: insideRoundRect, scripts/build-icons.mjs: encodePng, scripts/pack-extension.mjs: buildZip, src/components/AboutSection.jsx: showInfo, src/components/AboutSection.jsx: showCommunity）

## 5. 模式信号候选（pattern_signals，命中数仅为线索）

| 模式 | 命中数 | 样例位置（file:line） | 说明 |
| --- | ---: | --- | --- |
| observer-events（观察者/事件） | 29 | src/components/DateDetailModal.jsx:183, src/components/DueDatePicker.jsx:124, src/components/FolderPanel.jsx:36 | 事件注册与派发、订阅/监听机制；需确认是否存在统一事件总线或领域事件解耦 |
| layered-naming（分层命名（Controller/Service/Model/View）） | 26 | src/components/DateDetailModal.jsx:366, src/components/widgets/CountdownSettingsModal.jsx:46, src/components/widgets/CountdownWidget.jsx:8 | 控制器/服务/模型分层命名线索；需核实目录与依赖方向是否真的分层 |
| factory（工厂/创建封装） | 9 | src/components/widgets/MemoWidget.jsx:211, src/config/defaults.js:279, src/utils/assets.js:54 | 类名/函数名含 Factory 或 create*；需确认是否真正封装了对象创建决策（而非命名巧合） |
| hooks-composables（Hooks/Composables） | 5 | src/store/ConfigContext.jsx:429, src/utils/lazy.js:4, src/utils/spotlight.js:11 | 以 use* 命名的可复用逻辑单元；需确认命名与目录约定 |
| config-loader（配置加载） | 4 | src/components/SettingsDrawer.jsx:195, src/components/widgets/QuickActionsWidget.jsx:46, src/store/ConfigContext.jsx:326 | 配置读取封装；需确认配置来源与默认值约定 |

> 注意：正则命中不等于模式存在。必须打开样例位置确认“定义完整、多处一致使用、职责真实”，误报应剔除；详见 `references/analysis-checklist.md` 的误报排除表。

## 6. 显著特点与扫描提示

- 未发现测试文件：改动缺少回归保护，应作为风险项写入记忆文档
- 未发现 Lint/格式化配置：风格约定需从现有代码抽样归纳，文档中应注明为观察约定
- 未发现 CI 配置
- 未发现容器/部署配置
- 测试线索：测试文件 0 个；测试目录：无；测试框架线索：无
- 已跳过常见依赖/构建/缓存目录（node_modules、.git、dist、build、target、vendor 等）及 lock/压缩产物文件
- 语言行数为按扩展名归类的物理行数；code_lines 为启发式估算（去空行与整行注释）
- style 为启发式统计，必须结合精读确认；samples 仅为代表性证据文件
- pattern_signals 是正则候选命中，不等于模式存在，必须打开 samples 指向的位置核实

## 7. 机器可读结果

- 同目录 `scan_result.json`：完整结构化事实（全部语言统计、依赖清单、entries、style、pattern_signals 等）
