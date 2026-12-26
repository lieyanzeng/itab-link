import '@/styles/WeatherIcon.css'

/** 手绘风格的天气图标，避免依赖外部图片资源 */
export default function WeatherIcon({ type = 'sun', size = 48 }) {
  const common = {
    className: `weather-icon weather-icon-${type}`,
    width: size,
    height: size,
    viewBox: '0 0 64 64',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
  }

  if (type === 'sun') {
    return (
      <svg {...common}>
        <circle className="wx-core" cx="32" cy="32" r="12" fill="url(#sunGrad)" />
        <g className="wx-rays" stroke="#ffd479" strokeWidth="3.4" strokeLinecap="round" opacity="0.9">
          <path d="M32 8v6" />
          <path d="M32 50v6" />
          <path d="M8 32h6" />
          <path d="M50 32h6" />
          <path d="M15 15l4.2 4.2" />
          <path d="M44.8 44.8L49 49" />
          <path d="M49 15l-4.2 4.2" />
          <path d="M19.2 44.8L15 49" />
        </g>
        <defs>
          <linearGradient id="sunGrad" x1="20" y1="20" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffe9a8" />
            <stop offset="1" stopColor="#ffb648" />
          </linearGradient>
        </defs>
      </svg>
    )
  }

  if (type === 'partly') {
    return (
      <svg {...common}>
        <circle className="wx-core" cx="24" cy="24" r="10" fill="url(#sunGrad2)" />
        <g className="wx-rays-part" stroke="#ffd479" strokeWidth="3" strokeLinecap="round" opacity="0.85">
          <path d="M24 6v5" />
          <path d="M24 37v3" />
          <path d="M6 24h5" />
          <path d="M38 20l3.5-3.5" />
          <path d="M10 10l3.5 3.5" />
        </g>
        <path
          d="M20 48c-5 0-9-3.9-9-8.7 0-4.6 3.6-8.3 8.2-8.6C21.1 25.9 25.7 22 31.2 22c6.5 0 11.8 5.1 11.8 11.4 0 .4 0 .8-.1 1.2 3.6.6 6.3 3.9 6.3 7.7 0 4.3-3.4 7.7-7.7 7.7H20z"
          fill="url(#cloudGrad2)"
        />
        <defs>
          <linearGradient id="sunGrad2" x1="16" y1="16" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffe9a8" />
            <stop offset="1" stopColor="#ffb648" />
          </linearGradient>
          <linearGradient id="cloudGrad2" x1="24" y1="22" x2="38" y2="50" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffffff" />
            <stop offset="1" stopColor="#c8d8ee" />
          </linearGradient>
        </defs>
      </svg>
    )
  }

  if (type === 'night') {
    return (
      <svg {...common}>
        <path
          className="wx-moon"
          d="M42 38.5A16.5 16.5 0 1 1 25.5 22 13 13 0 0 0 42 38.5z"
          fill="url(#moonGrad)"
        />
        <g className="wx-stars" fill="#e9f2ff" opacity="0.85">
          <circle cx="17" cy="17" r="1.7" />
          <circle cx="10.5" cy="27" r="1.2" />
          <circle cx="49" cy="12" r="1.4" />
        </g>
        <defs>
          <linearGradient id="moonGrad" x1="24" y1="18" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fff6d8" />
            <stop offset="1" stopColor="#ffd166" />
          </linearGradient>
        </defs>
      </svg>
    )
  }

  const cloud = (
    <path
      className="wx-cloud"
      d="M18 48c-5.5 0-10-4.3-10-9.6 0-5 3.9-9.1 8.9-9.5C18.4 23 23.7 18.5 30 18.5c7.6 0 13.8 5.8 13.8 13 0 .5 0 1-.1 1.5 4.3.7 7.6 4.5 7.6 9 0 5.2-4.2 9.4-9.4 9.4H18z"
      fill="url(#cloudGrad)"
    />
  )

  if (type === 'partly-night') {
    return (
      <svg {...common}>
        <path className="wx-moon" d="M42 34.5a13.5 13.5 0 1 1-13.8-13.8 10.8 10.8 0 0 0 13.8 13.8z" fill="url(#moonGrad2)" />
        <g className="wx-stars" fill="#e9f2ff" opacity="0.85">
          <circle cx="15" cy="16" r="1.5" />
          <circle cx="10" cy="25" r="1.1" />
        </g>
        <path
          className="wx-cloud"
          d="M20 50c-5 0-9-3.9-9-8.7 0-4.6 3.6-8.3 8.2-8.6C21.1 27.9 25.7 24 31.2 24c6.5 0 11.8 5.1 11.8 11.4 0 .4 0 .8-.1 1.2 3.6.6 6.3 3.9 6.3 7.7 0 4.3-3.4 7.7-7.7 7.7H20z"
          fill="url(#cloudGrad2)"
        />
        <defs>
          <linearGradient id="moonGrad2" x1="24" y1="16" x2="42" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fff6d8" />
            <stop offset="1" stopColor="#ffd166" />
          </linearGradient>
          <linearGradient id="cloudGrad2" x1="24" y1="24" x2="38" y2="50" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffffff" />
            <stop offset="1" stopColor="#c8d8ee" />
          </linearGradient>
        </defs>
      </svg>
    )
  }

  return (
    <svg {...common}>
      {cloud}
      {type === 'rain' && (
        <g className="wx-rain" stroke="#7fb7ff" strokeWidth="3.4" strokeLinecap="round">
          <path d="M24 52l-2 6" />
          <path d="M34 52l-2 6" />
          <path d="M44 52l-2 6" />
        </g>
      )}
      {type === 'snow' && (
        <g className="wx-snow" stroke="#d9efff" strokeWidth="2.8" strokeLinecap="round">
          <path d="M24 53v6M21.4 54.5l5.2 3M26.6 54.5l-5.2 3" />
          <path d="M42 53v6M39.4 54.5l5.2 3M44.6 54.5l-5.2 3" />
        </g>
      )}
      {type === 'thunder' && (
        <path className="wx-bolt" d="M34 46l-10 13h7l-2 9 11-14h-7l1-8z" fill="#ffd166" stroke="#ffd166" strokeWidth="1.4" />
      )}
      {type === 'fog' && (
        <g className="wx-fog" stroke="#cbd8ea" strokeWidth="3.4" strokeLinecap="round" opacity="0.9">
          <path d="M16 52h30" />
          <path d="M24 58h20" />
        </g>
      )}
      <defs>
        <linearGradient id="cloudGrad" x1="22" y1="18" x2="40" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#c6d7ee" />
        </linearGradient>
      </defs>
    </svg>
  )
}
