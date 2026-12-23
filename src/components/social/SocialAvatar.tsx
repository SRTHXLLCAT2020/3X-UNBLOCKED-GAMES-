export function SocialAvatar({
  src,
  name,
  size = 40,
  online,
}: {
  src?: string | null;
  name: string;
  size?: number;
  online?: boolean;
}) {
  const initials = (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'U';

  return (
    <span
      className="relative inline-flex items-center justify-center rounded-full shrink-0 select-none"
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full rounded-full object-cover border border-white/15"
        />
      ) : (
        <span
          className="w-full h-full rounded-full flex items-center justify-center font-display font-bold text-white border border-white/15 bg-gradient-to-br from-[#3B82F6] to-[#9333EA]"
          style={{ fontSize: Math.max(11, Math.round(size * 0.36)) }}
        >
          {initials}
        </span>
      )}
      {typeof online === 'boolean' && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-[#0B0F1E] ${
            online ? 'bg-[#22C55E]' : 'bg-[#64748B]'
          }`}
          style={{
            width: Math.max(9, Math.round(size * 0.27)),
            height: Math.max(9, Math.round(size * 0.27)),
          }}
          aria-label={online ? 'Online' : 'Offline'}
        />
      )}
    </span>
  );
}
