import { pageMetadata } from '@/lib/site';

export const generateMetadata = () => pageMetadata(
  '/scholar',
  'Become a scholar',
  'Apply for a scholar account to manage your profile and publish your books, audio and video lectures in the CaliphateMakhtaba library.',
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
