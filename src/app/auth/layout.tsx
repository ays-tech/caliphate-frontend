import type { Metadata } from 'next';

// Private pages: keep them out of search results (links are still followed)
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
