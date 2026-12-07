// Canonical public origin. The bare domain redirects to www, so www is the
// preferred host for sitemaps, robots and absolute metadata URLs.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.caliphatemakhtaba.com').replace(/\/+$/, '');
