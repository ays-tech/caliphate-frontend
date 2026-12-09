// Derive the API host for next/image from NEXT_PUBLIC_API_URL
const apiPattern = (() => {
  try {
    const u = new URL(process.env.NEXT_PUBLIC_API_URL || '');
    return {
      protocol: u.protocol.replace(':', ''),
      hostname: u.hostname,
      ...(u.port ? { port: u.port } : {}),
      pathname: '/**',
    };
  } catch {
    return null;
  }
})();

/** @type {import('next').NextConfig} */
const nextConfig = {
  // react-pdf (pdf.js) optionally requires the Node "canvas" package; not needed in the browser
  webpack: (config) => {
    config.resolve.alias.canvas = false;
    return config;
  },

  // ── Image optimisation ─────────────────────────────────────────────
  images: {
    // Serve WebP and AVIF — smaller files, faster loads
    formats: ['image/avif', 'image/webp'],

    // Cache optimised images for 24 hours on the CDN edge
    minimumCacheTTL: 86400,

    // Allow images from VPS (scholar photos, book covers, uploads)
    remotePatterns: [
      ...(apiPattern ? [apiPattern] : []),
      {
        protocol: 'http',
        hostname: 'localhost',
        port:     '3001',
        pathname: '/**',
      },
    ],
  },

  // ── HTTP headers ───────────────────────────────────────────────────
  // Add cache-control headers to Next.js static assets
  async headers() {
    return [
      {
        // Admin screens are client-only components (no metadata export), so
        // keep them out of search results with a header instead
        source: '/admin/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        // Next.js content-hashed chunks — cache for 1 year
        source: '/_next/static/:path*',
        headers: [
          {
            key:   'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Public folder assets — HTML pages are deliberately NOT cached here
      // so deploys are picked up immediately.
      ...['/media/:path*', '/icons/:path*'].map((source) => ({
        source,
        headers: [
          {
            key:   'Cache-Control',
            value: 'public, max-age=3600, stale-while-revalidate=86400',
          },
        ],
      })),
    ];
  },
};

module.exports = nextConfig;
