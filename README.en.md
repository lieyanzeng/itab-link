# iTab · New Tab (itab-newtab)

[简体中文](./README.md) | English

A pure front-end **widget-style new tab / start page**. It runs as a regular web page or can be packaged as a **Chrome MV3 extension** that takes over the browser's new tab. No backend, no account, no router: settings live in browser localStorage and uploaded images are stored in IndexedDB. It supports JSON export/import, `ITAB1-` sync codes, and WebDAV cloud backups.

> **Chrome extension download**: the package is available at [`release/itab-newtab-chrome-v1.0.0.zip`](./release/itab-newtab-chrome-v1.0.0.zip) — click to download, unzip it, and load it via `chrome://extensions` (see "Install as a Chrome extension" below).

Built with React 18 + Vite 5 + antd 5 + lucide-react.

![iTab new tab home](./docs/screenshots/home-dark.png)

## Screenshots

| Home (light) | Home (dark) |
| --- | --- |
| ![Light theme](./docs/screenshots/home-light.png) | ![Dark theme](./docs/screenshots/home-dark.png) |

| Hot list modal | Wallpaper library |
| --- | --- |
| ![Hot list modal](./docs/screenshots/hotlist.png) | ![Wallpaper library](./docs/screenshots/wallpaper.png) |

| Settings drawer (appearance) | Mobile responsive layout |
| --- | --- |
| ![Settings drawer](./docs/screenshots/settings.png) | ![Mobile layout](./docs/screenshots/mobile.png) |

## Features

### Search

- 7 built-in search engines: Baidu, Bing, Google, Zhihu, Bilibili, GitHub, Taobao, switchable from the top bar
- **Custom search engines**: use `%s` as the keyword placeholder (e.g. `https://www.bing.com/search?q=%s`); add, edit, delete, validate, and set as default
- Suggestion panel: local search history (up to 12 entries) and offline hot words as fallback, keyboard navigation with arrow keys and Enter; entering a URL directly (e.g. `github.com`) opens the site
- Configurable search bar appearance: show/hide, height, border radius, opacity, and whether to record search history

### Widget board (13 widgets)

Weather, hot list, countdown (off-work / festivals / anniversaries, etc.), days counter, Chinese almanac (lunar date / solar terms / auspicious & inauspicious), icon dock, bookmarks, calendar, memo, to-do, quick actions, world clock, crypto tools.

- Drag to reorder, right-click to resize (only 5 sizes: 1x1 / 2x1 / 1x2 / 2x2 / 4x2 — 1x1 matches the 56px icon, 2x1 = 142×56 bar, 1x2 = 56×142 column, 2x2 = 142×142 square, 4x2 = 314×142 wide card), show/hide
- Every widget is wrapped in a shared `Widget` card shell that adapts its content to the size; resizing animates with a morph transition
- The board also holds custom icon cards (URL / text / emoji / uploaded icon)
- Unified glass material and design tokens; a pointer-following highlight runs along card borders on hover (disabled on touch devices and with reduced motion enabled)

#### Weather

- Multi-city management: search cities or locate the current city, and switch quickly from the card; shows current conditions, high/low temperatures, AQI, and a 6-day forecast
- Click the card to open the **weather detail modal**: city list sidebar, hourly trend chart (switchable between weather / precipitation / wind speed), humidity / pressure / precipitation / sunrise / sunset metrics, AQI level and advice, a calendar-style multi-day list, with maximize and refresh

#### Hot list

- Click the hot list card to open the **hot list modal**: 22 tabs (My Subscriptions / All / General / Technology / AI / Entertainment / Community / Shopping / Finance / Universities / Daily / Local / Film & TV / Reading / Games / Sports / Products / Development / Design / Apps / Autos / Security), list search, platform sidebar (drag to reorder "My Subscriptions"), subscription manager overlay (81 platforms), list / grid view toggle, collapse list, refresh and maximize; the UI follows the page's dark / light theme
- Lists are fetched live from public APIs (cached locally for 5 minutes; the refresh button forces an update); when the API is unavailable it falls back to cached and built-in offline sample data; platform pills and title links on the card remain directly clickable

#### Countdown

- Tiles for off-work countdown, payday, Friday, solar terms, and today's income; configurable work start/end times, workdays, lunch-break deduction, payday, and income mode (daily / monthly salary)
- Appearance: several gradient / image preset backgrounds, custom background color and local image upload, mask strength, font and font color, toggles for card info tiles
- Built-in "energetic cat / cheering bird" mascots that adapt to card size

