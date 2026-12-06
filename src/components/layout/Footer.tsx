'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen } from 'lucide-react';

const LINKS = [
  { href: '/books',    label: 'Books' },
  { href: '/scholars', label: 'Scholars' },
  { href: '/about',    label: 'About' },
  { href: '/contact',  label: 'Contact' },
  { href: '/faq',      label: 'FAQ' },
];

export default function Footer() {
  const pathname = usePathname();
  // The admin and scholar dashboards are tools, not public pages
  if (pathname.startsWith('/admin') || pathname.startsWith('/scholar/')) return null;

  return (
    <footer className="bg-ink-950 text-ink-300 border-t border-gold-800/40">
      <div className="max-w-6xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-3">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-ink-950" />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-sm tracking-[0.2em] text-ivory">CALIPHATE</span>
              <span className="block font-arabic text-gold-400 text-sm" lang="ar">مكتبة الخلافة</span>
            </span>
          </Link>
          <p className="mt-4 text-sm font-body leading-relaxed text-ink-400 max-w-xs">
            Preserving the works of the scholars of the Sokoto Caliphate. Free to read, free to learn.
          </p>
        </div>

        <nav aria-label="Footer">
          <p className="font-display text-xs tracking-[0.2em] text-gold-500 mb-3">EXPLORE</p>
          <ul className="space-y-2 text-sm font-body">
            {LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="hover:text-gold-400 transition-colors">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sm:text-right">
          <p className="font-arabic text-xl text-gold-400 leading-loose" lang="ar" dir="rtl">طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ</p>
          <p className="text-xs font-body text-ink-500 italic">“Seeking knowledge is an obligation upon every Muslim” — Ibn Majah</p>
        </div>
      </div>

      <div className="border-t border-ink-800">
        <p className="max-w-6xl mx-auto px-4 py-4 text-xs font-body text-ink-500">
          © {new Date().getFullYear()} CaliphateMakhtaba
        </p>
      </div>
    </footer>
  );
}
