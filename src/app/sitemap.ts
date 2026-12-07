import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// Served at /sitemap.xml. Rebuilt at most once an hour so newly approved
// books and scholars appear without a redeploy.
export const revalidate = 3600;

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');
const PAGE_SIZE = 50;   // the API's maximum page size
const MAX_PAGES = 200;  // safety cap: 10,000 books

async function getJson(path: string): Promise<any> {
  const res = await fetch(`${API_URL}/api${path}`, { next: { revalidate } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

// Approved books only (the public list endpoint never returns others)
async function allBooks(): Promise<any[]> {
  const books: any[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await getJson(`/books?page=${page}&limit=${PAGE_SIZE}`);
    books.push(...(res.data ?? []));
    if (page >= (res.totalPages ?? 1)) break;
  }
  return books;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`,         lastModified: now, changeFrequency: 'daily',   priority: 1 },
    { url: `${SITE_URL}/books`,    lastModified: now, changeFrequency: 'daily',   priority: 0.9 },
    { url: `${SITE_URL}/scholars`, lastModified: now, changeFrequency: 'weekly',  priority: 0.8 },
    { url: `${SITE_URL}/about`,    changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/faq`,      changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/contact`,  changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${SITE_URL}/scholar`,  changeFrequency: 'yearly',  priority: 0.3 },
  ];

  // If the API is unreachable, still serve the static pages rather than failing
  let books: any[] = [];
  let scholars: any[] = [];
  try {
    [books, scholars] = await Promise.all([allBooks(), getJson('/scholars')]);
  } catch (err) {
    console.error('sitemap: could not load books/scholars', err);
  }

  const bookPages: MetadataRoute.Sitemap = books.map((b) => ({
    url:             `${SITE_URL}/books/${b.id}`,
    lastModified:    b.updatedAt ? new Date(b.updatedAt) : undefined,
    changeFrequency: 'monthly',
    priority:        0.7,
  }));

  // Skip pending or rejected scholar applications; list real profiles only
  const scholarPages: MetadataRoute.Sitemap = scholars
    .filter((s) => !s.claimStatus || s.claimStatus === 'APPROVED')
    .map((s) => ({
      url:             `${SITE_URL}/scholars/${s.id}`,
      lastModified:    s.updatedAt ? new Date(s.updatedAt) : undefined,
      changeFrequency: 'monthly',
      priority:        0.6,
    }));

  return [...staticPages, ...scholarPages, ...bookPages];
}
