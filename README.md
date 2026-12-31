# iTab · 新标签页（itab-newtab）

简体中文 | [English](./README.en.md)

纯前端的**小组件式新标签页 / 起始页**，可作普通网页运行，也可打包为 **Chrome MV3 扩展**接管浏览器新标签页。无后端、无账号、无路由：配置保存在浏览器 localStorage，上传的图片存放在 IndexedDB；支持 JSON 导出导入、`ITAB1-` 同步码与 WebDAV 云备份。

> **Chrome 扩展下载**：安装包位于 [`release/itab-newtab-chrome-v1.0.0.zip`](./release/itab-newtab-chrome-v1.0.0.zip)，点击即可下载；解压后在 `chrome://extensions` 加载，详见下方「安装为 Chrome 扩展」。

基于 React 18 + Vite 5 + antd 5 + lucide-react 构建。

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
- 联想面板：本地搜索历史（最多 12 条）与离线热词兜底，支持方向键选择、回车搜索；直接输入网址（如 `github.com`）会直达目标站点
- 搜索栏外观可调：显示 / 隐藏、高度、圆角、透明度，以及是否记录搜索历史

### 小组件看板（13 个小组件）

天气、热搜榜、倒计时（下班 / 节日 / 纪念日等）、倒数日、旧历（农历 / 节气 / 宜忌）、图标 Dock、网页收藏、日历、备忘录、待办事项、快捷操作、世界时钟、加密工具。

- 拖拽排序、右键改尺寸（仅 1x1 / 2x1 / 1x2 / 2x2 / 4x2 五种：1x1 与图标等大 56px，2x1 = 142×56 横条，1x2 = 56×142 竖条，2x2 = 142×142 方卡，4x2 = 314×142 宽卡）、显示 / 隐藏
- 每个小组件包在统一卡片外壳（`Widget`）中，按尺寸自动裁剪展示内容，尺寸切换带形变动画
- 面板可放置自定义图标卡片（网址 / 文字 / Emoji / 上传图标）
- 统一玻璃态材质与设计 token：各尺寸卡片按布局展示对应内容；指针悬停时卡片描边带跟随高光（触屏与「减少动态效果」环境自动关闭）

#### 天气

- 多城市管理：搜索城市、定位当前城市，卡片内快速切换；展示实时天气、最高 / 最低温、空气质量 AQI 与未来 6 天预报
- 点击卡片打开**天气详情弹窗**：城市列表侧栏、逐小时趋势折线（天气状况 / 降水量 / 风速三种模式切换）、湿度 / 气压 / 降水 / 日出 / 日落指标、AQI 等级与建议、日历式多日列表，支持最大化与刷新

#### 热搜榜

- 点击热搜榜卡片打开**热搜榜弹窗**：含 22 个标签（我的订阅 / 全部 / 综合 / 科技 / 人工智能 / 娱乐 / 社区 / 购物 / 财经 / 大学 / 日报 / 地方门户 / 影视 / 阅读 / 游戏 / 体育 / 产品 / 开发 / 设计 / 应用 / 汽车 / 安全）、榜单搜索、平台侧栏（「我的订阅」可拖拽排序）、管理订阅浮层（81 个平台）、列表 / 宫格视图切换、榜单收起、刷新与最大化，界面跟随页面深色 / 浅色主题
- 榜单通过公开接口实时拉取（本地缓存 5 分钟，刷新按钮强制更新），接口不可用时自动回退缓存与内置离线示例数据；卡片上的平台胶囊与标题链接仍可直接点击

#### 倒计时

- 支持下班倒计时、发薪日、周五、节气与今日收入等数据格，可自定义上下班时间、工作日、午休时段扣除、发薪日与收入方式（日薪 / 月薪）
- 外观设置：多种渐变 / 图片预设背景、自定义背景色与本地图片上传、蒙版强度、字体与字体颜色、卡片显示项开关
- 内置「元气猫 / 加油鸟」吉祥物形象，可随卡片尺寸自适应展示

#### 倒数日

- 纪念日、节日与目标倒计时，支持分类筛选（纪念日 / 节日 / 生活 / 工作 / 目标 / 其他）、重复方式（不重复 / 每年 / 每月 / 每周）、置顶与独立展示，支持新建 / 编辑 / 删除；点击卡片打开弹窗管理，详情可按日 / 周 / 月 / 年查看

#### 旧历

- 公历日期、周次与农历日期展示；4x2 布局含红色年月横幅、大日期、周次与农历

#### 日历与日期详情弹窗

