# 项目扫描摘要（自动生成）

- 项目根目录：`D:\project\person\itab-link`
- 项目名：`itab-newtab`
- 扫描时间：2026-12-24 16:13:17
- 文件总数：79（忽略依赖缓存与构建产物）
- 识别出的项目类型：Node / Web Frontend

## 1. 语言分布

| 语言 | 文件数 | 代码行数 |
| --- | ---: | ---: |
| JavaScript | 48 | 10245 |
| CSS | 21 | 10553 |
| Markdown | 4 | 0 |
| JSON | 4 | 0 |
| HTML | 1 | 17 |

## 2. 依赖清单与技术栈

### `package.json` · Node
- 元信息：name=itab-newtab；version=1.0.0
- 生产依赖（5）：@ant-design/icons@^5.5.2、antd@^5.22.5、dayjs@^1.11.13、react@^18.3.1、react-dom@^18.3.1
- 开发依赖（2）：@vitejs/plugin-react、vite
- 脚本入口：dev、build、build:ext、preview

## 3. 目录结构

```
itab-link/
|
|-- memory/
|   |-- scan/
|   |   |-- scan_result.json
|   |   `-- scan_summary.md
|   |-- MEMORY.md
|   `-- PROJECT_ARCHITECTURE.md
|-- public/
|   |-- icons/
|   |-- background.js
|   `-- manifest.json
|-- release/
|-- scripts/
|   |-- build-icons.mjs
|   `-- pack-extension.mjs
|-- src/
|   |-- components/
|   |   |-- AddIconDialog.jsx
|   |   |-- Background.jsx
|   |   |-- BookmarkIcon.jsx
|   |   |-- DateDetailModal.jsx
|   |   |-- GroupBar.jsx
|   |   |-- GroupSidebarSettings.jsx
|   |   |-- Hero.jsx
|   |   `-- IconColorsRow.jsx
|   |-- config/
|   |   |-- defaults.js
|   |   |-- icons.js
|   |   |-- sites.js
|   |   `-- widgets.js
|   |-- services/
|   |   |-- almanac.js
|   |   `-- weather.js
|   |-- store/
|   |   `-- ConfigContext.jsx
|   |-- styles/
|   |   |-- AddIconDialog.css
|   |   |-- AlmanacWidget.css
|   |   |-- BookmarkIcon.css
|   |   |-- BookmarksWidget.css
|   |   |-- CalendarWidget.css
|   |   |-- CountdownWidget.css
|   |   |-- DateDetailModal.css
|   |   `-- DockWidget.css
|   |-- utils/
|   |   |-- events.js
|   |   |-- format.js
|   |   |-- groups.js
|   |   |-- image.js
|   |   |-- searchEngines.js
|   |   |-- sync.js
|   |   |-- theme.js
|   |   `-- widgetSize.js
|   |-- App.jsx
|   `-- main.jsx
|-- .gitignore
|-- README.md
|-- index.html
|-- package-lock.json
|-- package.json
`-- vite.config.js
```

| 顶层目录 | 文件数 | 代码文件数 |
| --- | ---: | ---: |
| src/ | 65 | 65 |
| memory/ | 4 | 0 |
| scripts/ | 2 | 2 |
| public/ | 2 | 1 |

## 4. 入口文件

- `index.html`（17 行）— conventional entry file name
- `src/App.jsx`（94 行）— conventional entry file name

## 5. 工程化与基础设施

| 文件 | 用途 |
| --- | --- |
| `vite.config.js` | 前端构建 |
| `README.md` | 文档 |
| `.gitignore` | 版本控制 |

## 6. 代码风格指纹（抽样）

- 抽样文件：48 个，代码行 9505
- 缩进：**4 空格**（Tab 0 / 2空格 2321 / 4空格 3400）
- 引号：**单引号**（单 6340 / 双 2359）
- 语句分号密度：0.0（每行平均分号数）
- 换行符：**LF**
- 文件命名：**PascalCase**（{"PascalCase": 29, "camelCase": 16, "kebab-case": 2, "other": 1}）
- 长行(>120字符)：57；行尾空格：0
- 注释标记：{"// 行注释": 19}

## 7. 设计模式信号（候选，需智能体确认）

| 模式信号 | 命中次数 | 涉及文件 | 样例位置 |
| --- | ---: | ---: | --- |
| Factory | 37 | 12 | src/main.jsx:9；src/utils/sync.js:23 |
| Async / Concurrency | 37 | 10 | src/utils/sync.js:94；src/utils/sync.js:126 |
| Observer / Listener | 29 | 6 | src/utils/theme.js:19；src/utils/theme.js:20 |
| Module / Facade Export | 29 | 29 | src/App.jsx:17；vite.config.js:5 |
| Error Handling Convention | 20 | 4 | src/store/ConfigContext.jsx:155；src/store/ConfigContext.jsx:155 |
| State Management | 2 | 1 | src/store/ConfigContext.jsx:189；src/store/ConfigContext.jsx:189 |
| Event Bus / Pub-Sub | 2 | 2 | src/utils/events.js:7；src/components/widgets/DockWidget.jsx:60 |
| Plugin / Extension | 2 | 1 | vite.config.js:3；vite.config.js:8 |
| Command | 1 | 1 | src/utils/sync.js:103 |

## 8. 框架 / 技术栈信号

- **React**（143 次）: src/App.jsx:1；src/App.jsx:19；src/App.jsx:20
- **State Persistence (localStorage/etc.)**（5 次）: src/utils/sync.js:207；src/utils/image.js:38；src/store/ConfigContext.jsx:141

## 9. 显著特点（自动归纳）

- `monolith-single-file` 存在超大单文件（>=1500 行），可能承载完整应用逻辑 → src/styles/CountdownWidget.css(1580行)
- `no-tests-detected` 未检测到单元测试文件与测试框架依赖，后续变更缺乏自动回归保护
- `no-ci` 未检测到 CI/CD 配置
- `un-enforced-style` 缺少 Lint/格式化配置，代码风格依赖人工约定（记忆文档需明确固化）
- `polyglot` 涉及 3 种编程语言：JavaScript、CSS、HTML