#### Days counter

- Anniversaries, festivals, and goal countdowns with category filters (Anniversary / Festival / Life / Work / Goal / Other), repeat modes (none / yearly / monthly / weekly), pinning and standalone display, plus create / edit / delete; click the card to open the management modal and view details by day / week / month / year

#### Almanac

- Gregorian date, week number, and lunar date; the 4x2 layout shows a red year-month banner, large date, week number, and lunar date

#### Calendar and date detail modal

- The calendar widget supports all 5 sizes from 1x1 to 4x2, including a 2x1 month-strip view and a full 4x2 month view
- Click the calendar to open the **date detail modal**: month grid (weeks start on Monday, statutory holiday "rest" and make-up workday "work" badges, small lunar date / solar term labels), day details (Gregorian / lunar / sexagenary cycle / zodiac / solar term / festivals / week and week-of-year), **Chinese almanac** (twelve day officers, auspicious & inauspicious activities, three pentads of the solar term, moon phase), and the day's to-dos (linked to the to-do module, can add / check directly)
- Tool view: date difference (difference / add-subtract days), working day calculator (working days between dates and working day offset, based on the holiday table), festival directory (filter by year and Gregorian / lunar / solar-term type)
- "Show to-dos / holidays / lunar" preferences are persisted in config

#### To-do widget and modal

- The widget supports five sizes: 1x1 blue icon tile, 2x1 bar, 1x2 column, 2x2 square, and 4x2 wide card (the 4x2 card shows the open count and quick-add button on the left and lets you check items off on the right)
- Click the card or the plus button to open the to-do modal: views for All / Today / Next 7 Days / Important / Completed / Trash, custom lists (create / rename / delete with items moved back to the default list), search, smart sorting and sorting by due date / created time / title, list / grid views, batch editing, to-do details (title / notes / due date / list / important flag), restore from trash and delete permanently, plus cleanup actions such as clear completed and empty trash
- To-dos support due date and time, repeat modes (none / daily / weekdays / weekly / monthly / yearly), and due reminders (same day at HH:mm); completing a repeating to-do automatically creates the next occurrence
- A global watcher checks every 30 seconds: due reminders fire an in-app notification and, if the browser has granted permission, a system notification as well; already-reminded items are not notified again

#### Shared due date picker (`DueDatePicker`)

- Built on antd `DatePicker` + `TimePicker`, with two trigger styles: form input or calendar icon only
- The popup panel has year/month switching (previous year / previous month / next month / next year), a Monday-first date grid, statutory holiday "rest" and make-up workday "work" badges, today / selected highlights, optional time, repeat mode, and due reminder (toggle + same-day HH:mm), with Today / Tomorrow / Clear shortcuts at the bottom
- Setting only a time without a date automatically uses today as the due date; clearing the date resets repeat and reminder
- Data lives in `config.todos` and migrates with config import/export and cloud backup; the UI follows the light/dark theme and adapts to mobile (the date panel is centered on small screens)

#### Crypto tools

- Click the crypto tools card to open a utility-style modal: Base64 (UTF-8, tolerant of missing padding and URL-safe characters) / URL encode and decode, plus MD2 / MD4 / MD5 digests (pure JS implementations per RFC 1319 / 1320 / 1321)
- Download the result as a .txt file, copy, clear, and maximize; invalid input shows a clear message, and the UI follows the page's light/dark theme

#### Other widgets

- **Icon dock**: bookmark category folders, pinned sites, and cloud icons; open and manage items directly from the card
- **Bookmarks**: save frequently used sites with custom icons (site icon / text / emoji / uploaded image) and categories
- **Memo**: jot down ideas and notes with search, create, edit (auto-save), delete, and two-column / list views
- **Quick actions**: minimal mode, change wallpaper, export config, import config
- **World clock**: live comparison across Beijing / New York / London / Tokyo

### Multi-group boards

- A floating **group bar** on the right edge of the screen: add, rename, change icon, delete groups (at least 1 must remain); adding a group can copy the current group's layout
- Each group keeps its own widget layout, icon cards, and visibility settings
- Scroll the mouse wheel over the board to switch groups
- Group sidebar settings (Settings → Sidebar): left/right position, auto-hide, remember last group, wheel-to-switch group, opacity, width

### Icon folders