- 日历小组件覆盖 1x1 ~ 4x2 五种尺寸，含 2x1 月历横条视图与 4x2 完整月历
- 点击日历打开**日期详情弹窗**：月历（周一开头，法定节假日「休」与调休「班」角标、农历 / 节气小字）、当日详情（公历 / 农历 / 干支 / 生肖 / 节气 / 节日 / 周次与周数）、**黄历**（建除十二值神、宜忌、节气三候、月相）、当日待办（联动待办事项模块，可直接新增 / 勾选）
- 工具视图：日期差计算（日期差 / 日期加减）、工作日计算（工作日间隔与工作日推算，基于节假日表）、节日大全（按年份与公历 / 农历 / 节气类型筛选）
- 「显示待办 / 节假日 / 农历」偏好写入配置持久化

#### 待办事项组件与弹窗

- 小组件覆盖 1x1 蓝色图标磁贴、2x1 横条、1x2 竖条、2x2 方卡与 4x2 宽卡五种尺寸，4x2 左侧显示未完成计数与快捷新增按钮、右侧可直接勾选完成
- 点击卡片或加号打开待办弹窗：全部待办 / 今天 / 未来七天 / 重要 / 已完成 / 回收站分类、自定义清单（新建 / 重命名 / 删除并移回默认清单）、搜索、智能排序与按到期日 / 创建时间 / 标题排序、列表 / 网格视图、批量编辑、待办详情（标题 / 备注 / 截止日期 / 所属清单 / 重要标记）、回收站恢复与彻底删除，以及清除已完成、清空回收站等整理操作
- 待办支持截止日期时间、重复方式（不重复 / 每天 / 周一至周五 / 每周 / 每月 / 每年）与到期提醒（当天 HH:mm）；重复待办完成后自动按规则生成下一次待办
- 到期提醒由全局监听组件每 30 秒检查：到点触发应用内通知，浏览器已授权时同时发送系统通知，已提醒条目不会重复提醒

#### 公共到期日选择器（`DueDatePicker`）

- 基于 antd `DatePicker` + `TimePicker` 封装，支持表单输入框与纯日历图标两种触发器
- 弹出面板含年月切换（上一年 / 上一月 / 下一月 / 下一年）、周一开头的日期网格、法定节假日「休」与调休「班」角标、今天 / 选中高亮、可选时间、重复方式与到期提醒（开关 + 当天 HH:mm），底部提供今天 / 明天 / 清除快捷操作
- 仅设置时间未选日期时自动以今天为到期日；清除日期时同步复位重复与提醒
- 数据保存在 `config.todos`，随配置导入导出与云备份迁移；界面跟随深浅主题并适配移动端（小屏日期面板居中显示）

#### 加密工具

- 点击加密工具卡片打开工具风格弹窗：支持 Base64（UTF-8，兼容省略补位与 URL 安全字符）/ URL 编码与解码，以及 MD2 / MD4 / MD5 摘要（按 RFC 1319 / 1320 / 1321 纯 JS 实现）
- 支持结果下载为 txt、复制、清除与最大化，输入错误给出明确提示，界面跟随页面深浅主题

#### 其他小组件

- **图标 Dock**：书签分类文件夹、固定站点与云端图标，支持在卡片内直接打开与管理
- **网页收藏**：收藏常用网站，支持自定义图标（网址图标 / 文字 / Emoji / 上传图片）与分类管理
- **备忘录**：随手记录灵感与待办，支持搜索、新建、编辑（自动保存）、删除与双栏 / 列表视图
- **快捷操作**：极简模式、更换壁纸、导出配置、导入配置
- **世界时钟**：北京 / 纽约 / 伦敦 / 东京四座城市时区实时对照

### 多分组看板

- 屏幕右侧边缘悬浮**分组栏**：新增、重命名、换图标、删除分组（至少保留 1 个），新增时可复制当前分组布局
- 每个分组独立保存自己的小组件布局、图标卡片与显隐设置
- 在看板上滚动鼠标滚轮即可切换分组
- 分组侧边栏配置（设置 → 侧边栏）：左右位置、自动隐藏、记住上次分组、鼠标滚轮滚动分组、透明度、宽度

### 图标文件夹

- 拖拽一个面板图标到另一个图标上松手即可合并为**文件夹**（2×2 迷你图标宫格，默认名「文件夹」）；把图标继续拖到文件夹上可追加进去，文件夹之间拖拽可合并子项
- 文件夹重命名：双击文件夹名称行内改名、右键菜单「重命名」、或点击文件夹在展开面板标题处编辑
- 点击文件夹展开面板，直接打开其中的图标；右键菜单支持打开、重命名、解散文件夹（还原为独立图标）与删除
- 文件夹数据随分组保存在 `boardIcons`（`type: 'folder'` + `children`），随导出 / 导入 / 同步码 / 云端备份一并迁移，加载时自动规整异常数据

