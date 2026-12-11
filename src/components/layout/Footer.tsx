'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Mail, Phone, MessageCircle, MapPin } from 'lucide-react';
import { useSettings } from '@/lib/settings-context';
import { socialLinks, whatsappLink } from '@/lib/settings';
import SocialIcon from '@/components/SocialIcon';

const LINKS = [
  { href: '/books',    label: 'Books' },
  { href: '/scholars', label: 'Scholars' },
  { href: '/about',    label: 'About' },
  { href: '/contact',  label: 'Contact' },
  { href: '/faq',      label: 'FAQ' },
];

export default function Footer() {
  const pathname = usePathname();
  const settings = useSettings();
  const { brand, contact } = settings;
  const social = socialLinks(settings);
  // The admin and scholar dashboards are tools, not public pages
  if (pathname.startsWith('/admin') || pathname.startsWith('/scholar/')) return null;

  const contactItems = [
    contact.email    && { icon: Mail,          text: contact.email,    href: `mailto:${contact.email}` },
    contact.phone    && { icon: Phone,         text: contact.phone,    href: `tel:${contact.phone.replace(/[^\d+]/g, '')}` },
    contact.whatsapp && { icon: MessageCircle, text: 'WhatsApp',       href: whatsappLink(contact.whatsapp) },
    contact.address  && { icon: MapPin,        text: contact.address,  href: null },
  ].filter(Boolean) as { icon: typeof Mail; text: string; href: string | null }[];

  return (
    <footer className="bg-ink-950 text-ink-300 border-t border-gold-800/40">
      <div className="max-w-6xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-3">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            {brand.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logoUrl} alt="" className="w-9 h-9 rounded-lg object-contain" />
            ) : (
              <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-ink-950" />
              </span>
            )}
            <span className="leading-tight">
              <span className="block font-display text-sm tracking-[0.2em] text-ivory uppercase">{brand.shortName || brand.siteName}</span>
              <span className="block font-arabic text-gold-400 text-sm" lang="ar">{brand.arabicName}</span>
            </span>
          </Link>
          <p className="mt-4 text-sm font-body leading-relaxed text-ink-400 max-w-xs">
            Preserving the works of the scholars of the Sokoto Caliphate. Free to read, free to learn.
          </p>

          {social.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Follow us">
              {social.map(({ key, label, url }) => (
                <li key={key}>
                  <a href={url} target="_blank" rel="noopener noreferrer me" aria-label={label} title={label}
                     className="w-9 h-9 rounded-full border border-ink-700 flex items-center justify-center text-ink-300 hover:text-gold-400 hover:border-gold-600 transition-colors">
                    <SocialIcon name={key} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-1 gap-8">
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

          {contactItems.length > 0 && (
            <div>
              <p className="font-display text-xs tracking-[0.2em] text-gold-500 mb-3">CONTACT</p>
              <ul className="space-y-2 text-sm font-body">
                {contactItems.map(({ icon: Icon, text, href }) => (
                  <li key={text} className="flex items-start gap-2 min-w-0">
                    <Icon className="w-4 h-4 mt-0.5 flex-shrink-0 text-ink-500" />
                    {href
                      ? <a href={href} className="hover:text-gold-400 transition-colors break-words min-w-0"
                           {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{text}</a>
                      : <span className="break-words min-w-0">{text}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="sm:text-right">
          <p className="font-arabic text-xl text-gold-400 leading-loose" lang="ar" dir="rtl">طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ</p>
          <p className="text-xs font-body text-ink-500 italic">“Seeking knowledge is an obligation upon every Muslim” — Ibn Majah</p>
        </div>
      </div>

      <div className="border-t border-ink-800">
        <p className="max-w-6xl mx-auto px-4 py-4 text-xs font-body text-ink-500">
          © {new Date().getFullYear()} {brand.siteName}
        </p>
      </div>
    </footer>
  );
}