- Drag one board icon onto another and release to merge them into a **folder** (2×2 mini icon grid, default name "Folder"); drop more icons onto the folder to add them, and drag between folders to merge children
- Rename a folder: double-click its name for inline rename, use "Rename" from the context menu, or click the folder and edit the title in the expanded panel
- Click a folder to expand its panel and open icons directly; the context menu offers Open, Rename, Dismantle folder (restore as separate icons), and Delete
- Folder data is stored per group in `boardIcons` (`type: 'folder'` + `children`) and migrates with export / import / sync code / cloud backup; malformed data is normalized on load

### Appearance and personalization

- Dark / light themes with optional **follow system**; 9 preset **accent colors** plus a custom color picker, applied to both CSS and antd controls; the top-right action bar toggles the theme and can auto-hide (revealed when the pointer touches the top-right corner)
- Wallpapers: built-in gradients, solid colors, and custom image upload (Canvas compression: fit within 1920×1200, prefers WebP with JPEG/PNG fallback, target under 700KB), plus dimming and blur; pasted Bing thumbnail links are upgraded to HD based on screen resolution; wallpaper changes cross-fade
- **Wallpaper library** (Settings → Appearance → "Change wallpaper"; also accessible from the top bar wallpaper button and the Quick actions widget): left category list + right thumbnail grid; click a card to apply immediately, heart to favorite, check mark on the selected card; supports maximize, light/dark themes, and a top horizontal scrolling sidebar on mobile
  - **Bing wallpapers**: today's image (clicking enables "daily auto-update", fetching the day's Bing image after midnight) + the last 7 days of wallpapers, with copyright text and 4K original download links
  - **Official / Dynamic / Solid**: built-in gradients, 6 CSS flowing-gradient dynamic wallpapers, 6 preset solid colors + custom color picker
  - **Wallhaven**: 16:9 toplist public API, with a "shuffle" next-page button (cycles through up to 5 pages)
  - **Deepin**: 16 open-source wallpapers from the official `linuxdeepin/deepin-wallpapers` repository
  - **Custom wallpaper / My favorites / Settings**: local upload or online URL, favorites list (`config.wallpaper.favorites`), dim and blur sliders, and reset to the default wallpaper
  - Remote wallpaper lists are cached in localStorage (`itab.wallpaper.cache.v1`) for 6 hours; when the API is unavailable it falls back to stale cache with a retryable error message
- Clock: detailed toggles for date components (month/day, weekday, lunar date), 24-hour format, seconds, font size, font family, color, and bold
- Icon appearance (Settings → Icons): shape (default / circle / square), size, corner radius, opacity, gap (horizontal and vertical synced; when unsynced the vertical gap uses the default), name visibility / size / color, and maximum layout width; reset icon layout is supported
- Minimal mode, footer toggle, responsive layout (cards, modals, and sidebars adapt automatically on mobile)

### Settings center

The settings drawer uses a custom side navigation with 7 sections:

| Section | Contents |
| --- | --- |
| Appearance | Dark/light/follow system, accent color, wallpaper preview and wallpaper library entry, bookmark icon shape |
| Icons | Icon shape, size, corner radius, opacity, gap, name style, maximum layout width, reset layout |
| Clock | Date components, 24-hour format, seconds, size, font family, color, bold |
| Search bar | Show toggle, height, corner radius, opacity, default engine, engine management, search history toggle and clear |
| Sidebar | Group sidebar position, auto-hide, remember last group, wheel group switching, opacity, width |
| Sync | Export / import config file, generate / apply sync code, WebDAV backup and restore, storage usage estimate, reset to defaults |
| About | Version, issue feedback link, community links, privacy policy, disclaimer, acknowledgements |

### Add icon center

- The "Add icon" dialog has three tabs: Widgets (re-add hidden widgets by category, with search), Site directory (one-click add from categorized recommended sites), Custom icon

### Backup and migration

- Export / import JSON config files (IndexedDB image references are converted back to data URLs before export)
- Generate an `ITAB1-` sync code and paste it on another device to restore
- WebDAV cloud backup / restore (requires a CORS-enabled WebDAV service such as Alist; services without CORS headers, such as Jianguoyun, cannot be accessed directly from the browser); includes connection test and restore confirmation
- Automatic migration of legacy configs: top-level `boardIcons` / `layout` / `widgets` move into the default "Home" group; old 150px grid sizes are converted to icon-unit sizes (old 1x1 → new 2x2, old 2x2 → new 4x2) and normalized to 1x1 / 2x1 / 1x2 / 2x2 / 4x2; legacy inline data URL images are migrated to IndexedDB references; legacy hot list subscription keys are migrated to API platform ids

