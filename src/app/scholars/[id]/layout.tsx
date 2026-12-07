import type { Metadata } from 'next';
import { SITE_NAME, fetchPublic, snippet } from '@/lib/site';

// Server-side title, description and link-preview card for each scholar.
// The page itself stays a client component; this only adds metadata.

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const s = await fetchPublic(`/scholars/${encodeURIComponent(params.id)}/summary`);
  if (!s) return {};  // not found or API unavailable: keep the site-wide defaults

  const count = s._count?.books ?? 0;
  const works = `${count} ${count === 1 ? 'work' : 'works'} by ${s.name}, free to read online.`;
  const bio   = s.biography?.trim();
  // A very short biography ("from 1803 to 1817") reads better after the works line
  const description = snippet(bio && bio.length >= 60 ? bio : `${works}${bio ? ` ${bio}` : ''}`);
  const title = `${s.name} — works and biography`;
  const url   = `/scholars/${s.id}`;

  return {
    title:       { absolute: `${title} · ${SITE_NAME}` },
    description,
    alternates:  { canonical: url },
    openGraph:   {
      type: 'profile', url, title, description, siteName: SITE_NAME,
      images: s.pictureUrl ? [{ url: s.pictureUrl, alt: s.name }] : undefined,
    },
    twitter:     { card: 'summary', title, description, images: s.pictureUrl ? [s.pictureUrl] : undefined },
  };
}

export default function ScholarLayout({ children }: { children: React.ReactNode }) {
  return children;
}
