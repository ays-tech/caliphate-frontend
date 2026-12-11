import { getSettings } from '@/lib/settings';

// The link-preview image every page's og:image points at. Serves the image the
// super admin uploaded (already a 1200×630 JPEG), else the built-in one, from
// this domain so the URL never changes when the image does.
export const dynamic = 'force-dynamic';

const CACHE = 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400';

export async function GET(req: Request) {
  const fallback = new URL('/og-image.jpg', req.url);
  const custom = (await getSettings()).brand.shareImageUrl;

  for (const src of custom ? [custom, fallback.href] : [fallback.href]) {
    try {
      const res = await fetch(new URL(src, req.url), { next: { revalidate: 300 } });
      const type = res.headers.get('content-type') || '';
      if (res.ok && type.startsWith('image/')) {
        return new Response(res.body, { headers: { 'Content-Type': type, 'Cache-Control': CACHE } });
      }
    } catch { /* try the next source */ }
  }
  return Response.redirect(fallback, 307);
}
