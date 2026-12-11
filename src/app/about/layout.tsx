import { pageMetadata } from '@/lib/site';

export const generateMetadata = () => pageMetadata(
  '/about',
  'About the library',
  'Why CaliphateMakhtaba exists: preserving and sharing the written heritage of the Sokoto Caliphate and its scholars, free for everyone.',
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
