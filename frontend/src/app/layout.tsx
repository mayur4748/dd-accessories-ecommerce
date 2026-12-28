import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'DD Accessories — Premium Lifestyle Accessories',
    template: '%s | DD Accessories',
  },
  description:
    'Shop premium watches, bags, sunglasses, jewellery and more at DD Accessories. Fast shipping, secure checkout, and curated style.',
  keywords: ['accessories', 'watches', 'bags', 'sunglasses', 'jewellery', 'online shopping'],
  openGraph: {
    title: 'DD Accessories',
    description: 'Premium lifestyle accessories, curated for everyday style.',
    url: siteUrl,
    siteName: 'DD Accessories',
    type: 'website',
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col">
        <Providers>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
