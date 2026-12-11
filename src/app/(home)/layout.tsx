import { pageMetadata, siteTitleFor, SITE_DESCRIPTION } from '@/lib/site';
import { getSettings } from '@/lib/settings';

// Home page: the full site title (no " · Name" suffix) and its own canonical URL
export async function generateMetadata() {
  const title = siteTitleFor((await getSettings()).brand);
  return { ...(await pageMetadata('/', title, SITE_DESCRIPTION)), title: { absolute: title } };
}

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
