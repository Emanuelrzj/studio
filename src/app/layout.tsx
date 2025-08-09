
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import { Toaster } from '@/components/ui/toaster';
import Header from '@/components/header';
import Footer from '@/components/footer';
import NotificationManager from '@/components/notification-manager';
import { AuthProvider } from '@/components/auth-provider';
import { getActiveAnnouncement } from '@/lib/announcements';
import GlobalBanner from '@/components/global-banner';
import { ThemeProvider } from '@/components/theme-provider';
import AdminViewToggle from '@/components/admin-view-toggle';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'SegundoTiempo Live',
  description: 'Mira partidos de futbol en vivo.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const activeAnnouncement = await getActiveAnnouncement();

  return (
    <html lang="es" className={cn(inter.variable)} suppressHydrationWarning>
      <body
        className={cn(
          'min-h-screen bg-background font-body antialiased flex flex-col'
        )}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <Header />
            <GlobalBanner announcement={activeAnnouncement} />
            <main className="flex flex-col flex-grow container mx-auto px-4 py-4">{children}</main>
            <Footer />
            <AdminViewToggle />
            <Toaster />
            <NotificationManager />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
