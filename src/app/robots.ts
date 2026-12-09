import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// Served at /robots.txt
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Dashboards and account pages are private tools, not content. Sign-in
      // pages stay crawlable so Google can read their noindex tag and drop them.
      disallow: ['/admin', '/scholar/dashboard', '/account'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
