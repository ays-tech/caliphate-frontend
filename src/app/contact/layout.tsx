import { pageMetadata } from '@/lib/site';

export const generateMetadata = () => pageMetadata(
  '/contact',
  'Contact us',
  'Get in touch with CaliphateMakhtaba to submit a book or manuscript, add a scholar, report an error or ask a question.',
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
