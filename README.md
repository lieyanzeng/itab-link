# iTab · 新标签页（itab-newtab）

纯前端的**小组件式新标签页 / 起始页**，可作普通网页运行，也可打包为 **Chrome MV3 扩展**接管浏览器新标签页。无后端、无账号、无路由，所有配置只保存在浏览器 localStorage，支持 JSON 导出导入、同步码与 WebDAV 云备份。

基于 React 18 + Vite 5 + antd 5 构建。

![iTab 新标签页主界面](./docs/screenshots/home-dark.png)

## 界面预览

| 主界面（浅色） | 主界面（深色） |
| --- | --- |
| ![浅色主题](./docs/screenshots/home-light.png) | ![深色主题](./docs/screenshots/home-dark.png) |

| 热搜榜弹窗 | 壁纸库 |
| --- | --- |
| ![热搜榜弹窗](./docs/screenshots/hotlist.png) | ![壁纸库](./docs/screenshots/wallpaper.png) |

| 设置抽屉（外观） | 移动端响应式布局 |
| --- | --- |
| ![设置抽屉](./docs/screenshots/settings.png) | ![移动端布局](./docs/screenshots/mobile.png) |

## 功能特性

### 搜索直达
- 内置 7 个搜索引擎：百度、Bing、Google、知乎、B 站、GitHub、淘宝，顶部一键切换
- 支持**自定义搜索引擎**：用 `%s` 作为关键词占位符（如 `https://www.bing.com/search?q=%s`），可增删改、校验、设为默认
- 离线联想词 / 搜索历史

### 小组件看板（13 个小组件）
天气、热搜榜、倒计时（下班 / 节日 / 纪念日等）、倒数日、旧历（农历 / 节气 / 宜忌）、图标 Dock、网页收藏、日历、备忘录、待办事项、快捷操作、世界时钟、加密工具。

- 拖拽排序、右键改尺寸（仅 1x1 / 2x1 / 1x2 / 2x2 / 4x2 五种，1x1 = 图标大小 56px）、显示 / 隐藏
- 每个小组件包在统一卡片外壳中，按尺寸自动裁剪展示内容
- 面板可放置自定义图标卡片（网址 / 文字 / Emoji / 上传图标）
- **热搜榜弹窗**：点击热搜榜卡片打开，含 22 个标签（我的订阅 / 全部 / 综合 / 科技 / 人工智能 / 娱乐 / 社区 / 购物 / 财经 / 大学 / 日报 / 地方门户 / 影视 / 阅读 / 游戏 / 体育 / 产品 / 开发 / 设计 / 应用 / 汽车 / 安全）、榜单搜索、平台侧栏（「我的订阅」可拖拽排序）、管理订阅浮层（81 个平台）、列表 / 宫格视图切换、榜单收起、刷新与最大化，界面跟随页面深色 / 浅色主题；榜单通过公开接口实时拉取（本地缓存 5 分钟，刷新按钮强制更新），接口不可用时自动回退缓存与内置离线示例数据；卡片上的平台胶囊与标题链接仍可直接点击
- **加密工具弹窗**：点击加密工具卡片打开，支持 Base64 / URL 编码与解码、MD2 / MD4 / MD5 摘要，以及结果下载、复制、清除与最大化，界面跟随页面深浅主题
- **待办事项组件与弹窗**：小组件覆盖 1x1 蓝色图标磁贴、2x1 横条、1x2 竖条、2x2 方卡与 4x2 宽卡五种尺寸，4x2 左侧显示未完成计数与快捷新增按钮、右侧可直接勾选完成；点击卡片或加号打开待办弹窗，支持全部待办 / 今天 / 未来七天 / 重要 / 已完成 / 回收站分类、自定义清单（新建 / 重命名 / 删除并移回默认清单）、搜索、智能排序与按到期日 / 创建时间 / 标题排序、列表 / 网格视图、批量编辑、待办详情（标题 / 备注 / 截止日期 / 所属清单 / 重要标记）、回收站恢复与彻底删除，以及清除已完成、清空回收站等整理操作
- **公共到期日选择器（`DueDatePicker`）**：基于 antd `DatePicker` + `TimePicker` 封装，支持表单输入框与纯日历图标两种触发器；弹出面板含年月切换（上一年 / 上一月 / 下一月 / 下一年）、周一开头的日期网格、法定节假日「休」与调休「班」角标、今天 / 选中高亮、可选时间、重复方式（不重复 / 每天 / 周一至周五 / 每周 / 每月 / 每年）与到期提醒（开关 + 当天 HH:mm），底部提供今天 / 明天 / 清除快捷操作；重复待办完成后自动按规则生成下一次待办，到期提醒到点触发应用内通知（浏览器已授权时同时发送系统通知）；数据保存在 `config.todos`，随配置导入导出与云备份迁移，界面跟随深浅主题并适配移动端（小屏日期面板居中显示）

