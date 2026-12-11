import { pageMetadata } from '@/lib/site';

export const generateMetadata = () => pageMetadata(
  '/books',
  'Book Library — Islamic books, manuscripts and lectures',
  'Browse and read free Islamic books, manuscripts, audio and video lectures by the scholars of the Sokoto Caliphate, in Arabic, Hausa, English and Fulfulde.',
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
