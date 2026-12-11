import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/JsonLd';
import { getSettings } from '@/lib/settings';
import { SITE_URL, DEFAULT_OG_IMAGE, fetchPublicRecord, snippet } from '@/lib/site';

// Server-side title, description, link-preview card and schema.org data for each
// book. The page itself stays a client component; this only adds metadata.

const LANGUAGE: Record<string, string> = { ARABIC: 'Arabic', ENGLISH: 'English', HAUSA: 'Hausa', FULFULDE: 'Fulfulde' };
const LANG_CODE: Record<string, string> = { ARABIC: 'ar', ENGLISH: 'en', HAUSA: 'ha', FULFULDE: 'ff' };
const FORMAT:   Record<string, string> = { BOOK: 'book', AUDIO: 'audio lecture', VIDEO: 'video lecture' };

// Summary endpoint: approved books only, and it does not count as a read.
// fetch() is deduplicated, so metadata and layout share one request.
const getBook = (id: string) => fetchPublicRecord(`/books/${encodeURIComponent(id)}/summary`);

function describe(book: any): string {
  const scholar = book.scholar?.name;
  const kind    = book.format === 'BOOK' && book.type === 'UNPUBLISHED' ? 'manuscript' : FORMAT[book.format] || 'book';
  const volumes = book._count?.volumes > 1 ? `, ${book._count.volumes} volumes` : '';
  const fallback = `Read ${book.title}${scholar ? ` by ${scholar}` : ''} free online. ${LANGUAGE[book.language] || ''} ${kind}${volumes}.`;
  return snippet(book.description?.trim() || fallback);
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const book = await getBook(params.id);
  if (book === 'missing') notFound();  // real HTTP 404, not a soft 404
  // API unreachable: don't index this response, and don't inherit a parent canonical
  if (!book) return { robots: { index: false, follow: true }, alternates: { canonical: null } };

  const scholar = book.scholar?.name;
  const title   = scholar ? `${book.title} — ${scholar}` : book.title;
  const { siteName } = (await getSettings()).brand;
  const description = describe(book);
  const url = `/books/${book.id}`;

  return {
    title:       { absolute: `${title} · ${siteName}` },
    description,
    alternates:  { canonical: url },
    openGraph:   {
      type: 'book', url, title, description, siteName,
      images: book.coverUrl ? [{ url: book.coverUrl, alt: book.title }] : [DEFAULT_OG_IMAGE],
      ...(scholar ? { authors: [`${SITE_URL}/scholars/${book.scholar.id}`] } : {}),
    },
    twitter:     book.coverUrl
      ? { card: 'summary', title, description, images: [book.coverUrl] }
      : { card: 'summary_large_image', title, description, images: [DEFAULT_OG_IMAGE.url] },
  };
}

export default async function BookLayout({ params, children }: { params: { id: string }; children: React.ReactNode }) {
  const book = await getBook(params.id);
  if (book === 'missing') notFound();
  if (!book) return children;

  const url = `${SITE_URL}/books/${book.id}`;
  const author = book.scholar
    ? { '@type': 'Person', name: book.scholar.name, url: `${SITE_URL}/scholars/${book.scholar.id}` }
    : undefined;
  const common = {
    '@id': `${url}#work`,
    name: book.title,
    url,
    description: describe(book),
    inLanguage: LANG_CODE[book.language],
    image: book.coverUrl || undefined,
    author,
    dateModified: book.updatedAt,
    isAccessibleForFree: true,
    publisher: { '@id': `${SITE_URL}/#organization` },
  };
  const work =
    book.format === 'AUDIO' ? { '@context': 'https://schema.org', '@type': 'AudioObject', ...common } :
    book.format === 'VIDEO' ? { '@context': 'https://schema.org', '@type': 'CreativeWork', ...common } :
    {
      '@context': 'https://schema.org',
      '@type': book.type === 'UNPUBLISHED' ? ['Book', 'ArchiveComponent'] : 'Book',
      ...common,
      bookFormat: 'https://schema.org/EBook',
      ...(book._count?.volumes > 1 ? { numberOfVolumes: book._count.volumes } : {}),
    };

  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home',  item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Books', item: `${SITE_URL}/books` },
      { '@type': 'ListItem', position: 3, name: book.title, item: url },
    ],
  };

  return (
    <>
      <JsonLd data={[work, breadcrumbs]} />
      {children}
    </>
  );
}