### 外观与个性化

- 深色 / 浅色主题，支持**跟随系统**；9 种预设**主题色** + 自定义取色，CSS 与 antd 控件同步生效；右上角操作栏可一键切换主题，支持自动隐藏（仅鼠标触碰右上角时浮现）
- 壁纸：内置渐变、纯色、自定义图片上传（Canvas 压缩：最长边 1920×1200 等比缩放，优先 WebP、回退 JPEG/PNG，目标 700KB 以内）、遮罩与模糊；粘贴 Bing 缩略图链接自动按屏幕分辨率改用高清图；壁纸切换带交叉淡入过渡
- **壁纸库**（设置 → 外观 →「更换壁纸」；顶栏壁纸按钮与快捷操作「更换壁纸」也可直接打开）：左侧分类栏 + 右侧缩略图网格，点击卡片即刻应用、心形图标收藏、选中卡片显示对勾，支持最大化与深浅主题、移动端侧栏转为顶部横向滚动
  - **必应壁纸**：今日大图（点击即启用「每日自动更新」，跨天自动拉取当天必应图）+ 近 7 天历史壁纸，展示版权文案与 4K 原图下载链接
  - **官方壁纸 / 动态壁纸 / 纯色**：内置渐变、6 款 CSS 流动渐变动态壁纸、6 个预设纯色 + 自定义取色
  - **Wallhaven**：16:9 排行榜公开 API，支持「换一批」翻页（最多 5 页循环）
  - **Deepin**：来自 `linuxdeepin/deepin-wallpapers` 官方仓库的 16 张开源壁纸
  - **自定义壁纸 / 我的收藏 / 参数设置**：本地上传或在线地址、收藏列表（`config.wallpaper.favorites`）、遮罩与模糊滑杆及恢复默认壁纸
  - 远程壁纸列表在 localStorage（`itab.wallpaper.cache.v1`）缓存 6 小时，接口不可用时回退过期缓存并给出可重试的错误提示
- 时钟：日期组成（月日 / 周 / 农历）、24 小时制、秒数、字号、字体、颜色、加粗等详细开关
- 图标外观（设置 → 图标）：形状（默认 / 圆形 / 方形）、大小、圆角、不透明度、间距（横纵同步，关闭同步后纵向沿用默认间距）、名称显示 / 字号 / 颜色与布局最大宽度，支持重置图标布局
- 极简模式、页脚开关、响应式布局（移动端自动适配卡片、弹窗与侧栏）

### 设置中心

设置抽屉采用自定义侧边导航，共 7 个分组：

| 分组 | 内容 |
| --- | --- |
| 外观 | 深浅色 / 跟随系统、主题色、壁纸预览与壁纸库入口、收藏图标形状 |
| 图标 | 图标形状、大小、圆角、不透明度、间距、名称样式、布局最大宽度、重置布局 |
| 时间 | 日期组成、24 小时制、秒数、字号、字体、颜色、加粗 |
| 搜索栏 | 显示开关、高度、圆角、透明度、默认引擎、搜索引擎管理、搜索历史开关与清空 |
| 侧边栏 | 分组侧边栏位置、自动隐藏、记住上次分组、滚轮切换分组、透明度、宽度 |
| 同步 | 导出 / 导入配置文件、生成 / 应用同步码、WebDAV 备份与恢复、配置占用估算、恢复默认设置 |
| 关于 | 版本号、问题反馈入口、社区入口、隐私政策、免责声明、特别鸣谢 |

### 添加图标中心

- 「添加图标」弹窗三页：小组件（按分类重新添加隐藏的小组件，支持搜索）、网址导航（内置分类推荐站点一键添加）、自定义图标

### 数据备份与迁移

- 导出 / 导入 JSON 配置文件（导出前自动把 IndexedDB 图片引用还原为 data URL）
- 生成 `ITAB1-` 同步码，复制到另一台设备即可恢复
- WebDAV 云备份 / 恢复（需支持 CORS 的 WebDAV 服务，如 Alist 等；坚果云等无 CORS 头的服务无法纯浏览器直连），支持测试连接与恢复前确认
- 旧版本配置自动迁移：顶层 `boardIcons` / `layout` / `widgets` 迁入默认「主页」分组；旧 150px 网格尺寸换算为图标单元尺寸（旧 1x1 → 新 2x2，旧 2x2 → 新 4x2）并收敛到 1x1 / 2x1 / 1x2 / 2x2 / 4x2；旧内联 data URL 图片迁移至 IndexedDB 引用；热搜旧版订阅 key 自动迁移为接口平台 id

