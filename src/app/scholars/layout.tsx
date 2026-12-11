import { pageMetadata } from '@/lib/site';

export const generateMetadata = () => pageMetadata(
  '/scholars',
  'Scholars of the Sokoto Caliphate',
  'Biographies and collected works of Sheikh Usman dan Fodio, Abdullahi dan Fodio, Muhammad Bello and other Islamic scholars, free to read online.',
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
