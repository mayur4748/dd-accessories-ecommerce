'use client';

import { usePathname } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { MaintenanceBanner } from '@/components/MaintenanceBanner';
import { Marquee } from '@/components/Marquee';
import { ScrollToTop } from '@/components/ScrollToTop';
import { VisitTracker } from '@/components/VisitTracker';

// Renders the storefront header/footer around page content - except on the
// admin panel, which provides its own dedicated shell (see app/admin/layout.tsx).
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <Marquee />
      <MaintenanceBanner />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <ScrollToTop />
      <VisitTracker />
    </>
  );
}
