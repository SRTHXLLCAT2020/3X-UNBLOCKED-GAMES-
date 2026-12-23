export function Logo3X({ size = 34, showWordmark = true }: { size?: number; showWordmark?: boolean }) {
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
          <linearGradient id="logo3xGradA" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#EF4444" />
          </linearGradient>
          <linearGradient id="logo3xBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#12182B" />
            <stop offset="100%" stopColor="#090C16" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="11" fill="url(#logo3xBg)" stroke="url(#logo3xGradA)" strokeWidth="2.5" />
        {/* Bold geometric 3 */}
        <path
          d="M11 14H22.5L17.5 22.2H21.2C23 22.2 24.2 23.6 24.2 25.8V28.5C24.2 31.8 21.8 34 18.2 34H11.5"
          stroke="#38BDF8"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Dynamic angled X */}
        <path d="M27.5 14L37.5 34" stroke="#A855F7" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M37.5 14L27.5 34" stroke="#EF4444" strokeWidth="3.6" strokeLinecap="round" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-extrabold tracking-tight text-white leading-none">
          3X <span className="font-semibold text-[#94A3B8]">Unblocked</span>
        </span>
      )}
    </span>
  );
}
