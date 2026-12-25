export default function BrandLogo({ className = 'w-9 h-9' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${className} shrink-0 drop-shadow-xs`}
    >
      <defs>
        <linearGradient id="hgrShieldBg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0e458f" />
          <stop offset="100%" stopColor="#001f4d" />
        </linearGradient>
        <linearGradient id="hgrGoldGrad" x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe28a" />
          <stop offset="50%" stopColor="#f5a623" />
          <stop offset="100%" stopColor="#c98610" />
        </linearGradient>
      </defs>
      <path
        d="M32 4L54 12.5V29.5C54 44.2 44.6 55.3 32 60C19.4 55.3 10 44.2 10 29.5V12.5L32 4Z"
        fill="url(#hgrShieldBg)"
        stroke="url(#hgrGoldGrad)"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <path
        d="M32 13L36.5 21.5L43 19.5L39.5 27.5H24.5L21 19.5L27.5 21.5L32 13Z"
        fill="url(#hgrGoldGrad)"
      />
      <rect x="22" y="30.5" width="20" height="2.6" rx="1.3" fill="#ffffff" fillOpacity="0.92" />
      <path
        d="M23.5 41.5L29.2 47L41.5 35.5"
        stroke="url(#hgrGoldGrad)"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
