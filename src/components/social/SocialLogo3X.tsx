export function SocialLogo3X({
  size = 34,
  showWordmark = true,
}: {
  size?: number;
  showWordmark?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="social3xBorder" x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
          <linearGradient id="social3xBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0E172E" />
            <stop offset="100%" stopColor="#140D29" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="12"
          fill="url(#social3xBg)"
          stroke="url(#social3xBorder)"
          strokeWidth="2.4"
        />
        <circle cx="14" cy="14" r="3.2" fill="#38BDF8" />
        <circle cx="34" cy="14" r="3.2" fill="#A855F7" />
        <circle cx="24" cy="35" r="3.2" fill="#818CF8" />
        <path d="M16.5 16L22.5 32" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.8" />
        <path d="M31.5 16L25.5 32" stroke="#A855F7" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.8" />
        <path d="M17.5 14H30.5" stroke="#818CF8" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.7" />
        <path
          d="M21 20.5L27 27.5M27 20.5L21 27.5"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-extrabold tracking-tight text-white leading-none">
          3X <span className="bg-gradient-to-r from-[#38BDF8] to-[#A855F7] bg-clip-text text-transparent">SOCIAL</span>
        </span>
      )}
    </span>
  );
}