### Chrome extension

- Manifest V3, `chrome_url_overrides.newtab` takes over the new tab page
- Clicking the extension icon opens the iTab new tab at any time
- Declares the `geolocation` permission for weather location and `http://*/*` / `https://*/*` host permissions for weather, hot list, wallpapers, site favicons, and WebDAV requests
- One-command packaging with automatic validation of manifest version, referenced assets, PNG icon sizes, relative paths, and the `eval` / `new Function` ban (MV3 CSP)

## Tech stack

| Tech | Notes |
| --- | --- |
| React 18 | Function components + Hooks, no router / no third-party state library |
| antd 5 | Forms, modals, drawers, time pickers, and other UI controls with theme wiring |
| lucide-react | Icon library used across the app |
| dayjs | Date formatting and arithmetic (zh-cn) |
| Vite 5 | Dev server and build (`base: './'` for extension compatibility; vendor splitting and lazy-loaded routes) |
| Native browser APIs | `fetch`, `matchMedia`, `Intl`, Canvas, IndexedDB, CustomEvent, etc. |
| Plain CSS | Design tokens / CSS variables, glass material, per-component styles (`src/styles/`) |
| Node standard library | Scripts in `scripts/` for packaging and icon generation, no third-party dependencies |

## Quick start

Requirements: Node.js 18+, npm (tested with Node 22 in development).

```powershell
npm install
npm run dev       # dev server at http://localhost:5179
npm run dev:5178  # fallback dev server at http://localhost:5178
npm run build     # production build to dist/
npm run preview   # preview the build at http://localhost:4173
npm run build:ext # build + validate + package the Chrome extension → release/itab-newtab-chrome-v{version}.zip
```

Other scripts:

```powershell
node scripts/pack-extension.mjs --skip-build   # skip the build, only validate dist and package
node scripts/build-icons.mjs                   # regenerate public/icons/icon{16,32,48,128}.png
```

### Script reference

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server (port 5179, `host: 0.0.0.0`, fails if the port is taken) |
| `npm run dev:5178` | Start the dev server on port 5178 (fallback port, non-strict) |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview `dist/` (port 4173) |
| `npm run build:ext` | Build, validate the extension, and produce the release zip; version comes from `package.json` |

## Install as a Chrome extension

1. Download [`release/itab-newtab-chrome-v1.0.0.zip`](./release/itab-newtab-chrome-v1.0.0.zip) and unzip it; or run `npm run build` / `npm run build:ext` to build the `dist/` folder yourself.
2. Open `chrome://extensions` (`edge://extensions` for Edge) and enable "Developer mode" in the top-right corner.
3. Click "Load unpacked" and select the `dist/` folder (or the unzipped folder).
4. Open a new tab to enter iTab; you can also click the extension icon in the toolbar.

> `public/manifest.json` declares the `geolocation` permission and `http://*/*` / `https://*/*` host permissions for weather location, weather requests, hot list / wallpaper APIs, site favicons, and WebDAV backup. When bumping `version` in `package.json`, update `version` in `public/manifest.json` too; the packaging script verifies they match.

## Project structure

```
itab-link/
├─ public/                   # Extension static assets: manifest.json, background.js, icons/
├─ scripts/                  # build-icons.mjs (icon generation), pack-extension.mjs (validation & packaging)
├─ docs/screenshots/         # README preview screenshots
├─ release/                  # Packaged extension (zip)
├─ src/
│  ├─ components/            # Pages and shared components (SettingsDrawer, WallpaperLibrary, WidgetBoard, GroupBar, AddIconDialog, DueDatePicker, DateDetailModal, WeatherDetailModal, HotListModal, CryptoToolModal, FolderPanel, AboutSection, TodoReminderWatcher, etc.)
│  │  └─ widgets/            # 13 widgets with their modals / shared logic (Weather / HotList / Countdown / Days / Almanac / Dock / Bookmarks / Calendar / Memo / Todo / QuickActions / WorldClock / CryptoTools)
│  ├─ config/                # defaults.js default config, widgets.js widget registry & size presets, wallpapers.js, countdownBackgrounds.js, hotCatalog.js, holidays.js, todos.js, days.js, icons.js, sites.js
│  ├─ services/              # weather.js (Open-Meteo weather / air quality / geocoding), almanac.js (lunar / solar terms / almanac calculations), hotList.js, wallpapers.js, crypto.js
│  ├─ store/                 # ConfigContext.jsx global config context (load / migrate / persist / image migration / quota handling)
│  ├─ styles/                # global.css design tokens, widgets.css, and per-component styles (34 CSS files)
│  ├─ utils/                 # assets (IndexedDB images), sync (export/import / sync code / WebDAV), groups, folders, theme, searchEngines, widgetSize, format, image (compression & wallpaper URL resolution), events, lazy, spotlight, useAssetUrl
│  ├─ App.jsx                # Page shell, theme and accent color wiring, lazy-loaded large modals, Bing daily wallpaper
│  └─ main.jsx               # Entry point
├─ index.html                # Includes the first-paint skeleton placeholder (#app-boot)
├─ vite.config.js
└─ package.json
```

