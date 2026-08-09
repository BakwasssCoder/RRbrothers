import Link from 'next/link';
import type { SiteSettings } from '@/lib/types';

export function AnnouncementBar({ settings }: { settings: SiteSettings }) {
  if (!settings.announcement_enabled || !settings.announcement_text) return null;
  const text = settings.announcement_text;
  const strip = (
    <div className="flex shrink-0 items-center gap-10 pr-10">
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} className="flex items-center gap-10 font-mono text-[10px] uppercase tracking-ultra">
          {text}<span className="text-ink/50" aria-hidden>◆</span>
        </span>
      ))}
    </div>
  );
  const inner = (
    <div className="flex w-full overflow-hidden">
      <div className="flex animate-marquee">{strip}{strip}</div>
    </div>
  );
  return (
    <div className="bg-brass py-2 text-ink">
      {settings.announcement_url
        ? <Link href={settings.announcement_url} className="block">{inner}</Link>
        : inner}
    </div>
  );
}
