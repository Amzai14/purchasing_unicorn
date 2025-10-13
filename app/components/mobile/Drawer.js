"use client";

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  HomeIcon,
  ActivityLogIcon,
  BookmarkIcon,
  ArchiveIcon,
  MagnifyingGlassIcon,
  Cross2Icon,
} from '@radix-ui/react-icons';

const NAV_ITEMS = [
  { href: '/dashboard', icon: HomeIcon, label: 'Dashboard' },
  { href: '/feeds', icon: ActivityLogIcon, label: 'Sources' },
  { href: '/collections', icon: ArchiveIcon, label: 'Collections' },
  { href: '/bookmarks', icon: BookmarkIcon, label: 'Favoris' },
  { href: '/search', icon: MagnifyingGlassIcon, label: 'Recherche' },
];

function isActive(pathname, href) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Drawer({ open, onClose }) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const pathname = usePathname();

  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden transition ${
        open ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div
        className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-200 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      <div
        className={`absolute inset-y-0 left-0 w-full max-w-xs transform bg-background/95 p-6 shadow-premium-lg transition-transform duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <button
          onClick={onClose}
          className="absolute right-5 top-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-background/90 text-muted-foreground transition hover:text-foreground"
          aria-label="Fermer le menu"
          type="button"
        >
          <Cross2Icon className="h-4 w-4" />
        </button>

        <div className="mt-2 mb-8 flex flex-col gap-1 text-left">
          <span className="font-display text-lg font-semibold text-foreground">AchatNews</span>
          <span className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Executive</span>
        </div>

        <nav className="space-y-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-sm font-medium transition ${
                  active
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border/60 bg-background/80 text-muted-foreground hover:border-border hover:bg-background/90 hover:text-foreground'
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    active
                      ? 'bg-primary/20 text-primary'
                      : 'border border-border/50 bg-background/80 text-muted-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
