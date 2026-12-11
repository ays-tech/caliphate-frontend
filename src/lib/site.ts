import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';

// Canonical public origin. The bare domain redirects to www, so www is the
// preferred host for sitemaps, robots and absolute metadata URLs.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.caliphatemakhtaba.com').replace(/\/+$/, '');
export const SITE_NAME = 'CaliphateMakhtaba';
export const SITE_TITLE = 'CaliphateMakhtaba – Islamic Scholarly Library';
export const SITE_DESCRIPTION =
  'A free digital library preserving the works of the scholars of the Sokoto Caliphate and the wider Islamic tradition: books, manuscripts, audio and video lectures in Arabic, Hausa, English and Fulfulde.';

// Default link-preview image. /share-image serves the image uploaded in Admin →
// Site settings (cropped to 1200×630), or public/og-image.jpg when there is none,
// so every page can point at one stable URL. Pages that set their own openGraph
// block replace the parent's, so they reuse this.
export const DEFAULT_OG_IMAGE = { url: '/share-image', width: 1200, height: 630, alt: SITE_TITLE, type: 'image/jpeg' };

/** "Name – Tagline", the home page title and the default for every page. */
export const siteTitleFor = (brand: { siteName: string; tagline: string }) =>
  brand.tagline ? `${brand.siteName} – ${brand.tagline}` : brand.siteName;

/** Title, description, canonical URL and share cards for a static public page. */
export async function pageMetadata(path: string, title: string, description: string): Promise<Metadata> {
  const { brand } = await getSettings();
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website', url: path, title, description,
      siteName: brand.siteName, locale: 'en_US', images: [DEFAULT_OG_IMAGE],
    },
    twitter: { card: 'summary_large_image', title, description, images: [DEFAULT_OG_IMAGE.url] },
  };
}

// Google Search Console HTML-tag verification token (optional)
export const GOOGLE_SITE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined;

// Google Analytics 4 measurement ID. Loaded only in production builds so local
// development doesn't send hits; set NEXT_PUBLIC_GA_ID to override or "" to disable.
export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID ?? 'G-6H5GKL5SNP';

// API origin for server-side fetches (sitemap, page metadata)
export const SERVER_API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

/**
 * Like fetchPublic, but tells "this record does not exist" (API 404/400) apart
 * from "the API could not be reached", so pages can return a real 404 for the
 * first without turning a brief outage into 404s for real books.
 */
export async function fetchPublicRecord<T = any>(path: string): Promise<T | null | 'missing'> {
  try {
    const res = await fetch(`${SERVER_API_URL}/api${path}`, { next: { revalidate: 3600 } });
    if (res.status === 404 || res.status === 400) return 'missing';
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Collapse whitespace and cut to a search-snippet length on a word boundary. */
export function snippet(text: string, max = 160): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : cut.length)}…`;
}
