import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { Toaster } from 'react-hot-toast';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'PCS Academy — Pragjyotish Civil Services Academy',
    template: '%s | PCS Academy',
  },
  description:
    'Pragjyotish Civil Services Academy (PCS Academy) — Born in Assam. Built for India. Coaching for UPSC, APSC and State PSC examinations with live classes, recorded lectures, test series and study materials.',
  keywords: ['PCS Academy', 'Pragjyotish Civil Services Academy', 'UPSC', 'APSC', 'Civil Services', 'IAS Coaching', 'Assam', 'UPSC Preparation'],
  authors: [{ name: 'Pragjyotish Civil Services Academy' }],
  robots: 'index, follow',
  openGraph: {
    title: 'PCS Academy — Born in Assam. Built for India.',
    description: 'Pragjyotish Civil Services Academy — expert guidance for UPSC, APSC and State PSC examinations.',
    images: [{ url: '/logo-1024.png', width: 1024, height: 1024, alt: 'PCS Academy logo' }],
    type: 'website',
    locale: 'en_IN',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              borderRadius: '12px',
              fontSize: '14px',
            },
            success: {
              iconTheme: { primary: '#22c55e', secondary: '#f8fafc' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#f8fafc' },
              duration: 5000,
            },
          }}
        />
      </body>
    </html>
  );
}
