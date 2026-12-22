# 扫描摘要

- 根目录: `D:\project\person\itab-link`
- 生成时间: 2026-12-22T03:55:31.659Z
- 工程类型: **Node / JavaScript 工程**
- 文件总数: 30

## 语言分布

| 语言 | 文件数 | 代码行 |
| --- | ---: | ---: |
| JSON | 2 | 2785 |
| JavaScript | 24 | 2105 |
| CSS | 2 | 1808 |
| HTML | 1 | 17 |
| (无扩展名) | 1 | 0 |

## 依赖清单

**npm (7):** `@ant-design/icons`, `antd`, `dayjs`, `react`, `react-dom`, `@vitejs/plugin-react`, `vite`

**npm scripts:** `dev`, `build`, `preview`

## 框架信号

- React — package.json:react (high)
- Vite — package.json:vite (high)

## 候选入口

- 未识别到入口文件

## 代码风格指纹

- 缩进: 2-space (占比 0.58)
- 引号: 单引号 (占比 0.64)
- 分号: never-or-rarely
- 换行: LF
- 行宽: p50=30 p90=77 max=175
- 文件命名: PascalCase (占比 0.7)
- 变量命名: camelCase (占比 0.91)

## 工程化信号

- ❌ 测试目录
- ❌ CI 配置目录
- ❌ lint/format 配置
- ❌ git hooks / 提交前检查
- ❌ 容器化配置
- ❌ Makefile
- ❌ 环境变量样例
- ❌ 文档目录/文档

## 模式信号候选 (仅为线索, 必须打开代码确认)

- **Factory** — createXxx / XxxFactory 命名或调用
  - src/main.jsx :: createRoot
- **MVC** — controller/model/view 分层命名 [弱信号, 易误报]
  - src/services/weather.js :: controller

## 目录树

```
memory/
  scan/
src/
  components/
    widgets/
    Background.jsx
    Hero.jsx
    SearchBar.jsx
    SettingsDrawer.jsx
    TopBar.jsx
    WeatherIcon.jsx
    Widget.jsx
    WidgetBoard.jsx
  config/
    defaults.js
  services/
    weather.js
  store/
    ConfigContext.jsx
  styles/
    global.css
    widgets.css
  utils/
    format.js
    image.js
    sync.js
  App.jsx
  main.jsx
index.html
package-lock.json
package.json
vite.config.js
```

---
> 本文件是**客观事实**, 不是架构结论。技术栈角色、模块边界、风格约定、复用模式必须由阅读源码后判断。