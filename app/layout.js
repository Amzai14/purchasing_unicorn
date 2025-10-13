import { Inter, Inter_Tight } from 'next/font/google';
import "./globals.css";
import PremiumShell from "./components/PremiumShell";
import { AutoPrefetch } from "./components/IntelligentPrefetch";
import { IntelligentCache } from "./components/InstantCache";
import { TooltipProvider } from './components/ui/tooltip';
import { AuthProvider } from './hooks/useAuth';
import { ReadArticlesProvider } from './contexts/ReadArticlesContext';
import { TenantProvider } from './contexts/TenantContext';
import LayoutOptimizer from './components/LayoutOptimizer';
import { Toaster } from 'sonner';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const interTight = Inter_Tight({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata = {
  title: "AchatNews - Veille Achats Intelligente",
  description: "Plateforme de veille achats avec flux d'actualités filtré et dédupliqué par famille d'achat et mots-clés",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${interTight.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background text-foreground font-sans" suppressHydrationWarning>
        <LayoutOptimizer>
          <AuthProvider>
            <TenantProvider>
              <ReadArticlesProvider>
                <TooltipProvider>
                  <IntelligentCache>
                    <AutoPrefetch>
                      <PremiumShell>
                        {children}
                      </PremiumShell>
                    </AutoPrefetch>
                  </IntelligentCache>
                </TooltipProvider>
              </ReadArticlesProvider>
            </TenantProvider>
          </AuthProvider>
        </LayoutOptimizer>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}