/**
 * 下班倒计时「形象」：元气猫（背书包的橘猫）与加油鸟（蓝色圆鸟）。
 * 纯 SVG 绘制，不依赖外部图片；弹窗里的形象选项、组件预览与今日概览共用同一套。
 */
export function MascotCat({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 140 150" role="img" aria-label="元气猫">
      <defs>
        <linearGradient id="cdCatFur" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd79a" />
          <stop offset="0.55" stopColor="#f9b565" />
          <stop offset="1" stopColor="#e9953f" />
        </linearGradient>
        <linearGradient id="cdCatBelly" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8ea" />
          <stop offset="1" stopColor="#ffe4bd" />
        </linearGradient>
        <linearGradient id="cdCatPack" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e3a96f" />
          <stop offset="1" stopColor="#b97a44" />
        </linearGradient>
      </defs>
      <ellipse cx="72" cy="141" rx="40" ry="7" fill="#1b2233" opacity="0.14" />
      {/* 尾巴 */}
      <path d="M36 124 C 14 126 6 104 16 92 C 22 86 30 90 28 99 C 26 108 30 114 42 114 Z" fill="url(#cdCatFur)" />
      <path d="M18 96 C 16 102 17 108 22 112" stroke="#e9953f" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
      {/* 书包 */}
      <g>
        <rect x="84" y="68" width="44" height="60" rx="17" fill="url(#cdCatPack)" />
        <rect x="92" y="62" width="24" height="14" rx="7" fill="#d59a62" />
        <rect x="90" y="96" width="32" height="26" rx="11" fill="#a8693b" opacity="0.55" />
        <path d="M84 86 C 98 78 114 78 128 86" stroke="#8a542c" strokeWidth="3" fill="none" opacity="0.55" />
        <circle cx="106" cy="106" r="3.2" fill="#f3d2a8" opacity="0.85" />
      </g>
      {/* 身体 */}
      <path d="M45 80 C 45 62 59 52 75 52 C 93 52 103 64 103 82 L103 114 C 103 130 92 139 78 139 L68 139 C 54 139 45 130 45 114 Z" fill="url(#cdCatFur)" />
      <ellipse cx="71" cy="106" rx="21" ry="28" fill="url(#cdCatBelly)" />
      {/* 身体花纹 */}
      <path d="M49 90 C 56 87 61 87 67 89" stroke="#dd8c3d" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />
      <path d="M47 102 C 54 99 60 99 66 101" stroke="#dd8c3d" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.4" />
      {/* 脚 */}
      <ellipse cx="60" cy="136" rx="12" ry="8" fill="#ffe7c6" />
      <ellipse cx="86" cy="136" rx="12" ry="8" fill="#ffe7c6" />
      <path d="M55 137 H65 M81 137 H91" stroke="#e0a465" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      {/* 背带 */}
      <path d="M60 57 C 55 78 55 100 59 122" stroke="#b97a44" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M97 58 C 101 74 101 90 99 106" stroke="#b97a44" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.9" />
      {/* 头 */}
      <g>
        <path d="M40 44 L34 15 L60 29 Z" fill="url(#cdCatFur)" />
        <path d="M104 44 L110 15 L84 29 Z" fill="url(#cdCatFur)" />
        <path d="M43 38 L40 23 L53 30 Z" fill="#ffb7a6" />
        <path d="M101 38 L104 23 L91 30 Z" fill="#ffb7a6" />
        <ellipse cx="72" cy="55" rx="38" ry="33" fill="url(#cdCatFur)" />
        <path d="M63 26 L65 37 M72 24 L72 36 M81 26 L79 37" stroke="#dd8c3d" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
        <ellipse cx="50" cy="65" rx="10" ry="7" fill="#ffb7a6" opacity="0.5" />
        <ellipse cx="94" cy="65" rx="10" ry="7" fill="#ffb7a6" opacity="0.5" />
        <ellipse cx="59" cy="55" rx="5.2" ry="6.8" fill="#3a2a1c" />
        <ellipse cx="85" cy="55" rx="5.2" ry="6.8" fill="#3a2a1c" />
        <circle cx="60.8" cy="52.4" r="1.9" fill="#fff" />
        <circle cx="86.8" cy="52.4" r="1.9" fill="#fff" />
        <circle cx="57.4" cy="57.6" r="1" fill="#fff" opacity="0.7" />
        <circle cx="83.4" cy="57.6" r="1" fill="#fff" opacity="0.7" />
        <ellipse cx="72" cy="67" rx="15" ry="11" fill="#fff3df" />
        <path d="M68 64 L76 64 L72 69 Z" fill="#f08a7a" />
        <path d="M72 69 C 70 74 65 74 63 72 M72 69 C 74 74 79 74 81 72" stroke="#b9774a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <path d="M51 65 L35 62 M51 70 L36 73 M93 65 L109 62 M93 70 L108 73" stroke="#b9774a" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
      </g>
    </svg>
  )
}

