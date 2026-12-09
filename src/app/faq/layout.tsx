import { pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(
  '/faq',
  'Frequently asked questions',
  'How to find and read books, become a scholar, upload works and manage your account on CaliphateMakhtaba.',
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