### Chrome 扩展

- Manifest V3，`chrome_url_overrides.newtab` 接管新标签页
- 点击扩展图标可随时打开 iTab 新标签页
- 声明 `geolocation` 权限用于天气定位；声明 `http://*/*` 与 `https://*/*` 主机权限用于天气、热搜、壁纸、站点 favicon 与 WebDAV 请求
- 一键打包并自动校验 manifest 版本、引用资源、PNG 图标尺寸、相对路径与 `eval` / `new Function` 禁用（MV3 CSP）

## 技术栈

| 技术 | 说明 |
| --- | --- |
| React 18 | 函数组件 + Hooks，无路由 / 无第三方状态库 |
| antd 5 | 表单、弹窗、抽屉、时间选择等 UI 控件与主题接线 |
| lucide-react | 全站图标库 |
| dayjs | 日期格式化与计算（zh-cn） |
| Vite 5 | 开发服务器与构建（`base: './'`，兼容扩展环境；vendor 拆包与路由级懒加载） |
| 原生浏览器 API | `fetch`、`matchMedia`、`Intl`、Canvas、IndexedDB、CustomEvent 等 |
| 原生 CSS | 设计 token / CSS 变量、玻璃态材质与逐组件样式（`src/styles/`） |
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
| `npm run dev` | 启动 Vite 开发服务器（端口 5179，`host: 0.0.0.0`，端口被占用时直接报错） |
| `npm run dev:5178` | 以 5178 端口启动开发服务器（备用端口，非严格占用） |
| `npm run build` | 生产构建到 `dist/` |
| `npm run preview` | 预览 `dist/`（端口 4173） |
| `npm run build:ext` | 执行构建、扩展校验并生成发布 zip，版本号取自 `package.json` |

## 安装为 Chrome 扩展

1. 直接下载 [`release/itab-newtab-chrome-v1.0.0.zip`](./release/itab-newtab-chrome-v1.0.0.zip) 并解压；或执行 `npm run build` / `npm run build:ext` 自行构建，得到 `dist/` 目录。
2. 打开 `chrome://extensions`（Edge 为 `edge://extensions`），开启右上角「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择 `dist/` 目录（或解压后的目录）。
4. 新建标签页即进入 iTab；也可点击工具栏中的扩展图标打开。

> `public/manifest.json` 声明了 `geolocation` 权限与 `http://*/*`、`https://*/*` 主机权限，用于天气定位、天气请求、热搜 / 壁纸接口、站点 favicon 与 WebDAV 备份。修改 `package.json` 的 `version` 时需同步 `public/manifest.json` 的 `version`，打包脚本会校验两者一致。

## 项目结构

```
itab-link/
├─ public/                   # 扩展静态资源：manifest.json、background.js、icons/
├─ scripts/                  # build-icons.mjs（生成图标）、pack-extension.mjs（扩展校验与打包）
├─ docs/screenshots/         # README 预览截图
├─ release/                  # 扩展打包产物（zip）
├─ src/
│  ├─ components/            # 页面与共享组件（SettingsDrawer、WallpaperLibrary、WidgetBoard、GroupBar、AddIconDialog、DueDatePicker、DateDetailModal、WeatherDetailModal、HotListModal、CryptoToolModal、FolderPanel、AboutSection、TodoReminderWatcher 等）
│  │  └─ widgets/            # 13 个小组件及弹窗 / 共享逻辑（Weather / HotList / Countdown / Days / Almanac / Dock / Bookmarks / Calendar / Memo / Todo / QuickActions / WorldClock / CryptoTools）
│  ├─ config/                # defaults.js 默认配置、widgets.js 小组件注册表与尺寸预设、wallpapers.js、countdownBackgrounds.js、hotCatalog.js、holidays.js、todos.js、days.js、icons.js、sites.js
│  ├─ services/              # weather.js（Open-Meteo 天气 / 空气质量 / 地理编码）、almanac.js（农历 / 节气 / 黄历纯计算）、hotList.js、wallpapers.js、crypto.js
│  ├─ store/                 # ConfigContext.jsx 全局配置 Context（加载 / 迁移 / 持久化 / 图片迁移 / 配额处理）
│  ├─ styles/                # global.css 设计 token、widgets.css 与各组件样式（34 个 CSS）
│  ├─ utils/                 # assets（IndexedDB 图片）、sync（导入导出 / 同步码 / WebDAV）、groups、folders、theme、searchEngines、widgetSize、format、image（压缩与壁纸地址解析）、events、lazy、spotlight、useAssetUrl
│  ├─ App.jsx                # 页面骨架、主题与主题色接线、大弹窗懒加载、必应每日壁纸
│  └─ main.jsx               # 入口
├─ index.html                # 含首屏骨架占位（#app-boot）
├─ vite.config.js
└─ package.json
```

