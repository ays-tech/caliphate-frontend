import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/JsonLd';
import { getSettings } from '@/lib/settings';
import { SITE_URL, DEFAULT_OG_IMAGE, fetchPublicRecord, snippet } from '@/lib/site';

// Server-side title, description, link-preview card and schema.org data for each
// scholar. The page itself stays a client component; this only adds metadata.

// fetch() is deduplicated, so metadata and layout share one request
const getScholar = (id: string) => fetchPublicRecord(`/scholars/${encodeURIComponent(id)}/summary`);

function describe(s: any): string {
  const count = s._count?.books ?? 0;
  const works = `${count} ${count === 1 ? 'work' : 'works'} by ${s.name}, free to read online.`;
  const bio   = s.biography?.trim();
  // A very short biography ("from 1803 to 1817") reads better after the works line
  return snippet(bio && bio.length >= 60 ? bio : `${works}${bio ? ` ${bio}` : ''}`);
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const s = await getScholar(params.id);
  if (s === 'missing') notFound();  // real HTTP 404, not a soft 404
  // API unreachable: don't index this response, and don't inherit a parent canonical
  if (!s) return { robots: { index: false, follow: true }, alternates: { canonical: null } };

  const { siteName } = (await getSettings()).brand;
  const description = describe(s);
  const title = `${s.name} — works and biography`;
  const url   = `/scholars/${s.id}`;

  return {
    title:       { absolute: `${title} · ${siteName}` },
    description,
    alternates:  { canonical: url },
    openGraph:   {
      type: 'profile', url, title, description, siteName,
      images: s.pictureUrl ? [{ url: s.pictureUrl, alt: s.name }] : [DEFAULT_OG_IMAGE],
    },
    twitter:     s.pictureUrl
      ? { card: 'summary', title, description, images: [s.pictureUrl] }
      : { card: 'summary_large_image', title, description, images: [DEFAULT_OG_IMAGE.url] },
  };
}

export default async function ScholarLayout({ params, children }: { params: { id: string }; children: React.ReactNode }) {
  const s = await getScholar(params.id);
  if (s === 'missing') notFound();
  if (!s) return children;

  const url = `${SITE_URL}/scholars/${s.id}`;
  const page = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url,
    dateModified: s.updatedAt,
    mainEntity: {
      '@type': 'Person',
      '@id': `${url}#person`,
      name: s.name,
      url,
      description: s.biography?.trim() || undefined,
      image: s.pictureUrl || undefined,
    },
  };
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home',     item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Scholars', item: `${SITE_URL}/scholars` },
      { '@type': 'ListItem', position: 3, name: s.name,     item: url },
    ],
  };

  return (
    <>
      <JsonLd data={[page, breadcrumbs]} />
      {children}
    </>
  );
}
