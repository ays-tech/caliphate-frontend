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
import {
  SITE_URL, SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, DEFAULT_OG_IMAGE, GOOGLE_SITE_VERIFICATION, GA_MEASUREMENT_ID,
} from '@/lib/site';

// Site identity for search engines: who publishes the site, and how to search it
// (lets Google show a sitelinks search box that opens /books?search=…).
const SITE_SCHEMA = [
  {
    '@context':  'https://schema.org',
    '@type':     'Organization',
    '@id':       `${SITE_URL}/#organization`,
    name:        SITE_NAME,
    alternateName: ['Caliphate Makhtaba', 'مكتبة الخلافة'],
    url:         SITE_URL,
    logo:        `${SITE_URL}/icons/web-app-manifest-512x512.png`,
    description: SITE_DESCRIPTION,
  },
  {
    '@context':  'https://schema.org',
    '@type':     'WebSite',
    '@id':       `${SITE_URL}/#website`,
    name:        SITE_NAME,
    alternateName: 'Caliphate Makhtaba',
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

export const viewport: Viewport = {
  themeColor:  '#251e1a',
  width:       'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:  SITE_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description:     SITE_DESCRIPTION,
  applicationName: SITE_NAME,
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
    siteName:    SITE_NAME,
    title:       SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale:      'en_US',
    images:      [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card:        'summary_large_image',
    title:       SITE_TITLE,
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
  icons: {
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400;1,700&family=Cinzel:wght@400;600;700&family=Lato:wght@300;400;700&display=swap"
          rel="stylesheet"
        />
        <JsonLd data={SITE_SCHEMA} />
      </head>
      <body className="bg-parchment min-h-dvh">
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
          <Navbar />
          <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
            <main>{children}</main>
            <Footer />
          </div>
          <BottomNav />

          {/* PWA install prompt — shows on mobile if app not installed */}
          <PWAInstallBanner />
        </AuthProvider>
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
