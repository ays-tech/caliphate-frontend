// Site settings edited by the super admin (Admin → Site settings), served by
// the API at GET /api/settings. Defaults mirror the backend's, so the site
// looks exactly the same when the API is unreachable.
import { SERVER_API_URL } from '@/lib/site';

export interface HeroSlide { url: string; credit: string; position: string }

export interface SiteSettings {
  brand: {
    siteName: string; shortName: string; arabicName: string; tagline: string;
    logoUrl: string | null; faviconUrl: string | null; shareImageUrl: string | null;
  };
  contact: { email: string; phone: string; whatsapp: string; address: string };
  social: {
    facebook: string; x: string; instagram: string; youtube: string;
    tiktok: string; telegram: string; whatsappChannel: string;
  };
  hero: { heading: string; subheading: string; intervalSeconds: number; slides: HeroSlide[] };
  announcement: {
    enabled: boolean; text: string; linkUrl: string; linkLabel: string;
    tone: 'gold' | 'green' | 'red' | 'dark'; endsAt: string | null;
  };
}

export const DEFAULT_SETTINGS: SiteSettings = {
  brand: {
    siteName: 'CaliphateMakhtaba', shortName: 'CALIPHATE', arabicName: 'مكتبة الخلافة',
    tagline: 'Islamic Scholarly Library', logoUrl: null, faviconUrl: null, shareImageUrl: null,
  },
  contact: { email: '', phone: '', whatsapp: '', address: '' },
  social: { facebook: '', x: '', instagram: '', youtube: '', tiktok: '', telegram: '', whatsappChannel: '' },
  hero: {
    heading: 'CaliphateMakhtaba',
    subheading: 'A curated digital library preserving the works of Islamic scholars — books, manuscripts, and volumes for generations to come.',
    intervalSeconds: 8,
    slides: [
      { url: '/images/hero-gobarau-minaret.jpg', credit: '', position: '62% 30%' },
      { url: '/images/hero-manuscript.jpg', credit: '', position: '50% 50%' },
      { url: '/images/hero-conservation.jpg', credit: 'Photo: Mark Fischer, CC BY-SA 2.0, via Wikimedia Commons', position: '40% 55%' },
    ],
  },
  announcement: { enabled: false, text: '', linkUrl: '', linkLabel: '', tone: 'gold', endsAt: null },
};

/** Fill in any missing section or field from the defaults. */
export function withDefaults(s: any): SiteSettings {
  const out: any = {};
  for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]) {
    out[k] = { ...DEFAULT_SETTINGS[k], ...(s && typeof s[k] === 'object' ? s[k] : {}) };
  }
  return out;
}

/** Server-side read, cached for a minute: saved changes appear within ~60 s. */
export async function getSettings(): Promise<SiteSettings> {
  try {
    const res = await fetch(`${SERVER_API_URL}/api/settings`, { next: { revalidate: 60, tags: ['settings'] } });
    if (!res.ok) return DEFAULT_SETTINGS;
    return withDefaults((await res.json()).data);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// Shown on the contact page until the super admin sets an email in settings
const FALLBACK_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'contact@lo9in.com';
export const contactEmail = (s: SiteSettings) => s.contact.email || FALLBACK_EMAIL;

export const whatsappLink = (number: string) => (number ? `https://wa.me/${number}` : '');

export type SocialKey = keyof SiteSettings['social'];
export const SOCIAL_LABELS: Record<SocialKey, string> = {
  facebook: 'Facebook', x: 'X (Twitter)', instagram: 'Instagram', youtube: 'YouTube',
  tiktok: 'TikTok', telegram: 'Telegram', whatsappChannel: 'WhatsApp Channel',
};

/** Social profiles that have a link, in display order. */
export function socialLinks(s: SiteSettings): { key: SocialKey; label: string; url: string }[] {
  return (Object.keys(SOCIAL_LABELS) as SocialKey[])
    .filter((k) => s.social[k])
    .map((k) => ({ key: k, label: SOCIAL_LABELS[k], url: s.social[k] }));
}

/** Announcement banner: switched on, has text, and its end date (if any) has not passed. */
export function announcementActive(a: SiteSettings['announcement'], now = Date.now()): boolean {
  return a.enabled && !!a.text.trim() && (!a.endsAt || new Date(a.endsAt).getTime() > now);
}