## Data storage and privacy

- All settings (layout, widget settings, bookmarks, wallpaper settings, memos, to-dos, groups, hot list subscriptions, etc.) are stored in the current browser's localStorage under the key `itab.newtab.config.v1`; nothing is uploaded to any server.
- Uploaded large images (wallpapers, countdown backgrounds, custom icons) are compressed via Canvas and stored as Blobs in IndexedDB (database `itab-assets`, store `assets`); config only keeps `idb://img-...` references. Legacy inline data URLs in config are migrated to `idb://` references on load (if IndexedDB is unavailable, the original value is kept as a fallback).
- Before export / sync, IndexedDB references are converted back to data URLs in the backup payload; JSON exports and sync codes automatically strip wallpaper entries and the WebDAV password; cloud backups live in the WebDAV directory you configure (`itab/itab-config.json`).
- External requests only go to: weather and air quality (Open-Meteo forecast / air quality / geocoding APIs, BigDataCloud reverse geocoding), hot list (Today's Hot List public API `api.codelife.cc` and platform icon CDN `files.itab.link`), wallpaper library (Bing `bing.biturl.top`, falling back to `api.codelife.cc`; Wallhaven `wallhaven.cc`; Deepin wallpapers on `cdn.jsdelivr.net` with thumbnail resizing via `images.weserv.nl`), site icons (Google s2 favicon), and the WebDAV service you configure yourself.
- Local caches: remote wallpaper lists are cached in `itab.wallpaper.cache.v1` (6-hour TTL); hot lists are cached in `itab.hot.cache.v1` (lists 5 minutes, platform catalog 12 hours, up to 30 lists cached; the refresh button forces an update); favorited wallpapers (only remote URLs / built-in presets / colors, no local image data) are stored in `wallpaper.favorites`; the "Bing daily wallpaper" records the current date in `wallpaper.bingDate` and fetches that day's image on launch after midnight.
- Hot list platform subscriptions and their order are stored in `hotList.subscriptions` (legacy platform keys are migrated to API platform ids); when offline or when the API is unavailable it falls back to stale cache and built-in offline sample data.
- When localStorage is out of quota, regenerable wallpaper / hot list caches are cleared first and the write is retried; if it still fails, a "local storage is full" message is shown and the change only lasts for the current session. Clearing browser site data also removes the localStorage config and IndexedDB images, so export backups regularly.

## Development notes

- The project currently has **no** ESLint / Prettier config and no automated tests; after changes, at least run `npm run build` and manually regression-test the main features.
- Code style conventions: 2-space indentation, single quotes, no semicolons; comments and UI copy are in Chinese; component files use PascalCase with `export default function Xxx`, while utilities / services / config use named exports.
- Adding a widget requires registering in three places: `src/components/widgets/XxxWidget.jsx` (wrap in `Widget` and implement `xxxPlan(size)`), `WIDGETS` in `src/config/widgets.js`, and `NODES` in `src/components/WidgetBoard.jsx`.
- Store new local image assets through `src/utils/assets.js` (`putAssetBlob` / `putAssetFromDataUrl` to write, `useAssetUrl` / `resolveAssetUrl` to read); do not inline base64 into config.
- Large dialogs (settings, wallpaper library, etc.) are lazy-loaded with `React.lazy` + `useLazyMounted` and stay mounted after first open; service-layer requests include caching and fallbacks.
- Architecture conventions, reuse patterns, and risk notes live in the local architecture memory `memory/PROJECT_ARCHITECTURE.md` (local machine only).

## License

No License file yet.