### 多分组看板
- 屏幕右侧边缘悬浮**分组栏**：新增、重命名、换图标、删除分组（至少保留 1 个），新增时可复制当前分组布局
- 每个分组独立保存自己的小组件布局、图标卡片与显隐设置
- 在看板上滚动鼠标滚轮即可切换分组
- 分组侧边栏配置（分组栏底部齿轮 / 设置 → 侧边栏）：左右位置、自动隐藏、记住上次分组、鼠标滚轮滚动分组、透明度、宽度

### 图标文件夹
- 拖拽一个面板图标到另一个图标上松手即可合并为**文件夹**（2×2 迷你图标宫格，默认名「文件夹」）；把图标继续拖到文件夹上可追加进去，文件夹之间拖拽可合并子项
- 文件夹重命名：双击文件夹名称行内改名、右键菜单「重命名」、或点击文件夹在展开面板标题处编辑
- 点击文件夹展开面板，直接打开其中的图标；右键菜单支持打开、重命名、解散文件夹（还原为独立图标）与删除
- 文件夹数据随分组保存在 `boardIcons`（`type: 'folder'` + `children`），随导出 / 导入 / 同步码 / 云端备份一并迁移，加载时自动规整异常数据

### 外观与个性化
- 深色 / 浅色主题，支持**跟随系统**；9 种预设**主题色** + 自定义取色，CSS 与 antd 控件同步生效
- 壁纸：内置渐变、纯色、自定义图片上传（自动压缩到 1920px 宽），支持遮罩与模糊；粘贴 Bing 缩略图链接自动改用高清图
- **壁纸库**（设置 → 外观 →「更换壁纸」；顶栏壁纸按钮与快捷操作「更换壁纸」也可直接打开）：左侧分类栏 + 右侧缩略图网格，点击卡片即刻应用、心形图标收藏、选中卡片显示对勾，支持最大化与深浅主题、移动端侧栏转为顶部横向滚动
  - **必应壁纸**：今日大图（点击即启用「每日自动更新」，跨天自动拉取当天必应图）+ 近 7 天历史壁纸，展示版权文案与 4K 原图下载链接
  - **官方壁纸 / 动态壁纸 / 纯色**：内置渐变、6 款 CSS 流动渐变动态壁纸、6 个预设纯色 + 自定义取色
  - **Wallhaven**：16:9 排行榜公开 API，支持「换一批」翻页（最多 5 页）
  - **Deepin**：来自 `linuxdeepin/deepin-wallpapers` 官方仓库的 16 张开源壁纸
  - **自定义壁纸 / 我的收藏 / 参数设置**：本地上传或在线地址、收藏列表（`config.wallpaper.favorites`）、遮罩与模糊滑杆及恢复默认壁纸
  - 远程壁纸列表在 localStorage（`itab.wallpaper.cache.v1`）缓存 6 小时，接口不可用时回退过期缓存并给出可重试的错误提示
- 时钟字体 / 颜色 / 字号 / 加粗、日期组成等详细开关
- 收藏图标形状（圆角 / 圆形 / 方形）可调，图标默认尺寸 56px
- 极简模式、页脚开关、响应式布局

