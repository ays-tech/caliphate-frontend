import { pageMetadata, SITE_TITLE, SITE_DESCRIPTION } from '@/lib/site';

// Home page: the full site title (no " · CaliphateMakhtaba" suffix) and its own canonical URL
export const metadata = {
  ...pageMetadata('/', SITE_TITLE, SITE_DESCRIPTION),
  title: { absolute: SITE_TITLE },
};

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