## 数据存储与隐私

- 所有配置（布局、小组件设置、书签、壁纸参数、备忘录、待办事项、分组、热搜订阅等）保存在当前浏览器的 localStorage，键名 `itab.newtab.config.v1`，不会上传到任何服务器。
- 上传的大图（壁纸、倒计时背景、自定义图标）经 Canvas 压缩后以 Blob 形式存放在 IndexedDB（数据库 `itab-assets`、表 `assets`），配置里只保存 `idb://img-...` 引用；旧配置中的内联 data URL 会在加载时自动迁移为 `idb://` 引用（IndexedDB 不可用时降级保留原值）。
- 导出 / 同步前会把 IndexedDB 引用还原为 data URL 写入备份文件；JSON 导出与同步码会自动剥离壁纸条目与 WebDAV 密码；云端备份文件保留在你自己配置的 WebDAV 目录（`itab/itab-config.json`）。
- 外部请求仅发生在：天气与空气质量（Open-Meteo 预报 / 空气质量 / 地理编码接口、BigDataCloud 逆地理编码）、热搜榜（今日热榜公开接口 `api.codelife.cc` 与平台图标 CDN `files.itab.link`）、壁纸库（必应壁纸 `bing.biturl.top`（失败回退 `api.codelife.cc`）、Wallhaven `wallhaven.cc`、Deepin 壁纸 `cdn.jsdelivr.net` 与缩略图裁剪 `images.weserv.nl`）、站点图标（Google s2 favicon）、以及你主动配置的 WebDAV 服务。
- 本地缓存：壁纸库远程列表缓存于 `itab.wallpaper.cache.v1`（有效期 6 小时）；热搜榜单缓存于 `itab.hot.cache.v1`（列表 5 分钟、平台目录 12 小时、最多缓存 30 份榜单，刷新按钮强制更新）；收藏的壁纸（仅保存远程地址 / 内置预设 / 颜色，不保存本地图片数据）记录在配置 `wallpaper.favorites`；「必应每日壁纸」在配置中记录当天日期 `wallpaper.bingDate`，跨天后启动时自动拉取当天壁纸。
- 热搜榜平台订阅与顺序保存在本地配置 `hotList.subscriptions`（旧版平台 key 自动迁移为接口平台 id）；离线或接口不可用时回退过期缓存与内置离线示例数据。
- localStorage 配额不足时优先清理可再生的壁纸 / 热搜缓存后重试，仍失败会提示「本地存储空间不足」，本次修改仅在当前会话有效；清除浏览器站点数据会同时清除 localStorage 配置与 IndexedDB 中的图片，建议定期导出备份。

## 开发说明

- 本项目目前**没有** ESLint / Prettier 配置与自动化测试；改动后请至少执行 `npm run build` 并手动回归主要功能。
- 代码风格约定：2 空格缩进、单引号、无分号；注释与 UI 文案使用中文；组件文件 PascalCase 且默认导出 `export default function Xxx`，工具 / 服务 / 配置为具名导出。
- 新增小组件需同时登记三处：`src/components/widgets/XxxWidget.jsx`（套 `Widget` 外壳并实现 `xxxPlan(size)`）、`src/config/widgets.js` 的 `WIDGETS`、`src/components/WidgetBoard.jsx` 的 `NODES`。
- 新增本地图片资源请走 `src/utils/assets.js`（`putAssetBlob` / `putAssetFromDataUrl` 写入、`useAssetUrl` / `resolveAssetUrl` 读取），不要把 base64 直接塞进配置。
- 大弹窗（设置、壁纸库等）使用 `React.lazy` + `useLazyMounted` 懒加载并在首次打开后保持挂载；服务层请求统一带缓存与降级。
- 架构约定、复用模式与风险清单见本地工作记忆 `memory/PROJECT_ARCHITECTURE.md`（仅在本机生效）。

## 开源协议

暂无 License 文件。
