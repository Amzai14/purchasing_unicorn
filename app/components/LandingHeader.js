'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from './ui/button';

export default function LandingHeader() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        isScrolled 
          ? 'backdrop-blur bg-brand-background/90 border-b border-border/60' 
          : 'bg-brand-background'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-primary text-sm font-semibold text-brand-primary-foreground shadow-sm">
            AN
          </span>
          <span className="font-display text-lg font-semibold">AchatNews</span>
        </Link>
        <div className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <Link href="#platform" className="hover:text-foreground">Platform</Link>
          <Link href="#solutions" className="hover:text-foreground">Solutions</Link>
          <Link href="#pricing" className="hover:text-foreground">Pricing</Link>
          <Link href="#resources" className="hover:text-foreground">Resources</Link>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/signin" className="hidden text-sm text-muted-foreground hover:text-foreground sm:block">
            Se connecter
          </Link>
          <Button asChild variant="primary" size="sm">
            <Link href="/signup">Créer un compte</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
