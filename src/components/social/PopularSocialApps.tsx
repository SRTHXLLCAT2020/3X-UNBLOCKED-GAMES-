import { ExternalLink, Globe } from 'lucide-react';
import { POPULAR_SOCIAL_APPS } from './socialAppsData';

function BrandGlyph({ id }: { id: string }) {
  switch (id) {
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path d="M16.5 4.2c1 .9 2.2 1.4 3.5 1.5v2.7a6.6 6.6 0 01-3.5-1v6.2a5.5 5.5 0 11-4.8-5.4v2.8a2.7 2.7 0 102 2.6V3h2.8v1.2z" fill="#25F4EE" transform="translate(-0.7 -0.4)" />
          <path d="M16.5 4.2c1 .9 2.2 1.4 3.5 1.5v2.7a6.6 6.6 0 01-3.5-1v6.2a5.5 5.5 0 11-4.8-5.4v2.8a2.7 2.7 0 102 2.6V3h2.8v1.2z" fill="#FE2C55" transform="translate(0.7 0.4)" />
          <path d="M16.5 4.2c1 .9 2.2 1.4 3.5 1.5v2.7a6.6 6.6 0 01-3.5-1v6.2a5.5 5.5 0 11-4.8-5.4v2.8a2.7 2.7 0 102 2.6V3h2.8v1.2z" fill="#FFFFFF" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#FFFFFF" aria-hidden="true">
          <path d="M14.2 8.2h2.6V4.5h-3c-2.9 0-4.6 1.7-4.6 4.7v2H6.8v3.6h2.4v5.7h3.7v-5.7h2.8l.5-3.6h-3.3V9.5c0-.9.4-1.3 1.3-1.3z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#FFFFFF" aria-hidden="true">
          <path d="M21 8.2a2.5 2.5 0 00-1.8-1.8C17.6 6 12 6 12 6s-5.6 0-7.2.4A2.5 2.5 0 003 8.2C2.6 9.8 2.6 12 2.6 12s0 2.2.4 3.8a2.5 2.5 0 001.8 1.8C6.4 18 12 18 12 18s5.6 0 7.2-.4a2.5 2.5 0 001.8-1.8c.4-1.6.4-3.8.4-3.8s0-2.2-.4-3.8zM10.2 14.6V9.4l4.6 2.6-4.6 2.6z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="#FFFFFF" strokeWidth="2" aria-hidden="true">
          <path d="M20 11.7A8 8 0 017.8 18.6L4 19.8l1.2-3.7A8 8 0 1120 11.7z" />
          <path d="M9.4 9.2c.2-.3.5-.3.8-.2l1 .9c.2.2.2.5.1.7l-.4.6c.4.8 1.1 1.4 1.9 1.8l.6-.4c.2-.1.5-.1.7.1l.9 1c.2.2.2.6-.1.8-.6.4-1.5.5-2.3.1a6.4 6.4 0 01-3.4-3.4c-.3-.7-.2-1.6.2-2z" fill="#FFFFFF" stroke="none" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#FFFFFF" aria-hidden="true">
          <path d="M20.6 4.7L3.4 11.3c-.8.3-.8 1.4 0 1.7l4.3 1.3 1.7 5.2c.2.6 1 .8 1.5.3l2.4-2.3 4.3 3.2c.6.4 1.5.1 1.7-.7L21.9 6c.2-.9-.5-1.6-1.3-1.3zM9.2 14.3l8.6-5.4-6.9 6.6-.4 2.7-1.3-3.9z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#FFFFFF" aria-hidden="true">
          <path d="M18.9 6.3a15 15 0 00-3.7-1.2l-.5 1a14 14 0 00-5.4 0l-.5-1A15 15 0 005 6.3C2.7 9.7 2.1 13 2.4 16.3a15 15 0 004.5 2.3l1-1.6a10 10 0 01-1.6-.8l.4-.3a11 11 0 0010.6 0l.4.3a10 10 0 01-1.6.8l1 1.6a15 15 0 004.5-2.3c.4-3.8-.6-7.1-2.7-10zM9.5 14.3c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8 1.6.8 1.6 1.8-.7 1.8-1.6 1.8zm5 0c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8 1.6.8 1.6 1.8-.7 1.8-1.6 1.8z" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#FFFFFF" aria-hidden="true">
          <path d="M12.2 3C7.4 3 4.8 6.4 4.8 9.6c0 1.7.9 3.2 2.3 3.8.2.1.3 0 .4-.2l.3-1.1c0-.2 0-.3-.1-.4-.5-.6-.8-1.4-.8-2.3 0-2.3 1.7-4.4 4.6-4.4 2.5 0 4 1.5 4 3.7 0 2.8-1.4 4.8-3.3 4.8-.9 0-1.6-.7-1.4-1.7.3-1.1.8-2.2.8-3 0-.7-.4-1.3-1.2-1.3-.9 0-1.7 1-1.7 2.2 0 .8.3 1.4.3 1.4l-1.1 4.8c-.3 1.2-.1 2.7 0 3 .1.1.2.1.3 0 .1-.2 1.6-2 2.1-3.8l.5-1.9c.4.7 1.5 1.3 2.6 1.3 3.5 0 5.9-3.1 5.9-7.1C19.2 5.6 16.3 3 12.2 3z" />
        </svg>
      );
    case 'twitch':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#FFFFFF" aria-hidden="true">
          <path d="M5 3L3.5 6.8V19h4.3v2.5h2.5L12.8 19h3.5l4.2-4.2V3H5zm13.7 10.9l-2.8 2.8h-4.4l-2.5 2.5v-2.5H6.1V4.8h12.6v9.1zM15.4 7.7h1.8v5.2h-1.8V7.7zm-4.6 0h1.8v5.2h-1.8V7.7z" />
        </svg>
      );
    case 'messenger':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#FFFFFF" aria-hidden="true">
          <path d="M12 3C6.8 3 3 6.6 3 11.4c0 2.6 1.1 4.8 3 6.3V21l3.1-1.7c.9.3 1.9.4 2.9.4 5.2 0 9-3.6 9-8.3S17.2 3 12 3zm1 11.2l-2.4-2.5-4.4 2.5 4.8-5.1 2.4 2.5 4.4-2.5-4.8 5.1z" />
        </svg>
      );
    default:
      return <Globe className="w-6 h-6 text-white" />;
  }
}

export function PopularSocialApps() {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">
            POPULAR SOCIAL APPS
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            Official external web services — opens directly on each platform&apos;s official website. Separate from 3X SOCIAL below.
          </p>
        </div>
        <span className="text-xs font-mono text-[#38BDF8] tabular-nums">
          {POPULAR_SOCIAL_APPS.length} official services
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
        {POPULAR_SOCIAL_APPS.map((app) => (
          <div
            key={app.id}
            className="group relative rounded-2xl bg-[#0F1320] border border-white/10 hover:border-[#38BDF8]/60 p-4 flex flex-col justify-between gap-4 transition-all focus-within:ring-2 focus-within:ring-[#38BDF8]"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-lg border border-white/15"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${app.bgFrom}, ${app.bgTo})`,
                }}
              >
                <BrandGlyph id={app.id} />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-sm text-white truncate">
                  {app.name}
                </h3>
                <p className="text-[11px] text-[#94A3B8] truncate">{app.category}</p>
              </div>
            </div>

            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 hover:bg-gradient-to-r hover:from-[#3B82F6] hover:to-[#8B5CF6] text-xs font-semibold text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
            >
              Open App
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
