'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { useSettings } from '@/lib/settings-context';
import { announcementActive } from '@/lib/settings';

const TONES = {
  gold:  'bg-gold-500 text-ink-950',
  green: 'bg-emerald-700 text-white',
  red:   'bg-red-700 text-white',
  dark:  'bg-ink-800 text-ivory',
} as const;

// Site-wide notice set in Admin → Site settings. A visitor who closes it won't
// see that same message again (remembered per browser); a new message shows anew.
export default function AnnouncementBanner() {
  const { announcement: a } = useSettings();
  const pathname = usePathname();
  const key = `announcement-dismissed:${a.text}|${a.linkUrl}`;
  const [dismissed, setDismissed] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    try { setDismissed(localStorage.getItem(key) === '1'); } catch { /* storage blocked */ }
    // The server render may be up to a minute old; re-check the end date here
    setExpired(!announcementActive(a));
  }, [key, a]);

  if (!announcementActive(a) || expired || dismissed || pathname.startsWith('/admin')) return null;

  const close = () => {
    setDismissed(true);
    try { localStorage.setItem(key, '1'); } catch { /* storage blocked */ }
  };
  const external = /^https?:\/\//.test(a.linkUrl);

  return (
    <div className={`${TONES[a.tone] || TONES.gold} text-sm font-body`} role="region" aria-label="Announcement">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-3">
        <p className="flex-1 text-center leading-snug">
          {a.text}
          {a.linkUrl && (
            external
              ? <a href={a.linkUrl} target="_blank" rel="noopener noreferrer" className="ml-2 font-semibold underline underline-offset-2">{a.linkLabel || 'Learn more'}</a>
              : <Link href={a.linkUrl} className="ml-2 font-semibold underline underline-offset-2">{a.linkLabel || 'Learn more'}</Link>
          )}
        </p>
        <button onClick={close} aria-label="Close announcement" className="p-1 -mr-1 rounded opacity-70 hover:opacity-100">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
