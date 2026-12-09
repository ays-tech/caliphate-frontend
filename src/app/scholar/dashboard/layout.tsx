import type { Metadata } from 'next';

// Private dashboard: not indexed, and it must not inherit /scholar's canonical URL
export const metadata: Metadata = {
  title:      'Scholar dashboard',
  openGraph:  null,
  robots:     { index: false, follow: false },
  alternates: { canonical: null },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
