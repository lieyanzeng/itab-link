/**
 * 下班倒计时「外观 → 背景 → 图片」的内置场景。
 * 每张都是内联 SVG 场景图（data URI）：离线可用、不依赖外链，缩略图与预览卡共用同一份。
 */
const scene = (body) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">${body}</svg>`,
  )}`

const AURORA = scene(`
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#031a26"/><stop offset=".55" stop-color="#0a4a55"/><stop offset="1" stop-color="#0d3340"/></linearGradient>
<linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8bffe0" stop-opacity=".95"/><stop offset="1" stop-color="#25b6a6" stop-opacity="0"/></linearGradient>
<linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ee7ff" stop-opacity=".7"/><stop offset="1" stop-color="#3b82f6" stop-opacity="0"/></linearGradient>
</defs>
<rect width="160" height="160" fill="url(#sky)"/>
<g fill="#d7fff4"><circle cx="24" cy="22" r="1.2"/><circle cx="58" cy="14" r="1"/><circle cx="92" cy="26" r="1.3"/><circle cx="126" cy="16" r="1"/><circle cx="142" cy="38" r="1.2"/><circle cx="18" cy="48" r="1"/><circle cx="74" cy="44" r=".9"/><circle cx="110" cy="46" r="1"/></g>
<path d="M-10 58 C 26 18 52 74 84 34 C 106 8 130 44 170 16 L170 -12 L-10 -12 Z" fill="url(#g1)" opacity=".55"/>
<path d="M-10 86 C 34 44 62 96 96 58 C 122 30 142 62 170 40 L170 0 L-10 0 Z" fill="url(#g2)" opacity=".38"/>
<path d="M0 116 L30 88 L56 108 L84 78 L112 110 L138 92 L160 106 L160 160 L0 160 Z" fill="#0a3640"/>
<path d="M0 134 L34 112 L66 132 L100 110 L132 134 L160 120 L160 160 L0 160 Z" fill="#06212b"/>
`)

const SAKURA = scene(`
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd3e2"/><stop offset=".45" stop-color="#f08bb4"/><stop offset=".78" stop-color="#8f6bc4"/><stop offset="1" stop-color="#5a4a9c"/></linearGradient>
<linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6fc9"/><stop offset="1" stop-color="#5b479e"/></linearGradient>
<linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b479e"/><stop offset="1" stop-color="#3a2f74"/></linearGradient>
</defs>
<rect width="160" height="160" fill="url(#sky)"/>
<circle cx="112" cy="44" r="20" fill="#fff0f6" opacity=".85"/>
<path d="M0 118 L34 82 L58 102 L88 68 L118 100 L142 84 L160 100 L160 160 L0 160 Z" fill="url(#m1)"/>
<path d="M0 138 L28 112 L60 132 L92 106 L124 134 L160 114 L160 160 L0 160 Z" fill="url(#m2)"/>
<path d="M0 132 C 40 124 70 138 110 130 C 130 126 148 130 160 128 L160 138 C 130 142 100 138 70 144 C 40 148 20 142 0 144 Z" fill="#ffd9ea" opacity=".28"/>
<g fill="#ffe4ef" opacity=".8"><circle cx="34" cy="44" r="2"/><circle cx="60" cy="28" r="1.5"/><circle cx="142" cy="66" r="2"/><circle cx="48" cy="66" r="1.4"/></g>
`)

const DUNE = scene(`
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d1e4a"/><stop offset=".45" stop-color="#d6546a"/><stop offset=".78" stop-color="#ff9e5e"/><stop offset="1" stop-color="#ffd08a"/></linearGradient>
<linearGradient id="d1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e07a45"/><stop offset="1" stop-color="#a4442c"/></linearGradient>
<linearGradient id="d2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b44e2e"/><stop offset="1" stop-color="#6b261d"/></linearGradient>
</defs>
<rect width="160" height="160" fill="url(#sky)"/>
<circle cx="80" cy="86" r="18" fill="#ffe6a8" opacity=".95"/>
<path d="M0 108 C 30 92 54 96 82 108 C 108 118 132 108 160 96 L160 160 L0 160 Z" fill="url(#d1)"/>
<path d="M0 130 C 36 116 66 124 96 136 C 122 146 142 138 160 130 L160 160 L0 160 Z" fill="url(#d2)"/>
<path d="M0 108 C 30 92 54 96 82 108" stroke="#ffc98a" stroke-width="2" fill="none" opacity=".5"/>
`)

const MIST = scene(`
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe9ee"/><stop offset=".55" stop-color="#9fb4be"/><stop offset="1" stop-color="#6b818c"/></linearGradient>
<linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d949f"/><stop offset="1" stop-color="#5a707b"/></linearGradient>
<linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4e636e"/><stop offset="1" stop-color="#2f4049"/></linearGradient>
</defs>
<rect width="160" height="160" fill="url(#sky)"/>
<circle cx="42" cy="40" r="16" fill="#fff" opacity=".55"/>
<path d="M0 112 L26 86 L44 100 L70 64 L98 100 L118 84 L160 114 L160 160 L0 160 Z" fill="url(#m1)"/>
<path d="M70 64 L81 79 L74 81 L67 74 Z" fill="#fff" opacity=".7"/>
<path d="M0 130 L32 108 L58 124 L86 96 L114 124 L140 108 L160 122 L160 160 L0 160 Z" fill="url(#m2)"/>
<rect x="0" y="112" width="160" height="16" fill="#fff" opacity=".22"/>
<rect x="0" y="134" width="160" height="12" fill="#fff" opacity=".14"/>
`)

const STARRY = scene(`
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050816"/><stop offset=".55" stop-color="#141c44"/><stop offset="1" stop-color="#2a2a5e"/></linearGradient>
<radialGradient id="mw" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a5b4fc" stop-opacity=".55"/><stop offset="1" stop-color="#a5b4fc" stop-opacity="0"/></radialGradient>
</defs>
<rect width="160" height="160" fill="url(#sky)"/>
<ellipse cx="96" cy="56" rx="70" ry="22" fill="url(#mw)" transform="rotate(-24 96 56)"/>
<g fill="#fff"><circle cx="18" cy="18" r="1.4"/><circle cx="40" cy="30" r="1"/><circle cx="66" cy="14" r="1.6"/><circle cx="88" cy="34" r="1"/><circle cx="112" cy="20" r="1.3"/><circle cx="136" cy="30" r="1.1"/><circle cx="150" cy="52" r="1.4"/><circle cx="24" cy="58" r="1"/><circle cx="54" cy="52" r="1.2"/><circle cx="78" cy="64" r=".9"/><circle cx="104" cy="52" r="1.5"/><circle cx="128" cy="72" r="1"/><circle cx="34" cy="86" r="1.1"/><circle cx="62" cy="90" r=".9"/><circle cx="148" cy="94" r="1.2"/></g>
<path d="M0 128 L28 108 L52 124 L82 102 L112 128 L140 112 L160 126 L160 160 L0 160 Z" fill="#04060f"/>
`)

const SUNSET = scene(`
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3c2"/><stop offset=".35" stop-color="#ffb4a8"/><stop offset=".68" stop-color="#e8739a"/><stop offset="1" stop-color="#7a4a86"/></linearGradient>
</defs>
<rect width="160" height="160" fill="url(#sky)"/>
<circle cx="108" cy="70" r="16" fill="#fff3d6" opacity=".9"/>
<g fill="#fff" opacity=".5"><ellipse cx="40" cy="58" rx="30" ry="7"/><ellipse cx="70" cy="48" rx="22" ry="6"/><ellipse cx="120" cy="92" rx="34" ry="7"/><ellipse cx="52" cy="96" rx="26" ry="6"/></g>
<g fill="#ffd0d8" opacity=".7"><ellipse cx="34" cy="72" rx="22" ry="5"/><ellipse cx="112" cy="66" rx="18" ry="4"/></g>
<path d="M0 122 L30 104 L58 118 L88 100 L118 120 L142 106 L160 116 L160 160 L0 160 Z" fill="#5c3a78"/>
<path d="M0 140 L40 126 L84 142 L126 128 L160 140 L160 160 L0 160 Z" fill="#3a2657"/>
`)

const OCEAN = scene(`
<defs>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b3b63"/><stop offset=".5" stop-color="#0d5a86"/><stop offset="1" stop-color="#06304f"/></linearGradient>
<linearGradient id="wave" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2b8fc4" stop-opacity=".85"/><stop offset="1" stop-color="#0e5a86" stop-opacity=".2"/></linearGradient>
</defs>
<rect width="160" height="160" fill="url(#sea)"/>
<circle cx="42" cy="36" r="14" fill="#bfe9ff" opacity=".25"/>
<path d="M0 78 C 30 64 52 84 82 72 C 108 62 134 78 160 68 L160 160 L0 160 Z" fill="#0a4468"/>
<path d="M0 96 C 28 84 56 102 86 90 C 112 80 136 94 160 86" stroke="url(#wave)" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M0 120 C 32 106 60 126 92 112 C 118 102 140 118 160 110 L160 160 L0 160 Z" fill="#083655"/>
<path d="M0 132 C 34 122 62 138 96 126 C 122 118 144 130 160 124" stroke="#7cc9ef" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/>
<path d="M0 150 C 36 140 70 154 104 144 C 128 138 146 148 160 144" stroke="#7cc9ef" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".35"/>
`)

const FOREST = scene(`
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6c8"/><stop offset=".45" stop-color="#7fb387"/><stop offset="1" stop-color="#1f4a34"/></linearGradient>
</defs>
<rect width="160" height="160" fill="url(#sky)"/>
<g fill="#2f6b4a"><path d="M14 120 L30 70 L46 120 Z"/><path d="M52 124 L70 62 L88 124 Z"/><path d="M96 122 L114 72 L132 122 Z"/></g>
<g fill="#1c4a34"><path d="M0 138 L18 84 L36 138 Z"/><path d="M38 142 L58 80 L78 142 Z"/><path d="M80 140 L102 86 L124 140 Z"/><path d="M124 140 L142 92 L160 140 Z"/></g>
<g fill="#0f3324"><path d="M-6 160 L14 104 L34 160 Z"/><path d="M30 160 L54 96 L78 160 Z"/><path d="M74 160 L98 100 L122 160 Z"/><path d="M116 160 L140 106 L164 160 Z"/></g>
<rect x="0" y="104" width="160" height="10" fill="#fff" opacity=".18"/>
`)

const FIELD = scene(`
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8d8f0"/><stop offset=".6" stop-color="#e6f3d8"/><stop offset="1" stop-color="#f7f3c8"/></linearGradient>
<linearGradient id="h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9cf5f"/><stop offset="1" stop-color="#7aa93f"/></linearGradient>
<linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fae44"/><stop offset="1" stop-color="#4f7c2c"/></linearGradient>
</defs>
<rect width="160" height="160" fill="url(#sky)"/>
<circle cx="124" cy="34" r="16" fill="#fffbe0" opacity=".9"/>
<ellipse cx="46" cy="42" rx="26" ry="8" fill="#fff" opacity=".7"/>
<ellipse cx="64" cy="36" rx="16" ry="7" fill="#fff" opacity=".7"/>
<path d="M0 106 C 34 86 68 96 100 100 C 124 102 146 92 160 96 L160 160 L0 160 Z" fill="url(#h1)"/>
<path d="M0 128 C 38 112 70 126 104 124 C 128 122 148 114 160 118 L160 160 L0 160 Z" fill="url(#h2)"/>
<path d="M30 142 C 44 132 58 138 70 134" stroke="#d7ee9a" stroke-width="2" fill="none" opacity=".5"/>
`)

const LAKE = scene(`
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9dc4e6"/><stop offset=".5" stop-color="#dfeaf5"/><stop offset="1" stop-color="#f2f6fb"/></linearGradient>
<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f7fae"/><stop offset="1" stop-color="#1f4c74"/></linearGradient>
<linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b7a99"/><stop offset="1" stop-color="#3a5674"/></linearGradient>
</defs>
<rect width="160" height="160" fill="url(#sky)"/>
<circle cx="118" cy="34" r="12" fill="#fff" opacity=".85"/>
<path d="M0 104 L28 70 L48 88 L74 54 L100 88 L124 72 L160 104 L160 112 L0 112 Z" fill="url(#mt)"/>
<path d="M74 54 L84 70 L78 72 L72 64 Z" fill="#fff" opacity=".8"/>
<rect x="0" y="108" width="160" height="52" fill="url(#lake)"/>
<path d="M0 108 L160 108" stroke="#cfe6f7" stroke-width="2" opacity=".7"/>
<g stroke="#bfe0f5" stroke-linecap="round" opacity=".55"><path d="M24 122 H64" stroke-width="2"/><path d="M88 130 H132" stroke-width="2"/><path d="M40 142 H92" stroke-width="2"/><path d="M104 118 H136" stroke-width="1.5"/></g>
`)

export const COUNTDOWN_BACKGROUNDS = [
  { key: 'aurora', label: '极光', color: '#0a3d4a', image: AURORA },
  { key: 'sakura', label: '粉霞山', color: '#6b4f9e', image: SAKURA },
  { key: 'dune', label: '沙漠落日', color: '#b4532f', image: DUNE },
  { key: 'mist', label: '云山', color: '#6b818c', image: MIST },
  { key: 'starry', label: '星空', color: '#141c44', image: STARRY },
  { key: 'sunset', label: '晚霞', color: '#e8739a', image: SUNSET },
  { key: 'ocean', label: '深海', color: '#0d5a86', image: OCEAN },
  { key: 'forest', label: '森林', color: '#1f4a34', image: FOREST },
  { key: 'field', label: '草原', color: '#7aa93f', image: FIELD },
  { key: 'lake', label: '湖光', color: '#2f6f9e', image: LAKE },
]

export const COUNTDOWN_BACKGROUND_MAP = Object.fromEntries(
  COUNTDOWN_BACKGROUNDS.map((item) => [item.key, item]),
)