export function MascotBird({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 140 150" role="img" aria-label="加油鸟">
      <defs>
        <linearGradient id="cdBirdBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8ecbff" />
          <stop offset="0.55" stopColor="#5aa5fb" />
          <stop offset="1" stopColor="#3579ea" />
        </linearGradient>
        <linearGradient id="cdBirdBelly" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2f9ff" />
          <stop offset="1" stopColor="#cfe5ff" />
        </linearGradient>
        <linearGradient id="cdBirdBeak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc35c" />
          <stop offset="1" stopColor="#f2892d" />
        </linearGradient>
      </defs>
      <ellipse cx="70" cy="139" rx="34" ry="7" fill="#1b2233" opacity="0.14" />
      {/* 尾羽 */}
      <path d="M36 102 C 16 94 8 102 13 115 C 22 112 30 114 38 118 Z" fill="#3579ea" />
      {/* 脚 */}
      <path d="M57 132 L52 141 M57 132 L62 141 M83 132 L78 141 M83 132 L88 141" stroke="#f2892d" strokeWidth="4" strokeLinecap="round" />
      {/* 身体 */}
      <ellipse cx="70" cy="86" rx="44" ry="46" fill="url(#cdBirdBody)" />
      <ellipse cx="70" cy="103" rx="29" ry="26" fill="url(#cdBirdBelly)" />
      {/* 翅膀 */}
      <path d="M29 82 C 19 92 21 109 34 115 C 36 103 36 93 39 82 Z" fill="#2f74e0" opacity="0.85" />
      <path d="M111 82 C 121 92 119 109 106 115 C 104 103 104 93 101 82 Z" fill="#2f74e0" opacity="0.85" />
      {/* 头顶呆毛 */}
      <path d="M64 42 C 59 30 66 23 72 30 C 75 21 84 24 81 34 C 88 30 92 37 85 44" fill="#6db4ff" />
      {/* 眼睛 */}
      <circle cx="53" cy="76" r="6.6" fill="#1f2a44" />
      <circle cx="87" cy="76" r="6.6" fill="#1f2a44" />
      <circle cx="55.2" cy="73.4" r="2.3" fill="#fff" />
      <circle cx="89.2" cy="73.4" r="2.3" fill="#fff" />
      {/* 腮红 */}
      <ellipse cx="40" cy="89" rx="8" ry="5" fill="#ffb3c1" opacity="0.6" />
      <ellipse cx="100" cy="89" rx="8" ry="5" fill="#ffb3c1" opacity="0.6" />
      {/* 嘴 */}
      <path d="M70 82 L83 90 L70 99 L57 90 Z" fill="url(#cdBirdBeak)" />
      <path d="M57 90 L83 90" stroke="#d9741f" strokeWidth="1.6" opacity="0.45" />
    </svg>
  )
}