### 添加图标中心
- 「添加图标」弹窗三页：小组件（重新添加隐藏的小组件）、网址导航（内置分类推荐站点一键添加）、自定义图标

### 数据备份与迁移
- 导出 / 导入 JSON 配置文件
- 生成 `ITAB1-` 同步码，复制到另一台设备即可恢复
- WebDAV 云备份 / 恢复（需支持 CORS 的 WebDAV 服务，如 Alist 等；坚果云等无 CORS 头的服务无法纯浏览器直连）
- 旧版本配置（顶层 `boardIcons` / `layout` / `widgets`）会自动迁移进默认「主页」分组；旧 150px 网格尺寸自动换算为图标单元尺寸（旧 1x1 → 新 2x2，旧 2x2 → 新 4x2），并收敛到 1x1 / 2x1 / 1x2 / 2x2 / 4x2 五种布局

### Chrome 扩展
- Manifest V3，`chrome_url_overrides.newtab` 接管新标签页
- 点击扩展图标可随时打开 iTab 新标签页
- 一键打包并自动校验 manifest、资源文件、图标尺寸、相对路径与 `eval` 禁用

## 技术栈

| 技术 | 说明 |
| --- | --- |
| React 18 | 函数组件 + Hooks，无路由 / 无第三方状态库 |
| antd 5 + @ant-design/icons | 表单、弹窗、抽屉、时间选择等 UI 控件与主题接线 |
| dayjs | 日期格式化与计算（zh-cn） |
| Vite 5 | 开发服务器与构建（`base: './'`，兼容扩展环境） |
| 原生浏览器 API | `fetch`、`matchMedia`、`Intl`、Canvas、CustomEvent 等 |
| Node 标准库 | `scripts/` 打包与图标生成脚本，无第三方依赖 |

## 快速开始

环境要求：Node.js 18+、npm（开发环境实测 Node 22）。

```powershell
npm install
npm run dev       # 开发服务器 http://localhost:5179
npm run dev:5178  # 备用端口开发服务器 http://localhost:5178
npm run build     # 生产构建，产物在 dist/
npm run preview   # 预览构建产物 http://localhost:4173
npm run build:ext # 构建 + 校验 + 打包 Chrome 扩展 → release/itab-newtab-chrome-v{version}.zip
```

其他脚本：

```powershell
node scripts/pack-extension.mjs --skip-build   # 跳过构建，仅校验 dist 并打包
node scripts/build-icons.mjs                   # 重新生成 public/icons/icon{16,32,48,128}.png
```

### 脚本一览

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器（端口 5178，`host: 0.0.0.0`） |
| `npm run build` | 生产构建到 `dist/` |
| `npm run preview` | 预览 `dist/`（端口 4173） |
| `npm run build:ext` | 执行构建、扩展校验并生成发布 zip，版本号取自 `package.json` |

## 安装为 Chrome 扩展

1. 执行 `npm run build` 或 `npm run build:ext`，得到 `dist/` 目录（或解压 `release/` 下的 zip）。
2. 打开 `chrome://extensions`（Edge 为 `edge://extensions`），开启右上角「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择 `dist/` 目录（或解压后的目录）。
4. 新建标签页即进入 iTab；也可点击工具栏中的扩展图标打开。

> `public/manifest.json` 声明了 `http://*/*` 与 `https://*/*` 的主机权限，用于天气请求、站点 favicon 与 WebDAV 备份。修改 `package.json` 的 `version` 时需同步 `public/manifest.json` 的 `version`，打包脚本会校验两者一致。

## 项目结构

