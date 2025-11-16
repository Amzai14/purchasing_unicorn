import { Inter } from 'next/font/google';
import "./globals.css";
import { TooltipProvider } from './components/ui/tooltip';
import { SessionProvider } from "next-auth/react";
import { ReadArticlesProvider } from './contexts/ReadArticlesContext';
import { TenantProvider } from './contexts/TenantContext';
import LayoutOptimizer from './components/LayoutOptimizer';
import { Toaster } from 'sonner';
import { SidebarProvider, SidebarInset } from './components/ui/sidebar';
import GlobalSidebarWrapper from './components/GlobalSidebarWrapper';
import AppHeader from './components/AppHeader';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

// Removed Inter_Tight to avoid runtime import issues

export const metadata = {
  title: "AchatNews - Veille Achats Intelligente",
  description: "Plateforme de veille achats avec flux d'actualités filtré et dédupliqué par famille d'achat et mots-clés",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-white text-gray-900 font-sans" suppressHydrationWarning>
        <LayoutOptimizer>
          <SessionProvider basePath="/api/auth">
            <TenantProvider>
              <ReadArticlesProvider>
                <TooltipProvider>
                  <SidebarProvider
                    style={{
                      "--sidebar-width": "350px",
                      "--header-height": "calc(var(--spacing, 4px) * 12)",
                    }}
                  >
                    <GlobalSidebarWrapper />
                    <SidebarInset className="flex flex-1 flex-col">
                      <AppHeader />
                      <main className="flex-1 p-6">
                        {children}
                      </main>
                    </SidebarInset>
                  </SidebarProvider>
                </TooltipProvider>
              </ReadArticlesProvider>
            </TenantProvider>
          </SessionProvider>
        </LayoutOptimizer>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
