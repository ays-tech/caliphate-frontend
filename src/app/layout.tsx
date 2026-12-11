import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { Toaster } from 'react-hot-toast';
import Navbar from '@/components/layout/Navbar';
import BottomNav from '@/components/layout/BottomNav';
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar';
import PWAInstallBanner from '@/components/PWAInstallBanner';
import Footer from '@/components/layout/Footer';
import { GoogleAnalytics } from '@next/third-parties/google';
import JsonLd from '@/components/JsonLd';
import AnnouncementBanner from '@/components/layout/AnnouncementBanner';
import {
  SITE_URL, SITE_DESCRIPTION, DEFAULT_OG_IMAGE, GOOGLE_SITE_VERIFICATION, GA_MEASUREMENT_ID, siteTitleFor,
} from '@/lib/site';
import { getSettings, socialLinks, whatsappLink, contactEmail, type SiteSettings } from '@/lib/settings';
import { SettingsProvider } from '@/lib/settings-context';

// Site identity for search engines: who publishes the site, its logo and social
// profiles, and how to search it (lets Google show a sitelinks search box).
function siteSchema(settings: SiteSettings) {
  const { brand, contact } = settings;
  const sameAs = [...socialLinks(settings).map((l) => l.url), whatsappLink(contact.whatsapp)].filter(Boolean);
  const email = contactEmail(settings);
  return [
    {
      '@context':  'https://schema.org',
      '@type':     'Organization',
      '@id':       `${SITE_URL}/#organization`,
      name:        brand.siteName,
      alternateName: [brand.arabicName, 'Caliphate Makhtaba'].filter((n) => n && n !== brand.siteName),
      url:         SITE_URL,
      logo:        brand.logoUrl || `${SITE_URL}/icons/web-app-manifest-512x512.png`,
      description: SITE_DESCRIPTION,
      ...(sameAs.length ? { sameAs } : {}),
      contactPoint: {
        '@type': 'ContactPoint', contactType: 'customer support', email,
        ...(contact.phone ? { telephone: contact.phone } : {}),
        url: `${SITE_URL}/contact`,
      },
    },
    {
      '@context':  'https://schema.org',
      '@type':     'WebSite',
      '@id':       `${SITE_URL}/#website`,
      name:        brand.siteName,
      alternateName: brand.arabicName,
      url:         SITE_URL,
      inLanguage:  ['en', 'ar', 'ha', 'ff'],
      publisher:   { '@id': `${SITE_URL}/#organization` },
      potentialAction: {
        '@type':       'SearchAction',
        target:        { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/books?search={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

export const viewport: Viewport = {
  themeColor:  '#251e1a',
  width:       'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export async function generateMetadata(): Promise<Metadata> {
  const { brand } = await getSettings();
  const siteTitle = siteTitleFor(brand);
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default:  siteTitle,
      template: `%s · ${brand.siteName}`,
    },
    description:     SITE_DESCRIPTION,
    applicationName: brand.siteName,
    keywords: [
      'Islamic library', 'Sokoto Caliphate', 'Usman dan Fodio', 'Abdullahi dan Fodio', 'Muhammad Bello',
      'Islamic manuscripts', 'Arabic books', 'Hausa Islamic books', 'Ajami', 'Fulfulde',
      'Islamic scholars', 'free Islamic books', 'مكتبة الخلافة', 'الشيخ عثمان بن فودي',
    ],
    category:    'education',
    // No site-wide canonical/og:url: each public page sets its own, so an
    // unknown URL (a 404) never claims to be the home page.
    openGraph: {
      type:        'website',
      siteName:    brand.siteName,
      title:       siteTitle,
      description: SITE_DESCRIPTION,
      locale:      'en_US',
      images:      [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card:        'summary_large_image',
      title:       siteTitle,
      description: SITE_DESCRIPTION,
      images:      [DEFAULT_OG_IMAGE.url],
    },
    robots: {
      index:  true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
    },
    verification: GOOGLE_SITE_VERIFICATION ? { google: GOOGLE_SITE_VERIFICATION } : undefined,
    formatDetection: { telephone: false },
    manifest:    '/manifest.json',
    // An uploaded favicon (512×512 PNG) replaces the built-in set
    icons: brand.faviconUrl ? {
      icon:  [{ url: brand.faviconUrl, sizes: '512x512', type: 'image/png' }],
      apple: brand.faviconUrl,
    } : {
      icon: [
        { url: '/icons/favicon.ico', sizes: '48x48' },
        { url: '/icons/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
        { url: '/icons/web-app-manifest-192x192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icons/web-app-manifest-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
      apple: '/icons/apple-touch-icon.png',
    },
    appleWebApp: {
      capable:         true,
      statusBarStyle:  'black-translucent',
      title:           'Makhtaba',
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400;1,700&family=Cinzel:wght@400;600;700&family=Lato:wght@300;400;700&display=swap"
          rel="stylesheet"
        />
        <JsonLd data={siteSchema(settings)} />
      </head>
      <body className="bg-parchment min-h-dvh">
        <SettingsProvider value={settings}>
          <AuthProvider>
            <ServiceWorkerRegistrar />
            <Toaster
              position="top-center"
              toastOptions={{
                style: {
                  background:   '#251e1a',
                  color:        '#faf6ef',
                  fontFamily:   'Lato, sans-serif',
                  fontSize:     '0.875rem',
                  borderRadius: '0.75rem',
                  border:       '1px solid #655444',
                },
                success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
                error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
              }}
            />
            <AnnouncementBanner />
            <Navbar />
            <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
              <main>{children}</main>
              <Footer />
            </div>
            <BottomNav />

            {/* PWA install prompt — shows on mobile if app not installed */}
            <PWAInstallBanner />
          </AuthProvider>
        </SettingsProvider>
      </body>
      {/* GA4: the initial page_view comes from gtag('config'); client-side route
          changes are counted by GA4 Enhanced Measurement (browser history events),
          so no manual page_view is sent here — that would double-count. */}
      {process.env.NODE_ENV === 'production' && GA_MEASUREMENT_ID && (
        <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />
      )}
    </html>
  );
}
