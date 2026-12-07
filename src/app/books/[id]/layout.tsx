import type { Metadata } from 'next';
import { SITE_NAME, fetchPublic, snippet } from '@/lib/site';

// Server-side title, description and link-preview card for each book.
// The page itself stays a client component; this only adds metadata.

const LANGUAGE: Record<string, string> = { ARABIC: 'Arabic', ENGLISH: 'English', HAUSA: 'Hausa', FULFULDE: 'Fulfulde' };
const FORMAT:   Record<string, string> = { BOOK: 'book', AUDIO: 'audio lecture', VIDEO: 'video lecture' };

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  // Summary endpoint: approved books only, and it does not count as a read
  const book = await fetchPublic(`/books/${encodeURIComponent(params.id)}/summary`);
  if (!book) return {};  // not found or API unavailable: keep the site-wide defaults

  const scholar = book.scholar?.name;
  const title   = scholar ? `${book.title} — ${scholar}` : book.title;
  const kind    = book.format === 'BOOK' && book.type === 'UNPUBLISHED' ? 'manuscript' : FORMAT[book.format] || 'book';
  const volumes = book._count?.volumes > 1 ? `, ${book._count.volumes} volumes` : '';
  const fallback = `Read ${book.title}${scholar ? ` by ${scholar}` : ''} free online. ${LANGUAGE[book.language] || ''} ${kind}${volumes}.`;
  const description = snippet(book.description?.trim() || fallback);
  const url = `/books/${book.id}`;
  const images = book.coverUrl ? [{ url: book.coverUrl, alt: book.title }] : undefined;

  return {
    title:       { absolute: `${title} · ${SITE_NAME}` },
    description,
    alternates:  { canonical: url },
    openGraph:   { type: 'book', url, title, description, siteName: SITE_NAME, images },
    twitter:     { card: 'summary', title, description, images: book.coverUrl ? [book.coverUrl] : undefined },
  };
}

export default function BookLayout({ children }: { children: React.ReactNode }) {
  return children;
}