```
itab-link/
├─ public/                 # 扩展静态资源：manifest.json、background.js、icons/
├─ scripts/                # build-icons.mjs（生成图标）、pack-extension.mjs（扩展校验与打包）
├─ release/                # 扩展打包产物（zip）
├─ src/
│  ├─ components/          # 页面与共享组件（SettingsDrawer、WallpaperLibrary、WidgetBoard、GroupBar、AddIconDialog 等）
│  │  └─ widgets/          # 13 个小组件（Weather / HotList / Countdown / Days / Almanac / Dock / Bookmarks / Calendar / Memo / Todo / QuickActions / WorldClock / CryptoTools）
│  ├─ config/              # defaults.js 默认配置、wallpapers.js 动态壁纸与 Deepin 壁纸清单、widgets.js 小组件注册表与尺寸预设、icons.js、sites.js 推荐站点目录
│  ├─ services/            # weather.js（Open-Meteo 天气）、almanac.js（农历 / 节气 / 黄历纯计算）、hotList.js（热搜榜）、wallpapers.js（必应 / Wallhaven 壁纸）
│  ├─ store/               # ConfigContext.jsx 全局配置 Context（加载 / 迁移 / 持久化）
│  ├─ styles/              # global.css、widgets.css
│  ├─ utils/               # sync（导入导出 / 同步码 / WebDAV）、groups（分组）、folders（图标文件夹）、theme（主题色 / 跟随系统）、searchEngines、widgetSize、format、image、events
│  ├─ App.jsx              # 页面骨架、主题与主题色接线
│  └─ main.jsx             # 入口
├─ index.html
├─ vite.config.js
└─ package.json
```

## 数据存储与隐私

- 所有配置（布局、小组件设置、书签、壁纸、备忘录、待办事项、分组等）保存在当前浏览器的 localStorage，键名 `itab.newtab.config.v1`，不会上传到任何服务器。
- 外部请求仅发生在：天气（Open-Meteo，公共免费接口，无密钥）、热搜榜（今日热榜公开接口 `api.codelife.cc` 与平台图标 CDN `files.itab.link`）、壁纸库（必应壁纸 `bing.biturl.top`（失败回退 `api.codelife.cc`）、Wallhaven `wallhaven.cc`、Deepin 壁纸 `cdn.jsdelivr.net` 与缩略图裁剪 `images.weserv.nl`）、站点图标（Google s2 favicon）、以及你主动配置的 WebDAV 服务。
- 壁纸库的远程列表缓存在 localStorage 键 `itab.wallpaper.cache.v1`（有效期 6 小时）；收藏的壁纸（仅保存远程地址 / 内置预设 / 颜色，不保存本地图片数据）记录在配置 `wallpaper.favorites`；「必应每日壁纸」在配置中记录当天日期 `wallpaper.bingDate`，跨天后启动时自动拉取当天壁纸。
- 热搜榜通过公开接口实时拉取 81 个平台的榜单（平台目录 `/api/top/category`、榜单 `/api/top/list`），本地缓存 5 分钟、点击刷新强制更新；接口不可用或离线时回退到过期缓存与内置离线示例数据。弹窗中的订阅平台与顺序保存在本地配置 `hotList.subscriptions`（旧版平台 key 自动迁移为接口平台 id）。
- JSON 导出与同步码会自动剥离壁纸条目与 WebDAV 密码；云端备份文件保留在你自己配置的 WebDAV 目录（`itab/itab-config.json`）。
- 大图（壁纸、自定义图标、倒计时背景）以 dataURL 形式存于 localStorage，接近容量上限时会提示「本地存储空间不足」，建议压缩图片或导出备份。

## 开发说明

- 本项目目前**没有** ESLint / Prettier 配置与自动化测试；改动后请至少执行 `npm run build` 并手动回归主要功能。
- 代码风格约定：2 空格缩进、单引号、无分号、LF 换行；注释与 UI 文案使用中文；组件文件 PascalCase 且默认导出 `export default function Xxx`。
- 新增小组件需同时登记三处：`src/components/widgets/XxxWidget.jsx`（套 `Widget` 外壳并实现 `xxxPlan(size)`）、`src/config/widgets.js` 的 `WIDGETS`、`src/components/WidgetBoard.jsx` 的 `NODES`。
- 架构约定、复用模式与风险清单见本地工作记忆 `.workbuddy/memory/PROJECT_ARCHITECTURE.md`（`.workbuddy/` 不入库，仅在本机生效）。

## 开源协议

暂无 License 文件。